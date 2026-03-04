# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

### Added
- Initial application scaffold (Electron + React + TypeScript + Vite)
- Main process: app entry, window management, IPC handlers, settings store, file watcher, application menu
- Preload script with full contextBridge API (electronAPI + settingsAPI)
- CodeMirror 6 JSON editor with syntax highlighting, folding, bracket matching, search
- Tree panel with hierarchical navigation, expand/collapse, keyboard nav, type-colored values
- Form view (Access-style) with recursive field rendering, add/remove fields, type-appropriate inputs
- Tab system with multi-file support, dirty indicators, close confirmation
- Toolbar with format, minify, validate, sort keys, copy path actions
- View toggle (Raw / Form) per-tab
- Draggable resize handle between tree panel and editor
- Search and replace bar
- External file change detection with diff view and resolve options
- Settings window (theme, accent color, font, indentation, line numbers, default view, sort keys)
- Auto-update dialog with download progress
- Dark/light theme support with 7 accent colors
- macOS file associations (.json, .jsonc, .geojson)
- Drag-and-drop file opening
- Window bounds save/restore
- Status bar with file path and JSON validity
