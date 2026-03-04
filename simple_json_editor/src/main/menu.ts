import { Menu, app, BrowserWindow, shell, dialog } from 'electron';
import type { Store } from './store';
import path from 'path';

// ── Types ──

interface MenuDeps {
  getFocusedWindow: () => BrowserWindow | null;
  store: Store;
  onOpen: (filePath: string) => void;
  onSave: () => void;
  onSaveAs: () => void;
  onNewFile: () => void;
  onCheckForUpdates: () => void;
}

// ── Send to Focused Window ──

function sendToFocused(getFocusedWindow: () => BrowserWindow | null, channel: string): void {
  const win = getFocusedWindow();
  if (win && !win.isDestroyed()) {
    win.webContents.send(channel);
  }
}

// ── Build Menu ──

function buildMenu(deps: MenuDeps): Electron.Menu {
  const { getFocusedWindow, store, onOpen, onSave, onSaveAs, onNewFile, onCheckForUpdates } = deps;
  const isMac = process.platform === 'darwin';

  // ── Recent Files Submenu ──

  const recentFiles = store.getRecentFiles();
  const recentSubmenu: Electron.MenuItemConstructorOptions[] =
    recentFiles.length > 0
      ? [
          ...recentFiles.map(
            (filePath): Electron.MenuItemConstructorOptions => ({
              label: path.basename(filePath),
              sublabel: filePath,
              click: () => onOpen(filePath),
            }),
          ),
          { type: 'separator' },
          {
            label: 'Clear Recent',
            click: () => {
              store.clearRecentFiles();
              buildAndSetMenu(deps);
            },
          },
        ]
      : [{ label: 'No Recent Files', enabled: false }];

  // ── Menu Template ──

  const template: Electron.MenuItemConstructorOptions[] = [
    // ── App Menu (macOS only) ──
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about' as const },
              {
                label: 'Check for Updates...',
                click: () => onCheckForUpdates(),
              },
              { type: 'separator' as const },
              {
                label: 'Settings...',
                accelerator: 'Cmd+,',
                click: () => sendToFocused(getFocusedWindow, 'show-settings'),
              },
              { type: 'separator' as const },
              { role: 'services' as const },
              { type: 'separator' as const },
              { role: 'hide' as const },
              { role: 'hideOthers' as const },
              { role: 'unhide' as const },
              { type: 'separator' as const },
              { role: 'quit' as const },
            ],
          },
        ]
      : []),

    // ── File Menu ──
    {
      label: 'File',
      submenu: [
        {
          label: 'New Tab',
          accelerator: 'CmdOrCtrl+T',
          click: () => onNewFile(),
        },
        {
          label: 'Open...',
          accelerator: 'CmdOrCtrl+O',
          click: async () => {
            const win = getFocusedWindow();
            const result = await dialog.showOpenDialog(win || BrowserWindow.getAllWindows()[0], {
              properties: ['openFile', 'multiSelections'],
              filters: [
                { name: 'JSON Files', extensions: ['json', 'jsonc', 'geojson'] },
                { name: 'All Files', extensions: ['*'] },
              ],
            });
            if (!result.canceled && result.filePaths.length > 0) {
              for (const filePath of result.filePaths) {
                onOpen(filePath);
              }
            }
          },
        },
        {
          label: 'Open Recent',
          submenu: recentSubmenu,
        },
        { type: 'separator' },
        {
          label: 'Save',
          accelerator: 'CmdOrCtrl+S',
          click: () => onSave(),
        },
        {
          label: 'Save As...',
          accelerator: 'CmdOrCtrl+Shift+S',
          click: () => onSaveAs(),
        },
        { type: 'separator' },
        {
          label: 'Close Tab',
          accelerator: 'CmdOrCtrl+W',
          click: () => sendToFocused(getFocusedWindow, 'close-tab'),
        },
        {
          label: 'Close Window',
          accelerator: 'CmdOrCtrl+Shift+W',
          click: () => {
            const win = getFocusedWindow();
            if (win) win.close(); // Triggers close handler -> dirty check
          },
        },
      ],
    },

    // ── Edit Menu ──
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
        { type: 'separator' },
        {
          label: 'Find',
          accelerator: 'CmdOrCtrl+F',
          click: () => sendToFocused(getFocusedWindow, 'toggle-search'),
        },
      ],
    },

    // ── View Menu ──
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },

    // ── Window Menu ──
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' },
        ...(isMac
          ? [{ type: 'separator' as const }, { role: 'front' as const }]
          : [{ role: 'close' as const }]),
      ],
    },

    // ── Help Menu ──
    {
      label: 'Help',
      submenu: [
        {
          label: 'About Simple JSON Editor',
          click: () => sendToFocused(getFocusedWindow, 'show-about'),
        },
        { type: 'separator' },
        {
          label: 'Visit Website',
          click: () => shell.openExternal('https://mipyip.com'),
        },
        {
          label: 'View on GitHub',
          click: () => shell.openExternal('https://github.com/avanrossum/a-simple-json-editor'),
        },
      ],
    },
  ];

  return Menu.buildFromTemplate(template);
}

// ── Build and Set Menu ──

export function buildAndSetMenu(deps: MenuDeps): void {
  const menu = buildMenu(deps);
  Menu.setApplicationMenu(menu);
}

// ── Create Menu (returns the Menu instance) ──

export function createMenu(deps: MenuDeps): Electron.Menu {
  return buildMenu(deps);
}
