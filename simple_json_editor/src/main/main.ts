import { app, BrowserWindow, ipcMain, nativeTheme, dialog } from 'electron';
import path from 'path';
import { Store } from './store';
import { FileWatcher } from './file-watcher';
import { registerIpcHandlers } from './ipc-handlers';
import { buildAndSetMenu } from './menu';
import {
  THEME_BG_COLORS,
  WINDOW_DEFAULTS,
  SETTINGS_WINDOW,
  UPDATE_DIALOG_SIZE,
  TIMING,
} from './constants';
import type { ResolvedTheme, ThemeSetting } from '../shared/types';

// ── State ──

const store = new Store();
const fileWatcher = new FileWatcher();
const isDev = process.argv.includes('--dev');
const windows = new Set<BrowserWindow>();
let settingsWindow: BrowserWindow | null = null;
let updateDialogWindow: BrowserWindow | null = null;
let isQuitting = false;
let isManualUpdateCheck = false;

// ── Theme Helpers ──

function resolveTheme(): ResolvedTheme {
  const theme: ThemeSetting = store.get('theme');
  if (theme === 'system') {
    return nativeTheme.shouldUseDarkColors ? 'dark' : 'light';
  }
  return theme === 'light' ? 'light' : 'dark';
}

function getBackgroundColor(): string {
  return THEME_BG_COLORS[resolveTheme()];
}

// ── Window Helpers ──

function getFocusedWindow(): BrowserWindow | null {
  return BrowserWindow.getFocusedWindow() || [...windows][0] || null;
}

function sendToFocused(channel: string, ...args: unknown[]): void {
  const win = getFocusedWindow();
  if (win && !win.isDestroyed()) {
    win.webContents.send(channel, ...args);
  }
}

function broadcastToAllWindows(channel: string, ...args: unknown[]): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send(channel, ...args);
    }
  }
}

// ── Main Window Creation ──

function createMainWindow(): BrowserWindow {
  const savedBounds = store.getWindowBounds();
  const offset = windows.size * 22;

  const win = new BrowserWindow({
    width: savedBounds?.width || WINDOW_DEFAULTS.DEFAULT_WIDTH,
    height: savedBounds?.height || WINDOW_DEFAULTS.DEFAULT_HEIGHT,
    x: savedBounds?.x != null ? savedBounds.x + offset : undefined,
    y: savedBounds?.y != null ? savedBounds.y + offset : undefined,
    minWidth: WINDOW_DEFAULTS.MIN_WIDTH,
    minHeight: WINDOW_DEFAULTS.MIN_HEIGHT,
    backgroundColor: getBackgroundColor(),
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 12, y: 12 },
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Track close state on the window
  (win as BrowserWindow & { _isClosing: boolean })._isClosing = false;

  windows.add(win);

  // ── Load URL ──

  if (isDev) {
    win.loadURL('http://localhost:5173/src/renderer/index.html');
  } else {
    win.loadFile(path.join(__dirname, '../../dist-renderer/src/renderer/index.html'));
  }

  win.once('ready-to-show', () => {
    win.show();
  });

  // ── Save Window Bounds (debounced) ──

  let boundsTimer: ReturnType<typeof setTimeout> | null = null;
  const saveBounds = (): void => {
    if (boundsTimer) clearTimeout(boundsTimer);
    boundsTimer = setTimeout(() => {
      if (win && !win.isDestroyed()) {
        store.setWindowBounds(win.getBounds());
      }
    }, TIMING.BOUNDS_SAVE_DEBOUNCE_MS);
  };

  win.on('resize', saveBounds);
  win.on('move', saveBounds);

  // ── Close Handling ──

  win.on('close', (e) => {
    const w = win as BrowserWindow & { _isClosing: boolean };
    if (w._isClosing || isQuitting) return; // Already confirmed or quitting
    e.preventDefault();
    win.webContents.send('close-window');
  });

  win.on('closed', () => {
    windows.delete(win);
  });

  // ── Security: prevent navigation and new windows ──

  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  return win;
}

// ── Settings Window ──

function createSettingsWindow(): void {
  // Don't create duplicates
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.focus();
    return;
  }

  settingsWindow = new BrowserWindow({
    width: SETTINGS_WINDOW.WIDTH,
    height: SETTINGS_WINDOW.HEIGHT,
    resizable: false,
    minimizable: false,
    maximizable: false,
    backgroundColor: getBackgroundColor(),
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 12, y: 12 },
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  if (isDev) {
    settingsWindow.loadURL('http://localhost:5173/src/settings/index.html');
  } else {
    settingsWindow.loadFile(path.join(__dirname, '../../dist-renderer/src/settings/index.html'));
  }

  settingsWindow.once('ready-to-show', () => {
    settingsWindow?.show();
  });

  settingsWindow.on('closed', () => {
    settingsWindow = null;
  });

  // Security
  settingsWindow.webContents.on('will-navigate', (e) => e.preventDefault());
  settingsWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
}

// ── Update Dialog Window ──

function createUpdateDialogWindow(info: { version: string; releaseNotes?: string }): void {
  // Close existing dialog
  if (updateDialogWindow && !updateDialogWindow.isDestroyed()) {
    updateDialogWindow.close();
    updateDialogWindow = null;
  }

  const parent = getFocusedWindow();
  const pos: { x?: number; y?: number } = {};
  if (parent && !parent.isDestroyed()) {
    const b = parent.getBounds();
    pos.x = Math.round(b.x + (b.width - UPDATE_DIALOG_SIZE.WIDTH) / 2);
    pos.y = Math.round(b.y + (b.height - UPDATE_DIALOG_SIZE.HEIGHT) / 2);
  }

  updateDialogWindow = new BrowserWindow({
    width: UPDATE_DIALOG_SIZE.WIDTH,
    height: UPDATE_DIALOG_SIZE.HEIGHT,
    ...pos,
    alwaysOnTop: true,
    resizable: false,
    minimizable: false,
    maximizable: false,
    frame: false,
    backgroundColor: getBackgroundColor(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  if (isDev) {
    updateDialogWindow.loadURL('http://localhost:5173/src/update-dialog/index.html');
  } else {
    updateDialogWindow.loadFile(path.join(__dirname, '../../dist-renderer/src/update-dialog/index.html'));
  }

  updateDialogWindow.once('ready-to-show', () => {
    if (updateDialogWindow && !updateDialogWindow.isDestroyed()) {
      updateDialogWindow.webContents.send('update-available', info);
    }
  });

  updateDialogWindow.on('closed', () => {
    updateDialogWindow = null;
  });
}

// ── Theme Broadcasting ──

function broadcastTheme(): void {
  const theme = resolveTheme();
  broadcastToAllWindows('theme-changed', theme);
}

// ── Menu Actions ──

function handleMenuOpen(filePath: string): void {
  sendToFocused('open-file', filePath);
  store.addRecentFile(filePath);
}

function handleMenuSave(): void {
  sendToFocused('menu:save');
}

function handleMenuSaveAs(): void {
  sendToFocused('menu:save-as');
}

function handleMenuNewFile(): void {
  sendToFocused('menu:new-file');
}

function handleCheckForUpdates(): void {
  isManualUpdateCheck = true;
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { autoUpdater } = require('electron-updater');
    autoUpdater.checkForUpdates().catch((err: Error) => {
      console.error('[main] Update check failed:', err.message);
    });
  } catch (err) {
    console.error('[main] Auto-updater not available');
  }
}

// ── Auto-Updater Setup ──

function setupAutoUpdater(): void {
  if (isDev) return; // Skip in dev mode

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { autoUpdater } = require('electron-updater');

    autoUpdater.autoDownload = false;
    autoUpdater.autoInstallOnAppQuit = true;

    autoUpdater.on('update-available', (info: { version: string; releaseNotes?: string | Array<{ note?: string }> }) => {
      isManualUpdateCheck = false;
      const releaseNotes = formatReleaseNotes(info);
      createUpdateDialogWindow({ version: info.version, releaseNotes });
    });

    autoUpdater.on('update-not-available', () => {
      if (isManualUpdateCheck) {
        isManualUpdateCheck = false;
        const win = getFocusedWindow();
        const opts: Electron.MessageBoxOptions = {
          type: 'info',
          title: 'No Updates Available',
          message: "You're running the latest version.",
          buttons: ['OK'],
        };
        if (win) {
          dialog.showMessageBox(win, opts);
        } else {
          dialog.showMessageBox(opts);
        }
      }
    });

    autoUpdater.on('download-progress', (progress: { percent: number }) => {
      if (updateDialogWindow && !updateDialogWindow.isDestroyed()) {
        updateDialogWindow.webContents.send('update-progress', { percent: Math.round(progress.percent) });
      }
    });

    autoUpdater.on('update-downloaded', () => {
      if (updateDialogWindow && !updateDialogWindow.isDestroyed()) {
        updateDialogWindow.webContents.send('update-downloaded');
      }
    });

    autoUpdater.on('error', (err: Error) => {
      console.error('[main] Auto-updater error:', err.message);
      if (isManualUpdateCheck) {
        isManualUpdateCheck = false;
        const win = getFocusedWindow();
        const opts: Electron.MessageBoxOptions = {
          type: 'error',
          title: 'Update Error',
          message: 'Failed to check for updates.',
          detail: err.message || 'Please try again later.',
          buttons: ['OK'],
        };
        if (win) {
          dialog.showMessageBox(win, opts);
        } else {
          dialog.showMessageBox(opts);
        }
      }
      if (updateDialogWindow && !updateDialogWindow.isDestroyed()) {
        updateDialogWindow.webContents.send('update-error', err.message);
      }
    });

    // ── Update IPC Handlers ──

    ipcMain.handle('app:check-for-updates', () => {
      handleCheckForUpdates();
    });

    ipcMain.handle('app:download-update', () => {
      autoUpdater.downloadUpdate().catch((err: Error) => {
        console.error('[main] Download update failed:', err.message);
      });
    });

    ipcMain.handle('app:restart-for-update', () => {
      autoUpdater.quitAndInstall(false, true);
    });

    // ── Schedule Update Checks ──

    setTimeout(() => {
      autoUpdater.checkForUpdates().catch((err: Error) => {
        console.error('[main] Scheduled update check failed:', err.message);
      });
    }, TIMING.UPDATE_CHECK_DELAY_MS);

    setInterval(() => {
      autoUpdater.checkForUpdates().catch(() => {
        // Silent failure for periodic checks
      });
    }, TIMING.UPDATE_CHECK_INTERVAL_MS);
  } catch (err) {
    console.error('[main] Auto-updater not available:', err);
  }
}

function formatReleaseNotes(info: { releaseNotes?: string | Array<{ note?: string } | string> }): string {
  if (!info.releaseNotes) return '';
  if (typeof info.releaseNotes === 'string') return info.releaseNotes;
  if (Array.isArray(info.releaseNotes)) {
    return info.releaseNotes
      .map((n) => (typeof n === 'string' ? n : n.note || ''))
      .join('\n\n');
  }
  return '';
}

// ── Settings Changed Handler ──

store.onSettingsChanged((settings) => {
  broadcastToAllWindows('settings-changed', settings);

  // Update window backgrounds when theme changes
  const theme = resolveTheme();
  const bgColor = THEME_BG_COLORS[theme];
  for (const win of windows) {
    if (!win.isDestroyed()) {
      win.setBackgroundColor(bgColor);
    }
  }
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.setBackgroundColor(bgColor);
  }

  // Rebuild menu in case recent files changed
  rebuildMenu();
});

// ── Menu Rebuild Helper ──

function rebuildMenu(): void {
  buildAndSetMenu({
    getFocusedWindow,
    store,
    onOpen: handleMenuOpen,
    onSave: handleMenuSave,
    onSaveAs: handleMenuSaveAs,
    onNewFile: handleMenuNewFile,
    onCheckForUpdates: handleCheckForUpdates,
  });
}

// ── App Lifecycle ──

app.whenReady().then(() => {
  // ── Register IPC Handlers ──

  registerIpcHandlers(store, fileWatcher);

  // ── Window Close Confirmation IPC ──

  ipcMain.handle('window:confirm-close', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (win && !win.isDestroyed()) {
      (win as BrowserWindow & { _isClosing: boolean })._isClosing = true;
      win.close();
    }
  });

  ipcMain.handle('window:cancel-close', () => {
    // If quit was in progress and user canceled, reset the flag
    isQuitting = false;
  });

  // ── Settings Window IPC ──

  ipcMain.on('settings:close', () => {
    if (settingsWindow && !settingsWindow.isDestroyed()) {
      settingsWindow.close();
    }
  });

  // Listen for show-settings requests from renderer
  ipcMain.on('show-settings', () => {
    createSettingsWindow();
  });

  // ── Create Main Window ──

  createMainWindow();

  // ── Build Application Menu ──

  rebuildMenu();

  // ── Theme Change Listener ──

  nativeTheme.on('updated', broadcastTheme);

  // ── Auto-Updater ──

  setupAutoUpdater();

  // ── macOS: Open File from Dock/Finder ──

  app.on('open-file', (event, filePath) => {
    event.preventDefault();
    if (windows.size > 0) {
      handleMenuOpen(filePath);
    } else {
      // No windows open, create one then open the file
      const win = createMainWindow();
      win.webContents.once('did-finish-load', () => {
        win.webContents.send('open-file', filePath);
        store.addRecentFile(filePath);
      });
    }
  });

  // ── macOS: Re-create window when clicking dock icon ──

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

// ── Quit Handling ──

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  isQuitting = true;
  fileWatcher.destroy();
});
