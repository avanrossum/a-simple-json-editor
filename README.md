# Simple JSON Editor

> A dead simple JSON editor for macOS. Navigate complex JSON with a tree view, edit fields in a form view, and never fight syntax again.

## Features

- **Two views, one file**: Toggle between Raw view (tree + editor) and Form view (Access-style field editing)
- **Tree navigation**: Collapsible tree panel shows your JSON structure at a glance — click any node to jump to it
- **Code folding**: Collapse objects and arrays in the editor for easier navigation
- **Syntax highlighting**: Full JSON syntax highlighting with bracket matching
- **Form editing**: Edit values without seeing a single curly brace — like a database form view
- **Format & minify**: One-click pretty-print or compact output
- **Validation**: Instant JSON validation with clear error messages
- **Tabs**: Multiple files per window, or open files in new windows
- **External change detection**: See a diff when files change on disk
- **Dark & light themes**: With 7 accent color options
- **Auto-updates**: Stay current with automatic update checks

## What It Doesn't Do

- No file browser — this is "open one file, get one file"
- No cloud sync
- No AI-powered anything
- No plugins or extensions

Just a JSON editor. That works.

## Getting Started

### From Release

Download the latest `.dmg` from [Releases](https://github.com/avanrossum/a-simple-json-editor/releases), drag to Applications, done.

### From Source

```bash
git clone https://github.com/avanrossum/a-simple-json-editor.git
cd a-simple-json-editor/simple_json_editor
npm install
npm run dev
```

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Electron |
| Language | TypeScript |
| UI | React 18 |
| Editor | CodeMirror 6 |
| Build | Vite + electron-builder |
| Auto-updates | electron-updater |

## Repository Structure

```
a_simple_json_editor/
├── README.md
├── LICENSE
├── CHANGELOG.md
├── ROADMAP.md
└── simple_json_editor/      # Electron app
    ├── package.json
    ├── src/
    │   ├── main/            # Electron main process
    │   ├── renderer/        # React UI
    │   ├── shared/          # Cross-boundary types
    │   ├── settings/        # Settings window
    │   └── update-dialog/   # Auto-update dialog
    ├── build/               # Icons, entitlements
    └── scripts/             # Release automation
```

## Contributing

Issues and pull requests welcome. See [ROADMAP.md](ROADMAP.md) for what's planned.

## License

[MIT](LICENSE)
