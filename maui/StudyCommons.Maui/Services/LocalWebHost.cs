using System.Net;
using System.Net.Sockets;

namespace StudyCommons.Maui.Services;

public sealed class LocalWebHost : IDisposable
{
    private readonly HttpListener _listener = new();
    private readonly CancellationTokenSource _cts = new();
    private readonly string? _diskDistRoot;
    private Task? _serverTask;

    public string BaseUrl { get; private set; } = string.Empty;
    public bool IsRunning { get; private set; }

    private static readonly Dictionary<string, string> MimeTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        [".html"] = "text/html; charset=utf-8",
        [".htm"] = "text/html; charset=utf-8",
        [".js"] = "application/javascript; charset=utf-8",
        [".mjs"] = "application/javascript; charset=utf-8",
        [".css"] = "text/css; charset=utf-8",
        [".json"] = "application/json; charset=utf-8",
        [".svg"] = "image/svg+xml",
        [".png"] = "image/png",
        [".jpg"] = "image/jpeg",
        [".jpeg"] = "image/jpeg",
        [".webp"] = "image/webp",
        [".avif"] = "image/avif",
        [".gif"] = "image/gif",
        [".ico"] = "image/x-icon",
        [".woff"] = "font/woff",
        [".woff2"] = "font/woff2",
        [".ttf"] = "font/ttf",
        [".wasm"] = "application/wasm",
        [".webmanifest"] = "application/manifest+json",
        [".xml"] = "application/xml; charset=utf-8",
        [".map"] = "application/json; charset=utf-8",
        [".txt"] = "text/plain; charset=utf-8",
    };

    public LocalWebHost()
    {
        _diskDistRoot = FindWorkspaceDistDirectory();
    }

    public async Task<bool> HasBundledOrDiskDistAsync()
    {
        if (!string.IsNullOrEmpty(_diskDistRoot) &&
            File.Exists(Path.Combine(_diskDistRoot, "index.html")))
        {
            return true;
        }

        try
        {
            return await FileSystem.AppPackageFileExistsAsync("wwwroot/index.html");
        }
        catch
        {
            return false;
        }
    }

    public async Task<string?> StartAsync()
    {
        if (IsRunning && !string.IsNullOrEmpty(BaseUrl))
        {
            return BaseUrl;
        }

        if (!await HasBundledOrDiskDistAsync())
        {
            return null;
        }

        var port = GetAvailablePort();
        var candidates = new[]
        {
            $"http://localhost:{port}/",
            $"http://127.0.0.1:{port}/",
        };

        foreach (var prefix in candidates)
        {
            try
            {
                _listener.Prefixes.Clear();
                _listener.Prefixes.Add(prefix);
                _listener.Start();
                BaseUrl = prefix.TrimEnd('/');
                IsRunning = true;
                _serverTask = Task.Run(() => ServeLoopAsync(_cts.Token));
                return BaseUrl;
            }
            catch
            {
                // Try fallback prefix
            }
        }

        return null;
    }

    private async Task ServeLoopAsync(CancellationToken token)
    {
        while (!token.IsCancellationRequested && _listener.IsListening)
        {
            HttpListenerContext? context = null;
            try
            {
                context = await _listener.GetContextAsync();
            }
            catch
            {
                break;
            }

            if (context is not null)
            {
                _ = Task.Run(() => HandleRequestAsync(context), token);
            }
        }
    }

    private async Task HandleRequestAsync(HttpListenerContext context)
    {
        try
        {
            var rawPath = context.Request.Url?.AbsolutePath ?? "/";
            var relativePath = Uri.UnescapeDataString(rawPath).TrimStart('/');
            if (string.IsNullOrWhiteSpace(relativePath))
            {
                relativePath = "index.html";
            }

            // Prevent path traversal
            relativePath = relativePath.Replace('\\', '/');
            if (relativePath.Contains("..", StringComparison.Ordinal))
            {
                context.Response.StatusCode = (int)HttpStatusCode.BadRequest;
                context.Response.Close();
                return;
            }

            var resolved = await TryOpenAssetAsync(relativePath);
            if (resolved is null)
            {
                // SPA fallback for client-side routes
                relativePath = "index.html";
                resolved = await TryOpenAssetAsync(relativePath);
            }

            if (resolved is null)
            {
                context.Response.StatusCode = (int)HttpStatusCode.NotFound;
                context.Response.Close();
                return;
            }

            await using (resolved)
            {
                var ext = Path.GetExtension(relativePath);
                context.Response.ContentType = MimeTypes.TryGetValue(ext, out var mime)
                    ? mime
                    : "application/octet-stream";
                context.Response.StatusCode = (int)HttpStatusCode.OK;
                context.Response.ContentLength64 = resolved.CanSeek ? resolved.Length : 0;
                if (!resolved.CanSeek)
                {
                    using var ms = new MemoryStream();
                    await resolved.CopyToAsync(ms);
                    var bytes = ms.ToArray();
                    context.Response.ContentLength64 = bytes.Length;
                    await context.Response.OutputStream.WriteAsync(bytes);
                }
                else
                {
                    await resolved.CopyToAsync(context.Response.OutputStream);
                }
            }
        }
        catch
        {
            try
            {
                context.Response.StatusCode = (int)HttpStatusCode.InternalServerError;
            }
            catch
            {
                // Ignore closed connection
            }
        }
        finally
        {
            try
            {
                context.Response.OutputStream.Close();
            }
            catch
            {
                // Ignore closed stream
            }
        }
    }

    private async Task<Stream?> TryOpenAssetAsync(string relativePath)
    {
        if (!string.IsNullOrEmpty(_diskDistRoot))
        {
            var diskPath = Path.Combine(
                _diskDistRoot,
                relativePath.Replace('/', Path.DirectorySeparatorChar));
            if (File.Exists(diskPath))
            {
                return File.OpenRead(diskPath);
            }
        }

        var packagePath = $"wwwroot/{relativePath}";
        try
        {
            if (await FileSystem.AppPackageFileExistsAsync(packagePath))
            {
                return await FileSystem.OpenAppPackageFileAsync(packagePath);
            }
        }
        catch
        {
            // Ignore missing package asset
        }

        return null;
    }

    private static string? FindWorkspaceDistDirectory()
    {
        try
        {
            var current = new DirectoryInfo(AppContext.BaseDirectory);
            for (var i = 0; i < 8 && current is not null; i++)
            {
                var candidate = Path.Combine(current.FullName, "dist");
                if (File.Exists(Path.Combine(candidate, "index.html")))
                {
                    return candidate;
                }
                current = current.Parent;
            }
        }
        catch
        {
            // Ignore filesystem probe errors on sandboxed mobile platforms
        }

        return null;
    }

    private static int GetAvailablePort()
    {
        using var socket = new TcpListener(IPAddress.Loopback, 0);
        socket.Start();
        var port = ((IPEndPoint)socket.LocalEndpoint).Port;
        socket.Stop();
        return port;
    }

    public void Dispose()
    {
        try
        {
            _cts.Cancel();
            if (_listener.IsListening)
            {
                _listener.Stop();
            }
            _listener.Close();
        }
        catch
        {
            // Ignore disposal exceptions
        }
        finally
        {
            _cts.Dispose();
        }
    }
}
