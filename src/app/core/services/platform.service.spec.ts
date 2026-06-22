import { TestBed } from '@angular/core/testing';
import { PlatformService } from './platform.service';

describe('PlatformService', () => {
  afterEach(() => {
    delete (window as any).electronAPI;
  });

  it('should report isElectron as false when window.electronAPI is absent (plain web build)', () => {
    const service = TestBed.inject(PlatformService);
    expect(service.isElectron).toBeFalse();
    expect(service.appVersion).toBeNull();
  });

  it('should report isElectron as true when the preload bridge is present', () => {
    (window as any).electronAPI = { isElectron: true, appVersion: '1.0.0' };

    // PlatformService reads window.electronAPI at field-initialization time,
    // so it must be constructed after the bridge is set on window.
    const service = TestBed.inject(PlatformService);
    expect(service.isElectron).toBeTrue();
    expect(service.appVersion).toBe('1.0.0');
  });
});
