import { app } from 'electron';
import fs from 'fs';
import path from 'path';
import type { Settings, WindowBounds, WindowSession } from '../shared/types';
import { DEFAULT_SETTINGS, TIMING } from './constants';

// ── Store Data Shape ──

interface StoreData {
  settings: Settings;
  sessions: Record<string, WindowSession>;
}

// ── Settings Change Callback ──

type SettingsChangedCallback = (settings: Settings) => void;

// ── Store Class ──

export class Store {
  private _filePath: string;
  private _data: StoreData;
  private _saveTimer: ReturnType<typeof setTimeout> | null = null;
  private _onSettingsChanged: SettingsChangedCallback | null = null;

  constructor() {
    this._filePath = path.join(app.getPath('userData'), 'settings.json');
    this._data = {
      settings: { ...DEFAULT_SETTINGS },
      sessions: {},
    };
    this._load();
  }

  // ── Event Callback ──

  onSettingsChanged(callback: SettingsChangedCallback): void {
    this._onSettingsChanged = callback;
  }

  private _notifySettingsChanged(): void {
    if (this._onSettingsChanged) {
      this._onSettingsChanged(this.getAll());
    }
  }

  // ── Settings Accessors ──

  get<K extends keyof Settings>(key: K): Settings[K] {
    return this._data.settings[key];
  }

  set<K extends keyof Settings>(key: K, value: Settings[K]): void {
    this._data.settings[key] = value;
    this._save();
    this._notifySettingsChanged();
  }

  getAll(): Settings {
    return { ...this._data.settings };
  }

  setMultiple(updates: Partial<Settings>): void {
    Object.assign(this._data.settings, updates);
    this._save();
    this._notifySettingsChanged();
  }

  // ── Window Bounds ──

  getWindowBounds(): WindowBounds | null {
    return this._data.settings.windowBounds;
  }

  setWindowBounds(bounds: WindowBounds): void {
    this._data.settings.windowBounds = bounds;
    this._debouncedSave();
  }

  // ── Recent Files ──

  addRecentFile(filePath: string): void {
    const recents = this._data.settings.recentFiles || [];
    const filtered = recents.filter((f) => f !== filePath);
    filtered.unshift(filePath);
    this._data.settings.recentFiles = filtered.slice(0, 10);
    this._save();
  }

  getRecentFiles(): string[] {
    return [...(this._data.settings.recentFiles || [])];
  }

  clearRecentFiles(): void {
    this._data.settings.recentFiles = [];
    this._save();
  }

  // ── Session (per-window) ──

  getWindowSession(windowId: string): WindowSession | null {
    return this._data.sessions?.[windowId] ?? null;
  }

  setWindowSession(windowId: string, sessionData: WindowSession): void {
    this._data.sessions[windowId] = sessionData;
    this._debouncedSave();
  }

  removeWindowSession(windowId: string): void {
    if (this._data.sessions) {
      delete this._data.sessions[windowId];
      this._debouncedSave();
    }
  }

  getAllWindowSessions(): Record<string, WindowSession> {
    return this._data.sessions || {};
  }

  // ── Persistence ──

  private _load(): void {
    try {
      if (fs.existsSync(this._filePath)) {
        const raw = fs.readFileSync(this._filePath, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<StoreData>;
        this._data.settings = { ...DEFAULT_SETTINGS, ...parsed.settings };
        this._data.sessions = parsed.sessions || {};
      }
    } catch (err) {
      console.error('[store] Failed to load settings:', err);
      this._data.settings = { ...DEFAULT_SETTINGS };
      this._data.sessions = {};
    }
  }

  private _save(): void {
    try {
      const dir = path.dirname(this._filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(this._filePath, JSON.stringify(this._data, null, 2));
    } catch (err) {
      console.error('[store] Failed to save settings:', err);
    }
  }

  private _debouncedSave(): void {
    if (this._saveTimer) clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => this._save(), TIMING.BOUNDS_SAVE_DEBOUNCE_MS);
  }
}
