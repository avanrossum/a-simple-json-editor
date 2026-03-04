import { contextBridge, ipcRenderer } from 'electron';

// ── Electron API (main renderer window) ──

const electronAPI = {
  // ── File Operations ──
  readFile: (filePath: string) => ipcRenderer.invoke('file:read', filePath),
  writeFile: (filePath: string, content: string) => ipcRenderer.invoke('file:write', filePath, content),
  getFileStat: (filePath: string) => ipcRenderer.invoke('file:stat', filePath),
  fileExists: (filePath: string) => ipcRenderer.invoke('file:exists', filePath),
  getBasename: (filePath: string) => ipcRenderer.invoke('file:basename', filePath),
  getDirname: (filePath: string) => ipcRenderer.invoke('file:dirname', filePath),
  trashFile: (filePath: string) => ipcRenderer.invoke('file:trash', filePath),
  showInFolder: (filePath: string) => ipcRenderer.invoke('file:show-in-folder', filePath),
  openFileDialog: () => ipcRenderer.invoke('file:open-dialog'),
  saveFileDialog: (defaultName?: string) => ipcRenderer.invoke('file:save-dialog', defaultName),

  // ── File Watching ──
  watchFile: (filePath: string) => ipcRenderer.invoke('watch:file', filePath),
  unwatchFile: (filePath: string) => ipcRenderer.invoke('watch:unwatch-file', filePath),
  onFileChanged: (callback: (filePath: string) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, filePath: string) => callback(filePath);
    ipcRenderer.on('file-changed', handler);
  },

  // ── Settings ──
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setSetting: (key: string, value: unknown) => ipcRenderer.invoke('settings:set', key, value),
  setSettings: (updates: Record<string, unknown>) => ipcRenderer.invoke('settings:set-multiple', updates),
  onSettingsChanged: (callback: (settings: Record<string, unknown>) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, settings: Record<string, unknown>) => callback(settings);
    ipcRenderer.on('settings-changed', handler);
  },

  // ── Recent Files ──
  getRecentFiles: () => ipcRenderer.invoke('recent:get-files'),
  addRecentFile: (filePath: string) => ipcRenderer.invoke('recent:add-file', filePath),

  // ── Dialogs ──
  showMessageBox: (options: Record<string, unknown>) => ipcRenderer.invoke('dialog:message-box', options),

  // ── App Info ──
  getVersion: () => ipcRenderer.invoke('app:version'),
  openExternal: (url: string) => ipcRenderer.invoke('app:open-external', url),
  getSystemTheme: () => ipcRenderer.invoke('app:system-theme'),
  getHomeDir: () => ipcRenderer.invoke('app:home-dir'),
  onThemeChanged: (callback: (theme: string) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, theme: string) => callback(theme);
    ipcRenderer.on('theme-changed', handler);
  },

  // ── Menu Events ──
  onMenuSave: (callback: () => void) => {
    ipcRenderer.on('menu:save', () => callback());
  },
  onMenuSaveAs: (callback: () => void) => {
    ipcRenderer.on('menu:save-as', () => callback());
  },
  onMenuNewFile: (callback: () => void) => {
    ipcRenderer.on('menu:new-file', () => callback());
  },
  onOpenFile: (callback: (filePath: string) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, filePath: string) => callback(filePath);
    ipcRenderer.on('open-file', handler);
  },
  onCloseTab: (callback: () => void) => {
    ipcRenderer.on('close-tab', () => callback());
  },
  onCloseWindow: (callback: () => void) => {
    ipcRenderer.on('close-window', () => callback());
  },
  onToggleSearch: (callback: () => void) => {
    ipcRenderer.on('toggle-search', () => callback());
  },
  onShowSettings: (callback: () => void) => {
    ipcRenderer.on('show-settings', () => callback());
  },
  onShowAbout: (callback: () => void) => {
    ipcRenderer.on('show-about', () => callback());
  },

  // ── Window ──
  confirmCloseWindow: () => ipcRenderer.invoke('window:confirm-close'),
  cancelCloseWindow: () => ipcRenderer.invoke('window:cancel-close'),

  // ── Session ──
  getSession: (windowId: string) => ipcRenderer.invoke('session:get', windowId),
  setSession: (windowId: string, data: Record<string, unknown>) => ipcRenderer.invoke('session:set', windowId, data),

  // ── Auto-Update ──
  checkForUpdates: () => ipcRenderer.invoke('app:check-for-updates'),
  onUpdateAvailable: (callback: (info: { version: string; releaseNotes?: string }) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, info: { version: string; releaseNotes?: string }) => callback(info);
    ipcRenderer.on('update-available', handler);
  },
  onUpdateProgress: (callback: (progress: { percent: number }) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, progress: { percent: number }) => callback(progress);
    ipcRenderer.on('update-progress', handler);
  },
  onUpdateDownloaded: (callback: () => void) => {
    ipcRenderer.on('update-downloaded', () => callback());
  },
  onUpdateError: (callback: (error: string) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, error: string) => callback(error);
    ipcRenderer.on('update-error', handler);
  },
};

// ── Settings API (settings window) ──

const settingsAPI = {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  setSetting: (key: string, value: unknown) => ipcRenderer.invoke('settings:set', key, value),
  setSettings: (updates: Record<string, unknown>) => ipcRenderer.invoke('settings:set-multiple', updates),
  onSettingsChanged: (callback: (settings: Record<string, unknown>) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, settings: Record<string, unknown>) => callback(settings);
    ipcRenderer.on('settings-changed', handler);
  },
  getVersion: () => ipcRenderer.invoke('app:version'),
  openExternal: (url: string) => ipcRenderer.invoke('app:open-external', url),
  close: () => ipcRenderer.send('settings:close'),
};

// ── Expose Both APIs ──

contextBridge.exposeInMainWorld('electronAPI', electronAPI);
contextBridge.exposeInMainWorld('settingsAPI', settingsAPI);
