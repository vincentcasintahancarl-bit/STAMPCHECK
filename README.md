# StudyCommons

Collaborative school lesson Q&A, study notes, and classroom workspace built with React, Vite, Tailwind CSS, and Firebase.

## Local Setup (Windows)

If Node.js (`npm`) or Bun is not installed yet (or `node_modules` and `dist` are missing), run the included Windows bootstrap script. It checks `PATH` as well as `C:\Program Files\nodejs`, `%LOCALAPPDATA%\Programs\nodejs`, and `%USERPROFILE%\.bun\bin`, installs **Node.js LTS** automatically via `winget.exe` if needed, installs dependencies (`node_modules`), and builds `dist`.

From PowerShell:

```powershell
.\setup.ps1
```

To also start the Vite dev server on port `3000` (`vite --port=3000 --host=0.0.0.0`):

```powershell
.\setup.ps1 -StartDev
```

Or from Command Prompt / File Explorer:

```bat
setup.bat -StartDev
```

If you prefer installing Bun via `winget` instead of Node.js LTS:

```powershell
.\setup.ps1 -InstallBun
```

## Manual Commands

Once Node.js (or Bun) is installed:

```bash
npm install
npm run build
npm run dev
```

Copy `.env.example` to `.env` if configuring environment variables locally.

## Open in Visual Studio (.NET MAUI)

A `.NET 10 MAUI` wrapper solution is included at the workspace root so you can open and run the app directly in **Visual Studio 2026** (Android, iOS, Mac Catalyst, or Windows):

1. Ensure Visual Studio has the **.NET Multi-platform App UI development** workload installed.
2. Open **`StudyCommons.sln`** in Visual Studio (double-click `StudyCommons.sln` or choose **File -> Open -> Project/Solution**).
3. Select an **Android** emulator/device or **iOS** simulator/device (with Pair to Mac) and press **F5**.

On launch, `StudyCommons.Maui` automatically:
1. Connects to your local Vite dev server (`http://localhost:3000`) if running,
2. Otherwise serves the built `dist/` bundle over `http://localhost` (no Node.js runtime needed if `dist/` is built or bundled),
3. Or falls back to the hosted StudyCommons Cloud app, with toolbar buttons to switch between **Local :3000**, **Bundled**, and **Cloud**.

