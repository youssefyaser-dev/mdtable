# mdtable

Paste CSV, TSV, JSON or a messy Markdown table and get a clean, aligned table back. Sort by a column, transpose, and export as Markdown, CSV, JSON or HTML. Everything runs in the browser, no build step.

![Light theme](docs/screenshots/light.png)
![Dark theme, JSON export sorted](docs/screenshots/dark-json.png)

## What it does

- Detects the input format (Markdown, CSV, TSV, JSON array).
- Handles quoted CSV fields, escaped pipes, ragged rows and unicode width.
- Right-aligns numeric columns automatically and keeps explicit `:--`, `:-:`, `--:` alignment.
- Click a header to sort (numeric or text), click again to reverse.
- Transpose, drop a column, compact or aligned Markdown output.

## Run

```
npm start      # http://localhost:8825
npm test       # 18 tests, node:test
```

The parsing and formatting code is in `src/table.js` and has no dependencies.

## Layout

```
src/table.js        parse, detect, toMd, toCsv, toJson, toHtml, sortBy, transpose, dropCol
tests/table.test.js
index.html, app.js, style.css
```

MIT licensed.
