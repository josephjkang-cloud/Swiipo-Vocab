# SAT Spacing

Local-first, gamified SAT vocabulary practice: timed intro flash → deselect known words → short retrieval session (swipe / cloze / fading stages) with spaced repetition.

## Run

```bash
npm install
npm run extract:pdfs   # rebuilds public/data from source/*.pdf
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

## Add more words later

- Drop PDFs in `source/` and run `npm run extract:pdfs`, or
- Prefer Excel/CSV:

```bash
npm run import:excel -- path/to/words.xlsx
```

Expected columns: `word`, `definition`, `example` (optional), `source` (optional), `pos` (optional).

## Data layout

- `public/data/words.json` — canonical bank
- `public/data/lists.json` + `lists/lesson-*.json` — ~20-word lessons
- `public/data/items/advanced.json` — hand-authored nuance + mini SAT items

Progress, cooldowns, and settings live in the browser (`localStorage`). No account required.
