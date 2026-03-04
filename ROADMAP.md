# Roadmap

## v0.1.0 — Functional Application

> Status: **In Progress**

### Core

- [x] Electron app scaffold (main process, renderer, preload, IPC)
- [x] TypeScript setup (tsconfig project references: base, main, renderer)
- [x] Vite build setup for renderer (multi-entry: main window + settings + update dialog)
- [x] electron-builder config with macOS signing and notarization
- [x] Application menu (File, Edit, View, Window, Help)
- [x] Settings persistence (JSON store)
- [x] Window bounds save/restore
- [ ] Multi-window support (Cmd+Shift+O opens file in new window)
- [ ] Session restore (persist open tabs, active tab across restarts)

### Editor (Raw View)

- [x] CodeMirror 6 JSON editor with `@codemirror/lang-json`
- [x] JSON syntax highlighting
- [x] Code folding (collapse/expand objects and arrays)
- [x] Line numbers (toggleable)
- [x] Bracket matching
- [x] Search and replace (Cmd+F, Cmd+H)
- [x] JSON validation with inline error display
- [x] Configurable indentation (2 or 4 spaces)

### Tree Panel (Raw View — Left Pane)

- [x] Hierarchical tree rendering from parsed JSON
- [x] Object nodes: show key name + `{}` badge + child count
- [x] Array nodes: show key name + `[]` badge + item count
- [x] Primitive nodes: show key name + value preview (truncated)
- [x] Expand/collapse nodes (▼/▶ toggle)
- [x] Click node → scroll editor to that JSON path
- [x] Highlight active/selected node
- [x] Color-coded value types (string, number, boolean, null)
- [x] Keyboard navigation (arrow keys to move, Enter to toggle expand)

### Form View (Access-Style)

- [x] Full-width form rendering from parsed JSON
- [x] String fields → text input
- [x] Number fields → number input
- [x] Boolean fields → checkbox/toggle
- [x] Null fields → displayed as "null" with type selector
- [x] Object sections → collapsible labeled groups
- [x] Array sections → collapsible indexed lists
- [x] Nested objects/arrays → indented sub-sections
- [x] Add field to object (key name + type picker)
- [x] Remove field from object
- [x] Add item to array
- [x] Remove item from array
- [x] Changes sync back to JSON document model → raw editor updates

### View Toggle

- [x] Segmented control: Raw | Form (in toolbar area)
- [x] Per-tab view mode (each tab remembers its mode)
- [x] Default view mode setting (raw or form)

### Toolbar

- [x] Format/Pretty-print button (re-indent with configured indent size)
- [x] Minify button (single-line compact output)
- [x] Validate button (check JSON validity, show errors)
- [x] Copy path button (copy JSON path of selected tree node)
- [x] Sort keys button (alphabetically sort all object keys)

### File Management

- [x] Open file from menu / native dialog (Cmd+O) — filters: `.json`, `.jsonc`
- [ ] Open file in new window (Cmd+Shift+O)
- [x] Save / Save As (Cmd+S / Cmd+Shift+S)
- [x] New tab (Cmd+T) — opens empty untitled tab
- [x] Tab bar with open files
- [x] Tab close, switch tabs (Cmd+W, Cmd+1-9)
- [x] Dirty indicator on tabs (unsaved changes dot)
- [x] Save-before-close confirmation for dirty files
- [ ] Close All Windows menu option
- [x] Recent files in menu
- [x] File watching (detect external changes)
- [x] External change diff view with resolve options
- [x] Drag-and-drop file onto window to open

### Resize

- [x] Draggable resize handle between tree panel and editor (6px visible bar)
- [x] Tree panel width constrained to 140–500px range
- [x] Resize position persists to settings

### Settings (Separate Window)

- [x] Theme: dark / light / system (segmented control)
- [x] Accent color picker (7 colors)
- [x] Font size selector (applies to editor)
- [x] Editor font family selector (system monospace fonts)
- [x] Indentation size (2 or 4 spaces)
- [x] Sort keys option
- [x] Default view mode (raw or form)
- [x] Toggle: line numbers
- [x] About section with links

### Build

- [ ] App icon (SVG source, icns generation script)
- [x] macOS entitlements plist
- [x] Release script (build + sign + GitHub release)
- [x] First successful build (unsigned)
- [ ] First successful signed build

### Auto-Updates

- [x] electron-updater integration
- [x] Check for updates on launch and periodically
- [x] Check for Updates menu item
- [x] Update available dialog with release notes
- [x] Download progress bar
- [x] Update downloaded dialog (Restart & Install)

---

## v0.2.0 — Polish & Advanced Features

> Status: **Planned**

- [ ] JSON path bar (shows path to cursor position, e.g., `root.user.name`)
- [ ] Copy value at path
- [ ] Undo/redo in form view
- [ ] Collapsible tree sections in form view (expand/collapse all)
- [ ] Keyboard shortcuts for common actions (format, minify, validate)
- [ ] JSON Schema validation (load schema file, validate against it)
- [ ] Performance: large file handling (virtualized tree, editor)
- [ ] Syntax error recovery: partial JSON parsing with error markers

---

## v0.3.0 — Import/Export & Comparison

> Status: **Planned**

- [ ] Export to formatted JSON
- [ ] Export to minified JSON
- [ ] Import from YAML → JSON
- [ ] Import from CSV → JSON
- [ ] Side-by-side file comparison (diff two JSON files)
- [ ] JSON path search (filter tree by path pattern)

---

## v0.4.0 — Advanced Editing

> Status: **Planned**

- [ ] Inline editing in tree panel (edit values directly in tree)
- [ ] Drag-and-drop reordering in tree (move keys, reorder array items)
- [ ] Multi-select in form view
- [ ] Bulk edit operations
- [ ] JSON comments support (JSONC)
- [ ] Custom themes / theme editor
