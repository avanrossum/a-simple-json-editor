import { ipcMain, dialog, shell, app, nativeTheme, BrowserWindow } from 'electron';
import fs from 'fs';
import path from 'path';
import type { Settings, WindowSession, ResolvedTheme } from '../shared/types';
import type { Store } from './store';
import type { FileWatcher } from './file-watcher';

// ── Session Storage ──

const sessions = new Map<string, WindowSession>();

// ── Broadcast Helper ──

function broadcastToAllWindows(channel: string, ...args: unknown[]): void {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send(channel, ...args);
    }
  }
}

// ── Register All IPC Handlers ──

export function registerIpcHandlers(store: Store, fileWatcher: FileWatcher): void {
  // ── File Operations ──

  ipcMain.handle('file:read', async (_event, filePath: string) => {
    try {
      const [content, stat] = await Promise.all([
        fs.promises.readFile(filePath, 'utf-8'),
        fs.promises.stat(filePath),
      ]);
      return { success: true, data: { content, mtime: stat.mtimeMs } };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return { success: false, error: message };
    }
  });

  ipcMain.handle('file:write', async (_event, filePath: string, content: string) => {
    try {
      // Pause watcher to avoid self-trigger
      fileWatcher.pauseWatch(filePath);

      await fs.promises.writeFile(filePath, content, 'utf-8');

      // Resume watcher after a short delay to let the FS event settle
      setTimeout(() => fileWatcher.resumeWatch(filePath), 100);

      return { success: true };
    } catch (err) {
      fileWatcher.resumeWatch(filePath);
      const message = err instanceof Error ? err.message : String(err);
      return { success: false, error: message };
    }
  });

  ipcMain.handle('file:stat', async (_event, filePath: string) => {
    try {
      const stat = await fs.promises.stat(filePath);
      return {
        success: true,
        data: {
          isFile: stat.isFile(),
          isDirectory: stat.isDirectory(),
          mtime: stat.mtimeMs,
          size: stat.size,
        },
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return { success: false, error: message };
    }
  });

  ipcMain.handle('file:exists', async (_event, filePath: string) => {
    try {
      await fs.promises.access(filePath, fs.constants.F_OK);
      return true;
    } catch {
      return false;
    }
  });

  ipcMain.handle('file:basename', (_event, filePath: string) => {
    return path.basename(filePath);
  });

  ipcMain.handle('file:dirname', (_event, filePath: string) => {
    return path.dirname(filePath);
  });

  ipcMain.handle('file:trash', async (_event, filePath: string) => {
    try {
      await shell.trashItem(filePath);
      return { success: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return { success: false, error: message };
    }
  });

  ipcMain.handle('file:show-in-folder', (_event, filePath: string) => {
    shell.showItemInFolder(filePath);
  });

  ipcMain.handle('file:open-dialog', async () => {
    try {
      const result = await dialog.showOpenDialog({
        properties: ['openFile', 'multiSelections'],
        filters: [
          { name: 'JSON Files', extensions: ['json', 'jsonc', 'geojson'] },
          { name: 'All Files', extensions: ['*'] },
        ],
      });

      if (result.canceled) {
        return { success: false, error: 'Dialog canceled' };
      }
      return { success: true, data: result.filePaths };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return { success: false, error: message };
    }
  });

  ipcMain.handle('file:save-dialog', async (_event, defaultName?: string) => {
    try {
      const result = await dialog.showSaveDialog({
        defaultPath: defaultName || 'untitled.json',
        filters: [
          { name: 'JSON Files', extensions: ['json'] },
          { name: 'All Files', extensions: ['*'] },
        ],
      });

      if (result.canceled || !result.filePath) {
        return { success: false, error: 'Dialog canceled' };
      }
      return { success: true, data: result.filePath };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return { success: false, error: message };
    }
  });

  // ── File Watching ──

  ipcMain.handle('watch:file', (_event, filePath: string) => {
    fileWatcher.watch(filePath, (changedPath: string) => {
      broadcastToAllWindows('file-changed', changedPath);
    });
  });

  ipcMain.handle('watch:unwatch-file', (_event, filePath: string) => {
    fileWatcher.unwatch(filePath);
  });

  // ── Settings ──

  ipcMain.handle('settings:get', () => {
    return store.getAll();
  });

  ipcMain.handle('settings:set', (_event, key: string, value: unknown) => {
    store.set(key as keyof Settings, value as Settings[keyof Settings]);
  });

  ipcMain.handle('settings:set-multiple', (_event, updates: Partial<Settings>) => {
    store.setMultiple(updates);
  });

  // ── Recent Files ──

  ipcMain.handle('recent:get-files', () => {
    return store.getRecentFiles();
  });

  ipcMain.handle('recent:add-file', (_event, filePath: string) => {
    store.addRecentFile(filePath);
  });

  // ── Dialogs ──

  ipcMain.handle('dialog:message-box', async (_event, options: Electron.MessageBoxOptions) => {
    const win = BrowserWindow.fromWebContents(_event.sender);
    if (win) {
      return dialog.showMessageBox(win, options);
    }
    return dialog.showMessageBox(options);
  });

  // ── App Info ──

  ipcMain.handle('app:version', () => {
    return app.getVersion();
  });

  ipcMain.handle('app:open-external', async (_event, url: string) => {
    await shell.openExternal(url);
  });

  ipcMain.handle('app:system-theme', (): ResolvedTheme => {
    return nativeTheme.shouldUseDarkColors ? 'dark' : 'light';
  });

  ipcMain.handle('app:home-dir', () => {
    return app.getPath('home');
  });

  // ── Session ──

  ipcMain.handle('session:get', (_event, windowId: string) => {
    return sessions.get(windowId) ?? null;
  });

  ipcMain.handle('session:set', (_event, windowId: string, data: WindowSession) => {
    sessions.set(windowId, data);
  });
}
