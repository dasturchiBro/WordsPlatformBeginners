# Vocabulary Data Pipeline Directories

Generated automatically when `npm run vocab:extract` runs after uploading the 26 vocabulary images into `images/`:

- `raw/` — Per-image untouched extraction snapshots with full source image traceability.
- `review/` — `needs-review.json` (low/medium confidence or missing fields) and `duplicates.json` (duplicate occurrences preserved for review).
- `verified/` — `sets.json`, `dataset.json`, and `import-summary.json` prepared for database import.
