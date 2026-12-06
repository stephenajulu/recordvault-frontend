import { afterEach, describe, expect, it } from 'vitest';
import { getRuntimeConfig } from './runtime';

describe('getRuntimeConfig', () => {
  const originalWindow = globalThis.window;

  afterEach(() => {
    if (originalWindow) {
      globalThis.window.__CONFIG__ = undefined;
    } else {
      // @ts-expect-error cleanup test shim
      delete globalThis.window;
    }
  });

  it('keeps default RecordVault Kenya hover color when primary is #1D4ED8', () => {
    // @ts-expect-error minimal test shim
    globalThis.window = { __CONFIG__: { BRAND_PRIMARY_HEX: '#1D4ED8' } };
    const cfg = getRuntimeConfig();
    expect(cfg.BRAND_PRIMARY_HEX).toBe('#1D4ED8');
    expect(cfg.BRAND_PRIMARY_HOVER_HEX).toBe('#1E40AF');
  });

  it('derives a darkened hover shade when tenant customizes BRAND_PRIMARY_HEX', () => {
    // @ts-expect-error minimal test shim
    globalThis.window = { __CONFIG__: { BRAND_PRIMARY_HEX: '#0F766E' } };
    const cfg = getRuntimeConfig();
    expect(cfg.BRAND_PRIMARY_HEX).toBe('#0F766E');
    expect(cfg.BRAND_PRIMARY_HOVER_HEX).toBe('#0D655F');
  });
});
