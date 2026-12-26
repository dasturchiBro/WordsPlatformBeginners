# VOCABVERSE Vocabulary Images

Upload all 26 original vocabulary list images into this `images/` directory.

Supported formats:
- `.png`
- `.jpg` / `.jpeg`
- `.webp`
- `.heic`

Each image should contain vocabulary entries with:
- English word
- Pronunciation (if present)
- Uzbek translation

Once uploaded, run the extraction and verification pipeline:

```bash
npm run vocab:extract
```

Do not rename files unless needed for ordering; filenames and natural sort order are tracked as `sourceImageFilename` and `sourceImageNumber` for full traceability.
