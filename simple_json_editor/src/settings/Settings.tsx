import { useState, useEffect, useCallback } from 'react';
import type { Settings as SettingsType, ThemeSetting, AccentColor, ViewMode } from '../shared/types';

// ── Constants ──

const THEME_OPTIONS: ThemeSetting[] = ['dark', 'light', 'system'];

const ACCENT_COLORS: { value: AccentColor; color: string }[] = [
  { value: 'blue', color: '#3b82f6' },
  { value: 'purple', color: '#8b5cf6' },
  { value: 'pink', color: '#ec4899' },
  { value: 'red', color: '#f43f5e' },
  { value: 'orange', color: '#f97316' },
  { value: 'green', color: '#10b981' },
  { value: 'amber', color: '#f59e0b' },
];

const FONT_SIZE_OPTIONS = [12, 13, 14, 15, 16];

const FONT_FAMILY_OPTIONS = [
  { value: 'default', label: 'Default' },
  { value: 'SF Mono', label: 'SF Mono' },
  { value: 'Menlo', label: 'Menlo' },
  { value: 'Monaco', label: 'Monaco' },
  { value: 'Consolas', label: 'Consolas' },
];

const INDENT_OPTIONS = [2, 4];

const VIEW_OPTIONS: { value: ViewMode; label: string }[] = [
  { value: 'raw', label: 'Raw' },
  { value: 'form', label: 'Form' },
];

// ── Helpers ──

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function resolveTheme(theme: ThemeSetting): 'dark' | 'light' {
  if (theme === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return theme;
}

// ── Component ──

export default function Settings() {
  const [settings, setSettings] = useState<SettingsType | null>(null);
  const [version, setVersion] = useState('');

  // ── Load initial settings and version ──
  useEffect(() => {
    window.settingsAPI.getSettings().then((s) => {
      setSettings(s);
      applyThemeToDOM(s.theme, s.accentColor);
    });
    window.settingsAPI.getVersion().then(setVersion);
  }, []);

  // ── Listen for external settings changes ──
  useEffect(() => {
    window.settingsAPI.onSettingsChanged((updated) => {
      setSettings(updated);
      applyThemeToDOM(updated.theme, updated.accentColor);
    });
  }, []);

  // ── Listen for system theme changes ──
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => {
      if (settings?.theme === 'system') {
        document.documentElement.dataset.theme = resolveTheme('system');
      }
    };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [settings?.theme]);

  // ── Apply theme and accent to <html> ──
  function applyThemeToDOM(theme: ThemeSetting, accent: AccentColor): void {
    document.documentElement.dataset.theme = resolveTheme(theme);
    document.documentElement.dataset.accent = accent;
  }

  // ── Update a single setting ──
  const updateSetting = useCallback(
    <K extends keyof SettingsType>(key: K, value: SettingsType[K]) => {
      setSettings((prev) => {
        if (!prev) return prev;
        const next = { ...prev, [key]: value };

        // Apply visual changes immediately
        if (key === 'theme' || key === 'accentColor') {
          applyThemeToDOM(
            key === 'theme' ? (value as ThemeSetting) : prev.theme,
            key === 'accentColor' ? (value as AccentColor) : prev.accentColor
          );
        }

        return next;
      });
      window.settingsAPI.setSetting(key, value);
    },
    []
  );

  if (!settings) return null;

  return (
    <div className="settings-container">
      <div className="settings-title">Settings</div>

      {/* ── Appearance ── */}
      <div className="settings-group">
        <div className="settings-group-title">Appearance</div>

        <div className="settings-row">
          <span className="settings-label">Theme</span>
          <div className="segmented-control">
            {THEME_OPTIONS.map((t) => (
              <button
                key={t}
                className={settings.theme === t ? 'active' : ''}
                onClick={() => updateSetting('theme', t)}
              >
                {capitalize(t)}
              </button>
            ))}
          </div>
        </div>

        <div className="settings-row">
          <span className="settings-label">Accent Color</span>
          <div className="color-picker">
            {ACCENT_COLORS.map(({ value, color }) => (
              <div
                key={value}
                className={`color-swatch ${settings.accentColor === value ? 'active' : ''}`}
                style={{ background: color }}
                title={capitalize(value)}
                onClick={() => updateSetting('accentColor', value)}
              />
            ))}
          </div>
        </div>
      </div>

      {/* ── Editor ── */}
      <div className="settings-group">
        <div className="settings-group-title">Editor</div>

        <div className="settings-row">
          <span className="settings-label">Font Size</span>
          <select
            className="select-input"
            value={settings.fontSize}
            onChange={(e) => updateSetting('fontSize', Number(e.target.value))}
          >
            {FONT_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {size}px
              </option>
            ))}
          </select>
        </div>

        <div className="settings-row">
          <span className="settings-label">Font Family</span>
          <select
            className="select-input"
            value={settings.fontFamily}
            onChange={(e) => updateSetting('fontFamily', e.target.value)}
          >
            {FONT_FAMILY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="settings-row">
          <span className="settings-label">Line Numbers</span>
          <label className="toggle">
            <input
              type="checkbox"
              checked={settings.showLineNumbers}
              onChange={(e) => updateSetting('showLineNumbers', e.target.checked)}
            />
            <span className="toggle-slider" />
          </label>
        </div>

        <div className="settings-row">
          <span className="settings-label">Indentation</span>
          <div className="segmented-control">
            {INDENT_OPTIONS.map((size) => (
              <button
                key={size}
                className={settings.indentSize === size ? 'active' : ''}
                onClick={() => updateSetting('indentSize', size)}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Behavior ── */}
      <div className="settings-group">
        <div className="settings-group-title">Behavior</div>

        <div className="settings-row">
          <span className="settings-label">Default View</span>
          <div className="segmented-control">
            {VIEW_OPTIONS.map(({ value, label }) => (
              <button
                key={value}
                className={settings.defaultView === value ? 'active' : ''}
                onClick={() => updateSetting('defaultView', value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="settings-row">
          <span className="settings-label">Sort Keys</span>
          <label className="toggle">
            <input
              type="checkbox"
              checked={settings.sortKeys}
              onChange={(e) => updateSetting('sortKeys', e.target.checked)}
            />
            <span className="toggle-slider" />
          </label>
        </div>
      </div>

      {/* ── About ── */}
      <div className="settings-group">
        <div className="settings-group-title">About</div>

        <div className="settings-row">
          <div className="about-info">
            <span className="about-name">Simple JSON Editor</span>
            <span className="about-version">v{version || '...'}</span>
          </div>
        </div>

        <div className="settings-row">
          <div className="about-links">
            <button
              className="link-button"
              onClick={() => window.settingsAPI.openExternal('https://mipyip.com')}
            >
              Website
            </button>
            <button
              className="link-button"
              onClick={() =>
                window.settingsAPI.openExternal(
                  'https://github.com/avanrossum/simple-json-editor'
                )
              }
            >
              GitHub
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
