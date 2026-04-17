import { describe, expect, it } from 'vitest';

import { menuConfig } from './menuConfig';

describe('menuConfig', () => {
  it('has expected sections', () => {
    const labels = menuConfig.map((s) => s.label);
    expect(labels).toContain('MAIN');
    expect(labels).toContain('CLIENT MANAGEMENT');
    expect(labels).toContain('INVESTMENT');
    expect(labels).toContain('OPERATIONS');
    expect(labels).toContain('ADMINISTRATION');
  });

  it('Dashboard has no permission requirement', () => {
    const main = menuConfig.find((s) => s.label === 'MAIN');
    const dashboard = main?.items.find((i) => i.label === 'Dashboard');
    expect(dashboard?.permission).toBeNull();
    expect(dashboard?.path).toBe('/dashboard');
  });

  it('all items have label, path, and icon', () => {
    for (const section of menuConfig) {
      for (const item of section.items) {
        expect(item.label).toBeTruthy();
        expect(item.path).toBeTruthy();
        expect(item.icon).toBeTruthy();
      }
    }
  });
});
