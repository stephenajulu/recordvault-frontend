export interface RuntimeConfig {
  APP_NAME: string;
  APP_TAGLINE: string;
  BRAND_PRIMARY_HEX: string;
  BRAND_PRIMARY_HOVER_HEX: string;
  LOGO_URL: string;
  REF_CUSTOM_FIELD: string;
  API_VERSION: string;
}

declare global {
  interface Window {
    __CONFIG__?: Partial<RuntimeConfig>;
  }
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function pickString(
  runtimeVal: string | undefined,
  envVal: string | undefined,
  fallback: string,
): string {
  const candidate = (runtimeVal ?? envVal ?? '').trim();
  return candidate.length > 0 ? candidate : fallback;
}

function pickHex(
  runtimeVal: string | undefined,
  envVal: string | undefined,
  fallback: string,
): string {
  const candidate = pickString(runtimeVal, envVal, fallback);
  return HEX_COLOR_RE.test(candidate) ? candidate : fallback;
}

function hexToRgba(hex: string, alpha: number): string {
  const r = Number.parseInt(hex.slice(1, 3), 16);
  const g = Number.parseInt(hex.slice(3, 5), 16);
  const b = Number.parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function darkenHex(hex: string, ratio = 0.14): string {
  const r = Math.max(0, Math.round(Number.parseInt(hex.slice(1, 3), 16) * (1 - ratio)));
  const g = Math.max(0, Math.round(Number.parseInt(hex.slice(3, 5), 16) * (1 - ratio)));
  const b = Math.max(0, Math.round(Number.parseInt(hex.slice(5, 7), 16) * (1 - ratio)));
  const toHex = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function getRuntimeConfig(): RuntimeConfig {
  const winCfg = typeof window !== 'undefined' ? window.__CONFIG__ ?? {} : {};
  const env = import.meta.env;

  const primaryHex = pickHex(
    winCfg.BRAND_PRIMARY_HEX,
    env.VITE_BRAND_PRIMARY_HEX,
    '#1D4ED8',
  );
  const defaultHoverHex =
    primaryHex.toUpperCase() === '#1D4ED8' ? '#1E40AF' : darkenHex(primaryHex);

  return {
    APP_NAME: pickString(winCfg.APP_NAME, env.VITE_APP_NAME, 'RecordVault Kenya'),
    APP_TAGLINE: pickString(
      winCfg.APP_TAGLINE,
      env.VITE_APP_TAGLINE,
      'Your Records. Instantly Searchable.',
    ),
    BRAND_PRIMARY_HEX: primaryHex,
    BRAND_PRIMARY_HOVER_HEX: pickHex(
      winCfg.BRAND_PRIMARY_HOVER_HEX,
      env.VITE_BRAND_PRIMARY_HOVER_HEX,
      defaultHoverHex,
    ),
    LOGO_URL: pickString(winCfg.LOGO_URL, env.VITE_LOGO_URL, '/images/logo.png'),
    REF_CUSTOM_FIELD: pickString(
      winCfg.REF_CUSTOM_FIELD,
      env.VITE_REF_CUSTOM_FIELD,
      'Reference ID',
    ),
    API_VERSION: pickString(winCfg.API_VERSION, env.VITE_API_VERSION, '10'),
  };
}

export const runtimeConfig: RuntimeConfig = getRuntimeConfig();

export function applyRuntimeBranding(): void {
  if (typeof document === 'undefined') return;
  const cfg = getRuntimeConfig();
  const root = document.documentElement;
  root.style.setProperty('--brand-primary', cfg.BRAND_PRIMARY_HEX);
  root.style.setProperty('--brand-primary-hover', cfg.BRAND_PRIMARY_HOVER_HEX);
  root.style.setProperty('--brand-primary-tint', hexToRgba(cfg.BRAND_PRIMARY_HEX, 0.08));
  document.title = `${cfg.APP_NAME} — Records Archive`;
}
