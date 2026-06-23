const { app, BrowserWindow, shell, session } = require('electron');
const path = require('path');

// In dev, ELECTRON_START_URL points at the Angular dev server
// (ng serve, http://localhost:4200) so you get live reload. In a
// packaged build, it's unset and we load the built Angular files
// straight off disk via dist/aem-dashboard/index.html.
const DEV_SERVER_URL = process.env.ELECTRON_START_URL;
const isDev = !!DEV_SERVER_URL;

/**
 * A Content-Security-Policy is only applied in production. Angular's dev
 * build (`ng serve`) uses an eval-based webpack devtool for fast rebuilds,
 * which genuinely needs 'unsafe-eval' — adding a strict CSP here would
 * either break dev mode or force loosening the policy everywhere just to
 * accommodate it. The production build (AOT, devtool: source-map, no eval)
 * has no such requirement, so it gets the real, restrictive policy.
 * connect-src includes the Aemenersol API host since the app calls it
 * directly from the renderer.
 */
const PRODUCTION_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data:",
  "connect-src 'self' http://test-demo.aemenersol.com https://test-demo.aemenersol.com"
].join('; ');

/** @type {BrowserWindow | null} */
let mainWindow = null;

function createMainWindow() {
  if (!isDev) {
    session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          'Content-Security-Policy': [PRODUCTION_CSP]
        }
      });
    });
  }

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    show: false,
    backgroundColor: '#0F1B2D', // matches the app's navy brand color — avoids a white flash on load
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // Sandboxed preload scripts only get a polyfilled `require` covering
      // a small allowlist of modules — reading package.json directly from
      // preload isn't reliably supported there. main.js has full Node
      // access, so it reads the version here and hands it to preload as a
      // process argument, which IS available to a sandboxed preload script.
      additionalArguments: [`--app-version=${app.getVersion()}`]
    }
  });

  if (isDev) {
    mainWindow.loadURL(DEV_SERVER_URL);
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'aem-dashboard', 'index.html'));
  }

  // Show only once content is ready, to avoid a blank/white flash window.
  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  // Any attempt to open a link (e.g. target="_blank") opens the user's
  // default browser instead of a second Electron window — keeps the app's
  // navigable surface limited to its own bundled content, per Electron's
  // security guidance on restricting navigation.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createMainWindow);

app.on('window-all-closed', () => {
  // Standard cross-platform convention: quit fully on Windows/Linux,
  // stay alive in the dock on macOS until the user explicitly quits.
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createMainWindow();
  }
});
