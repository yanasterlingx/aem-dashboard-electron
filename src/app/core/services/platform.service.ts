import { Injectable } from '@angular/core';

/** Matches the shape exposed by electron/preload.js via contextBridge. */
interface ElectronApi {
  isElectron: true;
  appVersion: string | null;
}

declare global {
  interface Window {
    electronAPI?: ElectronApi;
  }
}

/**
 * Reads the `window.electronAPI` bridge that electron/preload.js exposes.
 * In the plain web build (ng serve / a normal browser tab) this is simply
 * undefined, so `isElectron` is false and the rest of the app behaves
 * exactly as the web version — this service only adds small, optional
 * desktop-specific touches (e.g. a "Desktop" badge), never a behavior fork.
 */
@Injectable({ providedIn: 'root' })
export class PlatformService {
  readonly isElectron: boolean = !!window.electronAPI?.isElectron;
  readonly appVersion: string | null = window.electronAPI?.appVersion ?? null;
}
