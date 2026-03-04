import { useState, useCallback, useEffect, useRef } from 'react';
import type { Tab, ViewMode } from '../../shared/types';

// ── Helpers ──

function createEmptyTab(defaultView: ViewMode = 'raw'): Tab {
  return {
    id: crypto.randomUUID(),
    filePath: null,
    fileName: 'Untitled',
    content: '{\n  \n}',
    isDirty: false,
    mtime: null,
    viewMode: defaultView,
  };
}

function extractFileName(filePath: string): string {
  const parts = filePath.split('/');
  return parts[parts.length - 1] || filePath;
}

// ── Hook ──

export function useFileOperations() {
  const [tabs, setTabs] = useState<Tab[]>(() => [createEmptyTab()]);
  const [activeTabId, setActiveTabId] = useState<string | null>(() => tabs[0]?.id ?? null);
  const defaultViewRef = useRef<ViewMode>('raw');
  const savedContentMap = useRef<Map<string, string>>(new Map());

  // Track saved content for dirty detection
  useEffect(() => {
    for (const tab of tabs) {
      if (!savedContentMap.current.has(tab.id)) {
        savedContentMap.current.set(tab.id, tab.content);
      }
    }
  }, [tabs]);

  // ── Derived ──

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? null;

  // ── Load Default View Setting ──

  useEffect(() => {
    window.electronAPI.getSettings().then((settings) => {
      defaultViewRef.current = settings.defaultView;
    });
  }, []);

  // ── Open File ──

  const openFile = useCallback(
    async (filePath?: string) => {
      let paths: string[] = [];

      if (filePath) {
        paths = [filePath];
      } else {
        const result = await window.electronAPI.openFileDialog();
        if (!result.success || !result.data || result.data.length === 0) return;
        paths = result.data;
      }

      for (const fp of paths) {
        // Check if file is already open
        const existing = tabs.find((t) => t.filePath === fp);
        if (existing) {
          setActiveTabId(existing.id);
          continue;
        }

        const result = await window.electronAPI.readFile(fp);
        if (!result.success || !result.data) continue;

        const fileName = extractFileName(fp);
        const newTab: Tab = {
          id: crypto.randomUUID(),
          filePath: fp,
          fileName,
          content: result.data.content,
          isDirty: false,
          mtime: result.data.mtime,
          viewMode: defaultViewRef.current,
        };

        savedContentMap.current.set(newTab.id, result.data.content);

        setTabs((prev) => {
          // If there's a single empty untitled tab, replace it
          if (
            prev.length === 1 &&
            prev[0].filePath === null &&
            !prev[0].isDirty &&
            prev[0].content === '{\n  \n}'
          ) {
            return [newTab];
          }
          return [...prev, newTab];
        });
        setActiveTabId(newTab.id);

        await window.electronAPI.addRecentFile(fp);
      }
    },
    [tabs]
  );

  // ── Save File ──

  const saveFile = useCallback(
    async (tabId?: string) => {
      const id = tabId ?? activeTabId;
      if (!id) return;

      const tab = tabs.find((t) => t.id === id);
      if (!tab) return;

      if (tab.filePath) {
        const result = await window.electronAPI.writeFile(tab.filePath, tab.content);
        if (result.success) {
          savedContentMap.current.set(id, tab.content);
          const stat = await window.electronAPI.getFileStat(tab.filePath);
          setTabs((prev) =>
            prev.map((t) =>
              t.id === id
                ? { ...t, isDirty: false, mtime: stat.data?.mtime ?? t.mtime }
                : t
            )
          );
        }
      } else {
        // No file path — use Save As
        const dialogResult = await window.electronAPI.saveFileDialog(tab.fileName);
        if (!dialogResult.success || !dialogResult.data) return;

        const fp = dialogResult.data;
        const result = await window.electronAPI.writeFile(fp, tab.content);
        if (result.success) {
          const fileName = extractFileName(fp);
          savedContentMap.current.set(id, tab.content);
          const stat = await window.electronAPI.getFileStat(fp);
          setTabs((prev) =>
            prev.map((t) =>
              t.id === id
                ? {
                    ...t,
                    filePath: fp,
                    fileName,
                    isDirty: false,
                    mtime: stat.data?.mtime ?? null,
                  }
                : t
            )
          );
          await window.electronAPI.addRecentFile(fp);
        }
      }
    },
    [activeTabId, tabs]
  );

  // ── Save File As ──

  const saveFileAs = useCallback(
    async (tabId?: string) => {
      const id = tabId ?? activeTabId;
      if (!id) return;

      const tab = tabs.find((t) => t.id === id);
      if (!tab) return;

      const dialogResult = await window.electronAPI.saveFileDialog(tab.fileName);
      if (!dialogResult.success || !dialogResult.data) return;

      const fp = dialogResult.data;
      const result = await window.electronAPI.writeFile(fp, tab.content);
      if (result.success) {
        const fileName = extractFileName(fp);
        savedContentMap.current.set(id, tab.content);
        const stat = await window.electronAPI.getFileStat(fp);
        setTabs((prev) =>
          prev.map((t) =>
            t.id === id
              ? {
                  ...t,
                  filePath: fp,
                  fileName,
                  isDirty: false,
                  mtime: stat.data?.mtime ?? null,
                }
              : t
          )
        );
        await window.electronAPI.addRecentFile(fp);
      }
    },
    [activeTabId, tabs]
  );

  // ── New Tab ──

  const newTab = useCallback(() => {
    const tab = createEmptyTab(defaultViewRef.current);
    savedContentMap.current.set(tab.id, tab.content);
    setTabs((prev) => [...prev, tab]);
    setActiveTabId(tab.id);
  }, []);

  // ── Close Tab ──

  const closeTab = useCallback(
    async (tabId: string): Promise<boolean> => {
      const tab = tabs.find((t) => t.id === tabId);
      if (!tab) return true;

      if (tab.isDirty) {
        const result = await window.electronAPI.showMessageBox({
          type: 'warning',
          message: `Do you want to save changes to "${tab.fileName}"?`,
          detail: 'Your changes will be lost if you don\'t save them.',
          buttons: ['Save', 'Don\'t Save', 'Cancel'],
          defaultId: 0,
          cancelId: 2,
        });

        if (result.response === 2) return false; // Cancel
        if (result.response === 0) {
          await saveFile(tabId); // Save
        }
        // Don't Save (response === 1) — proceed to close
      }

      // Clean up saved content tracking
      savedContentMap.current.delete(tabId);

      setTabs((prev) => {
        const remaining = prev.filter((t) => t.id !== tabId);
        if (remaining.length === 0) {
          // Always keep at least one tab
          const empty = createEmptyTab(defaultViewRef.current);
          savedContentMap.current.set(empty.id, empty.content);
          return [empty];
        }
        return remaining;
      });

      setActiveTabId((prevActiveId) => {
        if (prevActiveId !== tabId) return prevActiveId;
        // Switch to nearest tab
        const idx = tabs.findIndex((t) => t.id === tabId);
        const remaining = tabs.filter((t) => t.id !== tabId);
        if (remaining.length === 0) return null;
        const newIdx = Math.min(idx, remaining.length - 1);
        return remaining[newIdx].id;
      });

      return true;
    },
    [tabs, saveFile]
  );

  // ── Switch Tab ──

  const switchTab = useCallback((tabId: string) => {
    setActiveTabId(tabId);
  }, []);

  // ── Update Content ──

  const updateContent = useCallback((tabId: string, content: string) => {
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== tabId) return t;
        const savedContent = savedContentMap.current.get(tabId) ?? '';
        const isDirty = content !== savedContent;
        return { ...t, content, isDirty };
      })
    );
  }, []);

  // ── Update View Mode ──

  const updateViewMode = useCallback((tabId: string, mode: ViewMode) => {
    setTabs((prev) =>
      prev.map((t) => (t.id === tabId ? { ...t, viewMode: mode } : t))
    );
  }, []);

  // ── Menu Event Listeners ──

  useEffect(() => {
    window.electronAPI.onMenuSave(() => {
      saveFile();
    });

    window.electronAPI.onMenuSaveAs(() => {
      saveFileAs();
    });

    window.electronAPI.onMenuNewFile(() => {
      newTab();
    });

    window.electronAPI.onOpenFile((filePath: string) => {
      openFile(filePath);
    });

    window.electronAPI.onCloseTab(() => {
      if (activeTabId) {
        closeTab(activeTabId);
      }
    });

    window.electronAPI.onCloseWindow(async () => {
      // Try to close all tabs
      const currentTabs = tabs;
      for (const tab of currentTabs) {
        const closed = await closeTab(tab.id);
        if (!closed) {
          await window.electronAPI.cancelCloseWindow();
          return;
        }
      }
      await window.electronAPI.confirmCloseWindow();
    });
  }, [saveFile, saveFileAs, newTab, openFile, closeTab, activeTabId, tabs]);

  // ── Drag & Drop ──

  useEffect(() => {
    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };

    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const files = e.dataTransfer?.files;
      if (!files || files.length === 0) return;

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const filePath = (file as unknown as { path: string }).path;
        if (filePath) {
          openFile(filePath);
        }
      }
    };

    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('drop', handleDrop);

    return () => {
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('drop', handleDrop);
    };
  }, [openFile]);

  return {
    tabs,
    activeTabId,
    activeTab,
    openFile,
    saveFile,
    saveFileAs,
    newTab,
    closeTab,
    switchTab,
    updateContent,
    updateViewMode,
  };
}
