import { useState, useEffect, useCallback, useRef } from 'react';
import type { Settings, ResolvedTheme, DiffData, ViewMode } from '../shared/types';
import { EditorView } from '@codemirror/view';
import { useFileOperations } from './hooks/useFileOperations';
import { useJsonDocument } from './hooks/useJsonDocument';
import { useTreeState } from './hooks/useTreeState';
import TabBar from './components/TabBar';
import Toolbar from './components/Toolbar';
import SearchReplace from './components/SearchReplace';
import TreePanel from './components/TreePanel';
import JsonEditor from './components/JsonEditor';
import FormView from './components/FormView';
import DiffView from './components/DiffView';

// ── App Component ──

const App: React.FC = () => {
  // ── File Operations ──

  const fileOps = useFileOperations();
  const {
    tabs,
    activeTabId,
    activeTab,
    newTab,
    closeTab,
    switchTab,
    updateContent,
    updateViewMode,
  } = fileOps;

  // ── JSON Document (for active tab) ──

  const jsonDoc = useJsonDocument(activeTab?.content ?? '{\n  \n}');
  const {
    content: jsonContent,
    setContent: setJsonContent,
    parsedJson,
    parseError,
    treeNodes,
    updateAtPath,
    deleteAtPath,
    addToObject,
    addToArray,
    formatJson,
    minifyJson,
    sortKeys,
    isExternalUpdateRef,
  } = jsonDoc;

  // ── Tree State ──

  const treeState = useTreeState(treeNodes);
  const {
    expandedPaths,
    selectedPath,
    setSelectedPath,
    toggleExpand,
  } = treeState;

  // ── Settings ──

  const [fontSize, setFontSize] = useState(14);
  const [fontFamily, setFontFamily] = useState('default');
  const [showLineNumbers, setShowLineNumbers] = useState(true);
  const [indentSize, setIndentSize] = useState(2);
  const [treePanelWidth, setTreePanelWidth] = useState(280);

  // ── UI State ──

  const [searchOpen, setSearchOpen] = useState(false);
  const [diffData, setDiffData] = useState<DiffData | null>(null);
  const [showAbout, setShowAbout] = useState(false);
  const [appVersion, setAppVersion] = useState('');

  // ── Refs ──

  const editorViewRef = useRef<EditorView | null>(null);
  const prevActiveTabIdRef = useRef<string | null>(null);
  const watchedFileRef = useRef<string | null>(null);

  // ── Tab Sync ──
  // When the active tab changes, sync JSON document content

  useEffect(() => {
    const prevId = prevActiveTabIdRef.current;
    const newId = activeTabId;

    // Save current content back to old tab before switching
    if (prevId && prevId !== newId) {
      updateContent(prevId, jsonContent);
    }

    // Load new tab's content into JSON document
    if (activeTab) {
      setJsonContent(activeTab.content, true);
    }

    prevActiveTabIdRef.current = newId;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTabId]);

  // ── Editor onChange → update tab content ──

  const handleEditorChange = useCallback(
    (newContent: string) => {
      setJsonContent(newContent);
      if (activeTabId) {
        updateContent(activeTabId, newContent);
      }
    },
    [activeTabId, setJsonContent, updateContent]
  );

  // ── View Mode Change ──

  const handleViewModeChange = useCallback(
    (mode: ViewMode) => {
      if (activeTabId) {
        updateViewMode(activeTabId, mode);
      }
    },
    [activeTabId, updateViewMode]
  );

  // ── Load Settings ──

  useEffect(() => {
    const loadSettings = async () => {
      const settings = await window.electronAPI.getSettings();
      applySettings(settings);
    };
    loadSettings();

    window.electronAPI.getVersion().then(setAppVersion);
  }, []);

  const applySettings = useCallback((settings: Settings) => {
    setFontSize(settings.fontSize);
    setFontFamily(settings.fontFamily);
    setShowLineNumbers(settings.showLineNumbers);
    setIndentSize(settings.indentSize);
    setTreePanelWidth(settings.treePanelWidth);

    // Apply theme
    const applyTheme = async () => {
      let resolvedTheme: ResolvedTheme;
      if (settings.theme === 'system') {
        resolvedTheme = await window.electronAPI.getSystemTheme();
      } else {
        resolvedTheme = settings.theme;
      }
      document.documentElement.setAttribute('data-theme', resolvedTheme);
    };
    applyTheme();

    // Apply accent
    document.documentElement.setAttribute('data-accent', settings.accentColor);

    // Apply editor font
    document.documentElement.style.setProperty('--editor-font-size', settings.fontSize + 'px');
    if (settings.fontFamily !== 'default') {
      document.documentElement.style.setProperty(
        '--editor-font-family',
        `"${settings.fontFamily}", var(--font-mono)`
      );
    } else {
      document.documentElement.style.setProperty('--editor-font-family', 'var(--font-mono)');
    }
  }, []);

  // ── Settings Changed Listener ──

  useEffect(() => {
    window.electronAPI.onSettingsChanged((settings: Settings) => {
      applySettings(settings);
    });
  }, [applySettings]);

  // ── Theme Changed Listener ──

  useEffect(() => {
    window.electronAPI.onThemeChanged((theme: ResolvedTheme) => {
      document.documentElement.setAttribute('data-theme', theme);
    });
  }, []);

  // ── File Watcher ──

  useEffect(() => {
    const filePath = activeTab?.filePath ?? null;

    // Unwatch previous file
    if (watchedFileRef.current && watchedFileRef.current !== filePath) {
      window.electronAPI.unwatchFile(watchedFileRef.current);
    }

    // Watch new file
    if (filePath) {
      window.electronAPI.watchFile(filePath);
    }

    watchedFileRef.current = filePath;

    return () => {
      if (watchedFileRef.current) {
        window.electronAPI.unwatchFile(watchedFileRef.current);
        watchedFileRef.current = null;
      }
    };
  }, [activeTab?.filePath]);

  // ── File Changed Listener ──

  useEffect(() => {
    window.electronAPI.onFileChanged(async (changedPath: string) => {
      // Only handle if the changed file is the currently active tab
      if (!activeTab || activeTab.filePath !== changedPath) return;

      const result = await window.electronAPI.readFile(changedPath);
      if (!result.success || !result.data) return;

      const externalContent = result.data.content;

      // If content hasn't actually changed, skip
      if (externalContent === jsonContent) return;

      // If the file is not dirty, just accept the external change
      if (!activeTab.isDirty) {
        setJsonContent(externalContent, true);
        if (activeTabId) {
          updateContent(activeTabId, externalContent);
        }
        return;
      }

      // File is dirty and changed externally — show diff
      setDiffData({
        filePath: changedPath,
        currentContent: jsonContent,
        externalContent,
      });
    });
  }, [activeTab, activeTabId, jsonContent, setJsonContent, updateContent]);

  // ── Menu Event Listeners ──

  useEffect(() => {
    window.electronAPI.onToggleSearch(() => {
      setSearchOpen((prev) => !prev);
    });

    window.electronAPI.onShowAbout(() => {
      setShowAbout(true);
    });

    window.electronAPI.onShowSettings(() => {
      // Settings window is handled by main process — nothing to do here
    });
  }, []);

  // ── Resize Handle ──

  const handleResizeStart = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      const startX = e.clientX;
      const startWidth = treePanelWidth;

      document.body.classList.add('is-resizing');

      const handleMouseMove = (moveEvent: MouseEvent) => {
        const delta = moveEvent.clientX - startX;
        const newWidth = Math.max(140, Math.min(500, startWidth + delta));
        setTreePanelWidth(newWidth);
      };

      const handleMouseUp = () => {
        document.body.classList.remove('is-resizing');
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);

        // Save tree panel width to settings
        window.electronAPI.setSetting('treePanelWidth', treePanelWidth);
      };

      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    },
    [treePanelWidth]
  );

  // ── Tree Node Selection → Scroll Editor ──

  const handleSelectNode = useCallback(
    (path: string) => {
      setSelectedPath(path);

      // Try to scroll the editor to show the selected path's content
      if (editorViewRef.current && path) {
        // Find the key in content text
        const segments = path.split(/[.[\]]+/).filter(Boolean);
        const lastKey = segments[segments.length - 1];
        if (lastKey && lastKey !== 'root') {
          // Search for the key in the document
          const doc = editorViewRef.current.state.doc.toString();
          const searchStr = `"${lastKey}"`;
          const pos = doc.indexOf(searchStr);
          if (pos !== -1) {
            editorViewRef.current.dispatch({
              selection: { anchor: pos, head: pos + searchStr.length },
              scrollIntoView: true,
            });
          }
        }
      }
    },
    [setSelectedPath]
  );

  // ── Copy Path ──

  const handleCopyPath = useCallback(() => {
    if (selectedPath) {
      navigator.clipboard.writeText(selectedPath);
    }
  }, [selectedPath]);

  // ── Validate ──

  const handleValidate = useCallback(() => {
    if (parseError) {
      window.electronAPI.showMessageBox({
        type: 'warning',
        message: 'Invalid JSON',
        detail: parseError,
        buttons: ['OK'],
      });
    } else {
      window.electronAPI.showMessageBox({
        type: 'info',
        message: 'Valid JSON',
        detail: 'The current document contains valid JSON.',
        buttons: ['OK'],
      });
    }
  }, [parseError]);

  // ── Diff View Handlers ──

  const handleKeepCurrent = useCallback(() => {
    setDiffData(null);
  }, []);

  const handleAcceptExternal = useCallback(() => {
    if (diffData) {
      setJsonContent(diffData.externalContent, true);
      if (activeTabId) {
        updateContent(activeTabId, diffData.externalContent);
      }
    }
    setDiffData(null);
  }, [diffData, activeTabId, setJsonContent, updateContent]);

  const handleCloseDiff = useCallback(() => {
    setDiffData(null);
  }, []);

  // ── Search Replace Handlers ──

  const handleReplaceContent = useCallback(
    (newContent: string) => {
      setJsonContent(newContent);
      if (activeTabId) {
        updateContent(activeTabId, newContent);
      }
    },
    [activeTabId, setJsonContent, updateContent]
  );

  // ── About Modal ──

  const handleOpenExternal = useCallback((url: string) => {
    window.electronAPI.openExternal(url);
  }, []);

  // ── Render ──

  const viewMode = activeTab?.viewMode ?? 'raw';

  return (
    <div className="app">
      {/* ── Title Bar ── */}
      <div className="title-bar">
        <div className="drag-region" />
        <TabBar
          tabs={tabs}
          activeTabId={activeTabId}
          onSwitchTab={switchTab}
          onCloseTab={closeTab}
          onNewTab={newTab}
        />
      </div>

      {/* ── Toolbar ── */}
      <Toolbar
        viewMode={viewMode}
        onChangeMode={handleViewModeChange}
        onFormat={() => formatJson(indentSize)}
        onMinify={minifyJson}
        onValidate={handleValidate}
        onSortKeys={sortKeys}
        onCopyPath={handleCopyPath}
        parseError={parseError}
        selectedPath={selectedPath}
      />

      {/* ── Search Bar ── */}
      <SearchReplace
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        content={jsonContent}
        onReplaceContent={handleReplaceContent}
      />

      {/* ── Main Content ── */}
      <div className="main-content">
        {viewMode === 'raw' ? (
          <>
            <div className="tree-column" style={{ width: treePanelWidth }}>
              <TreePanel
                nodes={treeNodes}
                expandedPaths={expandedPaths}
                selectedPath={selectedPath}
                onToggleExpand={toggleExpand}
                onSelectNode={handleSelectNode}
              />
            </div>
            <div className="resize-handle" onMouseDown={handleResizeStart} />
            <div className="editor-column">
              <JsonEditor
                content={jsonContent}
                onChange={handleEditorChange}
                isExternalUpdateRef={isExternalUpdateRef}
                editorViewRef={editorViewRef}
                showLineNumbers={showLineNumbers}
                fontSize={fontSize}
                fontFamily={fontFamily}
                indentSize={indentSize}
              />
              {parseError && (
                <div className="editor-error-bar">
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
                  </svg>
                  {parseError}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="form-view-container">
            <FormView
              parsedJson={parsedJson}
              treeNodes={treeNodes}
              onUpdateAtPath={updateAtPath}
              onDeleteAtPath={deleteAtPath}
              onAddToObject={addToObject}
              onAddToArray={addToArray}
            />
          </div>
        )}
      </div>

      {/* ── Status Bar ── */}
      <div className="status-bar">
        <span className="status-bar-item">
          {activeTab?.filePath || 'Untitled'}
        </span>
        <span className="status-bar-spacer" />
        {parseError ? (
          <span className="status-bar-item status-bar-error">Invalid JSON</span>
        ) : (
          <span className="status-bar-item">Valid JSON</span>
        )}
      </div>

      {/* ── Diff View ── */}
      {diffData && (
        <DiffView
          isOpen={true}
          filePath={diffData.filePath}
          currentContent={diffData.currentContent}
          externalContent={diffData.externalContent}
          onKeepCurrent={handleKeepCurrent}
          onAcceptExternal={handleAcceptExternal}
          onClose={handleCloseDiff}
        />
      )}

      {/* ── About Modal ── */}
      {showAbout && (
        <div className="modal-overlay" onClick={() => setShowAbout(false)}>
          <div
            className="modal about-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <h2>Simple JSON Editor</h2>
            <div className="about-version">Version {appVersion || '0.1.0'}</div>
            <div className="about-description">
              A stupid simple JSON editor. Two synchronized views make it easy to both
              navigate complex JSON and edit fields without wrestling with syntax.
            </div>
            <div className="about-links">
              <button
                className="link-button"
                onClick={() =>
                  handleOpenExternal('https://github.com/avanrossum/a-simple-json-editor')
                }
              >
                GitHub
              </button>
              <button
                className="link-button"
                onClick={() => handleOpenExternal('https://mipyip.com')}
              >
                Website
              </button>
            </div>
            <button
              className="btn btn-secondary"
              onClick={() => setShowAbout(false)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
