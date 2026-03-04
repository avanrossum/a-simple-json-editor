// ── Domain Types ──

export type ViewMode = 'raw' | 'form';
export type ThemeSetting = 'dark' | 'light' | 'system';
export type ResolvedTheme = 'dark' | 'light';
export type AccentColor = 'blue' | 'purple' | 'pink' | 'red' | 'orange' | 'green' | 'amber';

export interface Tab {
  id: string;
  filePath: string | null;
  fileName: string;
  content: string;
  isDirty: boolean;
  mtime: number | null;
  viewMode: ViewMode;
}

export interface Settings {
  theme: ThemeSetting;
  accentColor: AccentColor;
  fontSize: number;
  fontFamily: string;
  showLineNumbers: boolean;
  indentSize: number;
  sortKeys: boolean;
  treePanelWidth: number;
  defaultView: ViewMode;
  recentFiles: string[];
  windowBounds: WindowBounds | null;
}

export interface WindowBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface WindowSession {
  openFiles: Array<{ filePath: string | null; content: string; viewMode: ViewMode }>;
  activeFile: string | null;
}

export interface DiffData {
  filePath: string;
  currentContent: string;
  externalContent: string;
}

// ── JSON Document Types ──

export type JsonNodeType = 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';

export interface JsonTreeNode {
  key: string;
  path: string;
  type: JsonNodeType;
  value: unknown;
  children?: JsonTreeNode[];
  childCount?: number;
}

// ── Dialog Types ──

export interface MessageBoxOptions {
  type?: string;
  buttons?: string[];
  message: string;
  detail?: string;
  defaultId?: number;
  title?: string;
  cancelId?: number;
  checkboxLabel?: string;
  checkboxChecked?: boolean;
}

export interface MessageBoxReturnValue {
  response: number;
  checkboxChecked: boolean;
}

// ── IPC Types ──

export interface IpcResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface FileReadResult {
  content: string;
  mtime: number;
}

export interface FileStat {
  isFile: boolean;
  isDirectory: boolean;
  mtime: number;
  size: number;
}

// ── IPC Channel Map ──
// Defines the contract for all IPC channels

export interface IpcInvokeChannelMap {
  // File operations
  'file:read': { args: [filePath: string]; result: IpcResult<FileReadResult> };
  'file:write': { args: [filePath: string, content: string]; result: IpcResult };
  'file:stat': { args: [filePath: string]; result: IpcResult<FileStat> };
  'file:exists': { args: [filePath: string]; result: boolean };
  'file:basename': { args: [filePath: string]; result: string };
  'file:dirname': { args: [filePath: string]; result: string };
  'file:trash': { args: [filePath: string]; result: IpcResult };
  'file:show-in-folder': { args: [filePath: string]; result: void };
  'file:open-dialog': { args: []; result: IpcResult<string[]> };
  'file:save-dialog': { args: [defaultName?: string]; result: IpcResult<string> };

  // File watching
  'watch:file': { args: [filePath: string]; result: void };
  'watch:unwatch-file': { args: [filePath: string]; result: void };

  // Settings
  'settings:get': { args: []; result: Settings };
  'settings:set': { args: [key: string, value: unknown]; result: void };
  'settings:set-multiple': { args: [updates: Partial<Settings>]; result: void };

  // Recent files
  'recent:get-files': { args: []; result: string[] };
  'recent:add-file': { args: [filePath: string]; result: void };

  // Dialogs
  'dialog:message-box': { args: [options: MessageBoxOptions]; result: MessageBoxReturnValue };

  // App info
  'app:version': { args: []; result: string };
  'app:open-external': { args: [url: string]; result: void };
  'app:system-theme': { args: []; result: ResolvedTheme };
  'app:home-dir': { args: []; result: string };

  // Window
  'window:confirm-close': { args: []; result: void };
  'window:cancel-close': { args: []; result: void };

  // Session
  'session:get': { args: [windowId: string]; result: WindowSession | null };
  'session:set': { args: [windowId: string, data: WindowSession]; result: void };
}

// ── Preload API Interface ──
// What the renderer sees via window.electronAPI

export interface ElectronAPI {
  // File operations
  readFile: (filePath: string) => Promise<IpcResult<FileReadResult>>;
  writeFile: (filePath: string, content: string) => Promise<IpcResult>;
  getFileStat: (filePath: string) => Promise<IpcResult<FileStat>>;
  fileExists: (filePath: string) => Promise<boolean>;
  getBasename: (filePath: string) => Promise<string>;
  getDirname: (filePath: string) => Promise<string>;
  trashFile: (filePath: string) => Promise<IpcResult>;
  showInFolder: (filePath: string) => Promise<void>;
  openFileDialog: () => Promise<IpcResult<string[]>>;
  saveFileDialog: (defaultName?: string) => Promise<IpcResult<string>>;

  // File watching
  watchFile: (filePath: string) => Promise<void>;
  unwatchFile: (filePath: string) => Promise<void>;
  onFileChanged: (callback: (filePath: string) => void) => void;

  // Settings
  getSettings: () => Promise<Settings>;
  setSetting: (key: string, value: unknown) => Promise<void>;
  setSettings: (updates: Partial<Settings>) => Promise<void>;
  onSettingsChanged: (callback: (settings: Settings) => void) => void;

  // Recent files
  getRecentFiles: () => Promise<string[]>;
  addRecentFile: (filePath: string) => Promise<void>;

  // Dialogs
  showMessageBox: (options: MessageBoxOptions) => Promise<MessageBoxReturnValue>;

  // App info
  getVersion: () => Promise<string>;
  openExternal: (url: string) => Promise<void>;
  getSystemTheme: () => Promise<ResolvedTheme>;
  getHomeDir: () => Promise<string>;
  onThemeChanged: (callback: (theme: ResolvedTheme) => void) => void;

  // Menu events
  onMenuSave: (callback: () => void) => void;
  onMenuSaveAs: (callback: () => void) => void;
  onMenuNewFile: (callback: () => void) => void;
  onOpenFile: (callback: (filePath: string) => void) => void;
  onCloseTab: (callback: () => void) => void;
  onCloseWindow: (callback: () => void) => void;
  onToggleSearch: (callback: () => void) => void;
  onShowSettings: (callback: () => void) => void;
  onShowAbout: (callback: () => void) => void;

  // Window
  confirmCloseWindow: () => Promise<void>;
  cancelCloseWindow: () => Promise<void>;

  // Session
  getSession: (windowId: string) => Promise<WindowSession | null>;
  setSession: (windowId: string, data: WindowSession) => Promise<void>;

  // Auto-update
  checkForUpdates: () => Promise<void>;
  onUpdateAvailable: (callback: (info: { version: string; releaseNotes?: string }) => void) => void;
  onUpdateProgress: (callback: (progress: { percent: number }) => void) => void;
  onUpdateDownloaded: (callback: () => void) => void;
  onUpdateError: (callback: (error: string) => void) => void;
}

// ── Settings Preload API ──

export interface SettingsAPI {
  getSettings: () => Promise<Settings>;
  setSetting: (key: string, value: unknown) => Promise<void>;
  setSettings: (updates: Partial<Settings>) => Promise<void>;
  onSettingsChanged: (callback: (settings: Settings) => void) => void;
  getVersion: () => Promise<string>;
  openExternal: (url: string) => Promise<void>;
  close: () => void;
}
