[CmdletBinding()]
param(
  [switch]$StartDev,
  [switch]$InstallBun,
  [switch]$SkipBuild
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

function Add-PathIfExists {
  param([string]$DirPath)
  if ([string]::IsNullOrWhiteSpace($DirPath)) { return }
  if (Test-Path -LiteralPath $DirPath -PathType Container) {
    $currentParts = @($env:Path -split ';' | Where-Object { $_ })
    if ($currentParts -notcontains $DirPath) {
      $env:Path = "$DirPath;$env:Path"
    }
  }
}

function Refresh-SessionPath {
  $machinePath = [Environment]::GetEnvironmentVariable('Path', 'Machine')
  $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
  $combined = @($machinePath, $userPath) | Where-Object { -not [string]::IsNullOrWhiteSpace($_) }
  if ($combined.Count -gt 0) {
    $env:Path = ($combined -join ';')
  }

  Add-PathIfExists "$env:ProgramFiles\nodejs"
  Add-PathIfExists "$env:LOCALAPPDATA\Programs\nodejs"
  Add-PathIfExists "$env:LOCALAPPDATA\Programs"
  Add-PathIfExists "$env:USERPROFILE\.bun\bin"
}

function Find-Runtime {
  Refresh-SessionPath

  $nodeCmd = Get-Command node -ErrorAction SilentlyContinue
  $npmCmd = Get-Command npm -ErrorAction SilentlyContinue
  if ($nodeCmd -and $npmCmd) {
    return @{ Kind = 'node'; Node = $nodeCmd.Source; Npm = $npmCmd.Source }
  }

  $bunCmd = Get-Command bun -ErrorAction SilentlyContinue
  if ($bunCmd) {
    return @{ Kind = 'bun'; Bun = $bunCmd.Source }
  }

  return $null
}

Push-Location -LiteralPath $PSScriptRoot
try {
  Write-Host '==> Checking JavaScript runtime (Node.js / npm or Bun)...' -ForegroundColor Cyan
  $runtime = Find-Runtime

  if (-not $runtime) {
    $winget = Get-Command winget.exe -ErrorAction SilentlyContinue
    if (-not $winget) {
      $winget = Get-Command winget -ErrorAction SilentlyContinue
    }
    if (-not $winget) {
      throw 'Neither Node.js (npm) nor Bun was found, and winget.exe is unavailable. Install Node.js LTS from https://nodejs.org/ and re-run this script.'
    }

    if ($InstallBun) {
      Write-Host '==> Installing Bun via winget.exe (Oven-sh.Bun)...' -ForegroundColor Yellow
      & $winget.Source install --id Oven-sh.Bun --exact --silent --accept-package-agreements --accept-source-agreements
      if ($LASTEXITCODE -ne 0) {
        throw "winget failed to install Oven-sh.Bun (exit code $LASTEXITCODE)."
      }
    } else {
      Write-Host '==> Installing Node.js LTS via winget.exe (OpenJS.NodeJS.LTS)...' -ForegroundColor Yellow
      & $winget.Source install --id OpenJS.NodeJS.LTS --exact --silent --accept-package-agreements --accept-source-agreements
      if ($LASTEXITCODE -ne 0) {
        throw "winget failed to install OpenJS.NodeJS.LTS (exit code $LASTEXITCODE)."
      }
    }

    $runtime = Find-Runtime
    if (-not $runtime) {
      throw 'Runtime installation completed, but node/npm or bun was not detected on PATH yet. Open a new terminal and run setup.ps1 again.'
    }
  }

  if ($runtime.Kind -eq 'node') {
    $nodeVer = & $runtime.Node -v
    $npmVer = & $runtime.Npm -v
    Write-Host "==> Using Node.js $nodeVer and npm $npmVer" -ForegroundColor Green

    Write-Host '==> Installing dependencies into node_modules...' -ForegroundColor Cyan
    & $runtime.Npm install
    if ($LASTEXITCODE -ne 0) {
      throw "npm install failed with exit code $LASTEXITCODE."
    }

    if (-not $SkipBuild) {
      Write-Host '==> Building production bundle into dist...' -ForegroundColor Cyan
      & $runtime.Npm run build
      if ($LASTEXITCODE -ne 0) {
        throw "npm run build failed with exit code $LASTEXITCODE."
      }
    }

    if ($StartDev) {
      Write-Host '==> Starting Vite dev server on http://localhost:3000...' -ForegroundColor Cyan
      & $runtime.Npm run dev
    }
  } else {
    $bunVer = & $runtime.Bun -v
    Write-Host "==> Using Bun $bunVer" -ForegroundColor Green

    Write-Host '==> Installing dependencies into node_modules...' -ForegroundColor Cyan
    & $runtime.Bun install
    if ($LASTEXITCODE -ne 0) {
      throw "bun install failed with exit code $LASTEXITCODE."
    }

    if (-not $SkipBuild) {
      Write-Host '==> Building production bundle into dist...' -ForegroundColor Cyan
      & $runtime.Bun run build
      if ($LASTEXITCODE -ne 0) {
        throw "bun run build failed with exit code $LASTEXITCODE."
      }
    }

    if ($StartDev) {
      Write-Host '==> Starting Vite dev server on http://localhost:3000...' -ForegroundColor Cyan
      & $runtime.Bun run dev
    }
  }

  Write-Host '==> Setup complete.' -ForegroundColor Green
}
finally {
  Pop-Location
}
