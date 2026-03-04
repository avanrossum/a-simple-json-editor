import type { Settings } from '../shared/types';

// ── Theme Background Colors ──
// Used to set window background before renderer loads (prevents flash)
export const THEME_BG_COLORS: Record<string, string> = {
  dark: '#1a1d23',
  light: '#f5f5f7',
};

// ── Window Defaults ──
export const WINDOW_DEFAULTS = {
  MIN_WIDTH: 800,
  MIN_HEIGHT: 500,
  DEFAULT_WIDTH: 1100,
  DEFAULT_HEIGHT: 700,
} as const;

export const SETTINGS_WINDOW = {
  WIDTH: 500,
  HEIGHT: 560,
} as const;

export const UPDATE_DIALOG_SIZE = {
  WIDTH: 460,
  HEIGHT: 400,
} as const;

// ── Timing ──
export const TIMING = {
  SAVE_DEBOUNCE_MS: 300,
  BOUNDS_SAVE_DEBOUNCE_MS: 500,
  FILE_WATCH_DEBOUNCE_MS: 500,
  UPDATE_CHECK_DELAY_MS: 3000,
  UPDATE_CHECK_INTERVAL_MS: 4 * 60 * 60 * 1000,
} as const;

// ── Default Settings ──
export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  accentColor: 'blue',
  fontSize: 14,
  fontFamily: 'default',
  showLineNumbers: true,
  indentSize: 2,
  sortKeys: false,
  treePanelWidth: 280,
  defaultView: 'raw',
  recentFiles: [],
  windowBounds: null,
};
