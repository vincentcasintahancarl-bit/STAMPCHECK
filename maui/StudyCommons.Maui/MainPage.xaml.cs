using StudyCommons.Maui.Services;

namespace StudyCommons.Maui;

public partial class MainPage : ContentPage
{
    private const string LocalDevUrl = "http://localhost:3000";
    private const string CloudAppUrl = "https://ais-pre-tfxsgsy2fibmidjvqpltkq-115558642475.asia-east1.run.app";

    private readonly LocalWebHost _localWebHost = new();
    private string _currentMode = "auto";
    private string _currentUrl = CloudAppUrl;
    private bool _initialized;

    public MainPage()
    {
        InitializeComponent();
        ConfigurePlatformWebView();
    }

    protected override async void OnAppearing()
    {
        base.OnAppearing();
        if (_initialized) return;
        _initialized = true;
        await LoadBestAvailableSourceAsync();
    }

    private async Task LoadBestAvailableSourceAsync()
    {
        FallbackOverlay.IsVisible = false;
        SourceStatusLabel.Text = "Checking local Vite server (localhost:3000)...";

        if (await IsUrlReachableAsync(LocalDevUrl))
        {
            NavigateTo(LocalDevUrl, "Local Dev · http://localhost:3000", "dev");
            return;
        }

        SourceStatusLabel.Text = "Checking bundled dist/ build...";
        var hostedLocalUrl = await _localWebHost.StartAsync();
        if (!string.IsNullOrEmpty(hostedLocalUrl))
        {
            NavigateTo(hostedLocalUrl, $"Bundled App · {hostedLocalUrl}", "bundled");
            return;
        }

        SourceStatusLabel.Text = "Opening Stamp Check Cloud...";
        NavigateTo(CloudAppUrl, "Stamp Check Cloud", "cloud");
    }

    private void NavigateTo(string url, string statusText, string mode)
    {
        _currentMode = mode;
        _currentUrl = url;
        FallbackOverlay.IsVisible = false;
        SourceStatusLabel.Text = statusText;
        SwitchSourceButton.Text = mode == "cloud" ? "Bundled" : "Cloud";
        AppWebView.Source = url;
    }

    private void OnBackClicked(object? sender, EventArgs e)
    {
        if (AppWebView.CanGoBack)
        {
            AppWebView.GoBack();
        }
    }

    private void OnReloadClicked(object? sender, EventArgs e)
    {
        FallbackOverlay.IsVisible = false;
        AppWebView.Reload();
    }

    private void OnOpenCloudClicked(object? sender, EventArgs e)
    {
        NavigateTo(CloudAppUrl, "Stamp Check Cloud", "cloud");
    }

    private async void OnSwitchSourceClicked(object? sender, EventArgs e)
    {
        if (_currentMode == "cloud")
        {
            var localUrl = await _localWebHost.StartAsync();
            if (!string.IsNullOrEmpty(localUrl))
            {
                NavigateTo(localUrl, $"Bundled App · {localUrl}", "bundled");
                return;
            }
        }

        NavigateTo(CloudAppUrl, "Stamp Check Cloud", "cloud");
    }

    private async void OnUseLocalDevClicked(object? sender, EventArgs e)
    {
        SourceStatusLabel.Text = "Checking http://localhost:3000...";
        if (await IsUrlReachableAsync(LocalDevUrl))
        {
            NavigateTo(LocalDevUrl, "Local Dev · http://localhost:3000", "dev");
            return;
        }

        FallbackMessageLabel.Text =
            "http://localhost:3000 is not responding yet. Run 'npm run dev' (or 'setup.bat -StartDev') first, or open Stamp Check Cloud.";
        FallbackOverlay.IsVisible = true;
        SourceStatusLabel.Text = "Local :3000 offline";
    }

    private async void OnOpenInBrowserClicked(object? sender, EventArgs e)
    {
        try
        {
            var target = string.IsNullOrWhiteSpace(_currentUrl) ? CloudAppUrl : _currentUrl;
            await Launcher.Default.OpenAsync(new Uri(target));
        }
        catch
        {
            FallbackMessageLabel.Text =
                $"Could not launch the system browser. Open {CloudAppUrl} manually in Chrome, Edge, or Safari.";
        }
    }

    private void OnWebViewNavigated(object? sender, WebNavigatedEventArgs e)
    {
        if (e.Result != WebNavigationResult.Success)
        {
            if (_currentMode == "dev")
            {
                FallbackMessageLabel.Text =
                    "Could not load http://localhost:3000. Run 'npm run dev' in the project root or switch to Stamp Check Cloud.";
                SourceStatusLabel.Text = "Local :3000 unreachable";
            }
            else if (_currentMode == "bundled")
            {
                FallbackMessageLabel.Text =
                    "Could not load the bundled app server. Switch to Stamp Check Cloud or run setup.bat to rebuild dist/.";
                SourceStatusLabel.Text = "Bundled server error";
            }
            else
            {
                FallbackMessageLabel.Text =
                    "Could not reach Stamp Check Cloud inside the embedded view. Check your internet connection, retry, or open it in your device browser.";
                SourceStatusLabel.Text = "Cloud connection issue";
            }

            FallbackOverlay.IsVisible = true;
            return;
        }

        FallbackOverlay.IsVisible = false;
    }

    private static async Task<bool> IsUrlReachableAsync(string url)
    {
        try
        {
            using var client = new HttpClient { Timeout = TimeSpan.FromMilliseconds(900) };
            using var response = await client.GetAsync(url, HttpCompletionOption.ResponseHeadersRead);
            return (int)response.StatusCode < 500;
        }
        catch
        {
            return false;
        }
    }

    private void ConfigurePlatformWebView()
    {
        AppWebView.HandlerChanged += (_, _) =>
        {
#if WINDOWS
            if (AppWebView.Handler?.PlatformView is Microsoft.UI.Xaml.Controls.WebView2 webView2)
            {
                webView2.CoreWebView2Initialized += (_, args) =>
                {
                    if (args.Exception is null && webView2.CoreWebView2 is not null)
                    {
                        var settings = webView2.CoreWebView2.Settings;
                        settings.AreDefaultScriptDialogsEnabled = true;
                        settings.IsScriptEnabled = true;
                        settings.IsWebMessageEnabled = true;
                        settings.IsGeneralAutofillEnabled = true;
                        settings.IsStatusBarEnabled = false;
                        settings.AreDevToolsEnabled = true;

                        webView2.CoreWebView2.NewWindowRequested += (_, newWindowArgs) =>
                        {
                            // Allow Firebase & Google OAuth popups to keep window.opener communication intact
                            if (IsAuthOrAppUrl(newWindowArgs.Uri))
                            {
                                newWindowArgs.Handled = false;
                                return;
                            }

                            // Open unrelated external links in the default system browser
                            if (Uri.TryCreate(newWindowArgs.Uri, UriKind.Absolute, out var externalUri))
                            {
                                newWindowArgs.Handled = true;
                                MainThread.BeginInvokeOnMainThread(async () =>
                                {
                                    try
                                    {
                                        await Launcher.Default.OpenAsync(externalUri);
                                    }
                                    catch
                                    {
                                        // Ignore launcher errors
                                    }
                                });
                            }
                        };
                    }
                };
            }
#elif ANDROID
            if (AppWebView.Handler?.PlatformView is Android.Webkit.WebView androidWebView)
            {
                var settings = androidWebView.Settings;
                settings.JavaScriptEnabled = true;
                settings.DomStorageEnabled = true;
                settings.DatabaseEnabled = true;
                settings.JavaScriptCanOpenWindowsAutomatically = true;
                settings.SetSupportMultipleWindows(true);

                // Remove WebView "; wv" token so Google OAuth sign-in does not return 403 disallowed_useragent
                var cleanedUa = CleanWebViewUserAgent(settings.UserAgentString);
                if (!string.IsNullOrWhiteSpace(cleanedUa))
                {
                    settings.UserAgentString = cleanedUa;
                }

                var cookieManager = Android.Webkit.CookieManager.Instance;
                if (cookieManager is not null)
                {
                    cookieManager.SetAcceptCookie(true);
                    cookieManager.SetAcceptThirdPartyCookies(androidWebView, true);
                }

                androidWebView.SetWebChromeClient(new MauiOAuthWebChromeClient(cleanedUa));
            }
#endif
        };
    }

    private static bool IsAuthOrAppUrl(string? rawUrl)
    {
        if (string.IsNullOrWhiteSpace(rawUrl) ||
            !Uri.TryCreate(rawUrl, UriKind.Absolute, out var uri))
        {
            return true;
        }

        var host = uri.Host.ToLowerInvariant();
        return host == "localhost"
            || host == "127.0.0.1"
            || host.EndsWith(".google.com", StringComparison.Ordinal)
            || host == "google.com"
            || host.EndsWith(".firebaseapp.com", StringComparison.Ordinal)
            || host.EndsWith(".web.app", StringComparison.Ordinal)
            || host.EndsWith(".run.app", StringComparison.Ordinal)
            || host.EndsWith(".googleusercontent.com", StringComparison.Ordinal);
    }

#if ANDROID
    private static string? CleanWebViewUserAgent(string? userAgent)
    {
        if (string.IsNullOrWhiteSpace(userAgent))
        {
            return userAgent;
        }

        return userAgent
            .Replace("; wv)", ")", StringComparison.Ordinal)
            .Replace("; wv;", ";", StringComparison.Ordinal)
            .Replace(" wv ", " ", StringComparison.Ordinal);
    }

    private sealed class MauiOAuthWebChromeClient : Android.Webkit.WebChromeClient
    {
        private readonly string? _cleanedUserAgent;

        public MauiOAuthWebChromeClient(string? cleanedUserAgent)
        {
            _cleanedUserAgent = cleanedUserAgent;
        }

        public override bool OnCreateWindow(
            Android.Webkit.WebView? view,
            bool isDialog,
            bool isUserGesture,
            Android.OS.Message? resultMsg)
        {
            if (view?.Context is null || resultMsg?.Obj is not Android.Webkit.WebView.WebViewTransport transport)
            {
                return false;
            }

            var popupDialog = new Android.App.Dialog(view.Context, global::Android.Resource.Style.ThemeDeviceDefaultLightNoActionBar);
            var popupWebView = new Android.Webkit.WebView(view.Context);

            var popupSettings = popupWebView.Settings;
            popupSettings.JavaScriptEnabled = true;
            popupSettings.DomStorageEnabled = true;
            popupSettings.DatabaseEnabled = true;
            popupSettings.JavaScriptCanOpenWindowsAutomatically = true;
            popupSettings.SetSupportMultipleWindows(true);
            if (!string.IsNullOrWhiteSpace(_cleanedUserAgent))
            {
                popupSettings.UserAgentString = _cleanedUserAgent;
            }

            var cookieManager = Android.Webkit.CookieManager.Instance;
            if (cookieManager is not null)
            {
                cookieManager.SetAcceptCookie(true);
                cookieManager.SetAcceptThirdPartyCookies(popupWebView, true);
            }

            popupWebView.SetWebViewClient(new Android.Webkit.WebViewClient());
            popupWebView.SetWebChromeClient(new PopupChildChromeClient(popupDialog));

            popupDialog.SetContentView(popupWebView);
            popupDialog.SetCancelable(true);
            popupDialog.DismissEvent += (_, _) =>
            {
                popupWebView.StopLoading();
                popupWebView.Destroy();
            };
            popupDialog.Show();

            transport.WebView = popupWebView;
            resultMsg.SendToTarget();
            return true;
        }

        private sealed class PopupChildChromeClient : Android.Webkit.WebChromeClient
        {
            private readonly Android.App.Dialog _dialog;

            public PopupChildChromeClient(Android.App.Dialog dialog)
            {
                _dialog = dialog;
            }

            public override void OnCloseWindow(Android.Webkit.WebView? window)
            {
                base.OnCloseWindow(window);
                if (_dialog.IsShowing)
                {
                    _dialog.Dismiss();
                }
            }
        }
    }
#endif
}
