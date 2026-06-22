const { contextBridge } = require('electron');

/**
 * Deliberately minimal: the renderer (the Angular app) does its own login
 * API calls and its own PouchDB offline-cache work directly — there's no
 * need to proxy either through IPC, so this preload script doesn't expose
 * any IPC channels at all. It only tells the renderer "you're running
 * inside Electron" and what version, which the Angular app can use for
 * small UI differences (e.g. hiding a web-only banner).
 *
 * contextIsolation is enabled in main.js, so this is the only safe way for
 * the renderer to learn anything about its host — see Electron's security
 * guidance on contextBridge vs. directly assigning to `window`.
 *
 * With `sandbox: true` on the BrowserWindow, this preload script only gets
 * a polyfilled `require` covering a small allowlist of modules — reading
 * package.json directly from here isn't reliably supported. `process` is
 * one of the globals the sandboxed preload environment does provide, so
 * main.js passes the app version in via `additionalArguments` and we read
 * it back out of `process.argv` here.
 */
const versionArg = process.argv.find(arg => arg.startsWith('--app-version='));
const appVersion = versionArg ? versionArg.split('=')[1] : null;

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  appVersion
});
