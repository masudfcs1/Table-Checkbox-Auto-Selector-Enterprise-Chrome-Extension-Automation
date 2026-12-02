# Smart Table Checkbox Auto Selector (Enterprise Chrome Extension – MV3)

A lightweight, privacy-first Chrome Extension (Manifest V3) that detects webpage tables, searches for user-provided item IDs/names/SKUs, previews matches, and automatically selects or manages their corresponding row checkboxes.

## Security & Privacy Guarantees
- **100% Local Processing**: All search parsing, table scanning, and checkbox selection happen locally inside your browser.
- **Zero External Calls**: No backend, no APIs, no tracking, no analytics, and no browsing history collection.
- **Minimum Permissions**: Requests only `activeTab`, `storage`, and `scripting`.
- **Safe by Design**: Never submits forms, never triggers bulk-delete actions, and ignores header "Select All" checkboxes when selecting individual rows.

---
<img width="482" height="612" alt="image" src="https://github.com/user-attachments/assets/ffe71696-cb7e-4786-acf0-c893f778f36e" />
<img width="474" height="614" alt="image" src="https://github.com/user-attachments/assets/362cf6cc-969d-44ac-b399-f14a92a82f58" />

## Project Architecture

```text
src/
  background/
    service-worker.ts        # On-demand scripting injection & MV3 keyboard commands
  content/
    content-script.ts        # Message router & controller
    table-detector.ts        # HTML, ARIA grid, Div-table, and same-origin iframe detector
    matching-engine.ts       # High-speed exact/partial/column matching (5,000+ rows)
    checkbox-manager.ts      # Native + React/Vue/Angular event-safe checkbox toggling & highlights
    observer.ts              # Debounced MutationObserver for dynamic/paginated tables
  popup/
    components/              # Modular enterprise dashboard UI
    hooks/
    pages/
  options/                   # Extension settings & site-specific preferences page
  shared/
    types/
    utils/                   # Input parser, TXT/CSV exporter, chrome.storage helpers
  manifest.json              # Manifest V3 configuration
```

---

## Build & Packaging Instructions

### Prerequisites
- Node.js 18+ (tested on Node v20.12.2)
- npm 9+

### Install & Build
```bash
npm install
npm run build
```
The production-ready unpacked extension is generated in `dist/`.

### Run Tests
```bash
npm test
```

### Package as ZIP for Distribution / Chrome Web Store
```bash
npm run package
```
This builds the extension and outputs `release/smart-table-checkbox-selector-v1.0.0.zip`.

---

## Installation in Google Chrome (Developer Mode)
1. Run `npm run build` (or unzip the release package).
2. Open Chrome and navigate to `chrome://extensions`.
3. Enable **Developer mode** (toggle in the top-right corner).
4. Click **Load unpacked** and select the `dist/` folder.
5. Pin **Smart Table Checkbox Auto Selector** to your toolbar.

---

## Primary Workflow
1. Open any webpage containing a data table.
2. Click the extension icon.
3. Paste your item IDs, names, or SKUs (one per line or comma-separated).
4. Choose your **Matching Mode** (`Exact`, `Contains`, `Starts With`, `Ends With`), **Case Sensitivity**, and **Target Column**.
5. Click **Preview Matches** to inspect matched rows and unmatched items without modifying checkboxes.
6. Click **Select Matching** (or **Select All Matching**, **Unselect Matching**, **Invert Matching**, **Clear Ext Selection**).
7. Export any unmatched items to **TXT** or **CSV** if needed.

### Keyboard Shortcuts
- **Inside Popup**: `Ctrl+Enter` (Preview Matches), `Ctrl+Shift+Enter` (Select Matching)
- **Global MV3 Commands** (configurable at `chrome://extensions/shortcuts`):
  - `Alt+Shift+P`: Preview matching rows
  - `Alt+Shift+S`: Select matching row checkboxes
  - `Alt+Shift+C`: Clear extension-applied selections

# Smart-Table-Checkbox-Auto-Selector-Enterprise-Chrome-Extension
