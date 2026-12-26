/**
 * VOCABVERSE — Vocabulary Image Extraction & Verification Pipeline
 *
 * Reads original vocabulary images from `images/`, extracts visible entries
 * strictly preserving original spelling via server-side Gemini multimodal
 * analysis (`ai.interactions.create`), checks duplicates and missing fields,
 * and writes traceable JSON outputs under `data/vocabulary/`.
 *
 * Usage:
 *   npm run vocab:extract
 *   npm run vocab:extract -- --single image_01.jpg
 *   npm run vocab:extract -- --dry-run
 */

import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import type {
  DuplicateGroup,
  ExtractionImportSummary,
  OcrConfidence,
  VocabularyEntry,
  VocabularySet,
} from '../../src/types/vocabverse.ts';

const ROOT_DIR = process.cwd();
const IMAGES_DIR = path.join(ROOT_DIR, 'images');
const RAW_DIR = path.join(ROOT_DIR, 'data', 'vocabulary', 'raw');
const REVIEW_DIR = path.join(ROOT_DIR, 'data', 'vocabulary', 'review');
const VERIFIED_DIR = path.join(ROOT_DIR, 'data', 'vocabulary', 'verified');

const SUPPORTED_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.heic']);

const MIME_BY_EXT: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.heic': 'image/heic',
};

interface RawExtractedEntry {
  englishWord: string;
  pronunciation?: string | null;
  uzbekTranslation: string;
  confidence: OcrConfidence;
  uncertainFields?: string[];
  rawTextNote?: string;
}

function ensureDirectories(): void {
  for (const dir of [IMAGES_DIR, RAW_DIR, REVIEW_DIR, VERIFIED_DIR]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function parseArgs(argv: string[]): { singleFile: string | null; dryRun: boolean } {
  let singleFile: string | null = null;
  let dryRun = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--single' && argv[i + 1]) {
      singleFile = argv[i + 1];
      i++;
    }
  }

  return { singleFile, dryRun };
}

function listVocabularyImages(singleFile: string | null): string[] {
  if (!fs.existsSync(IMAGES_DIR)) {
    return [];
  }

  const allFiles = fs
    .readdirSync(IMAGES_DIR)
    .filter((file) => {
      const ext = path.extname(file).toLowerCase();
      return SUPPORTED_EXTENSIONS.has(ext) && !file.startsWith('.');
    })
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

  if (!singleFile) {
    return allFiles;
  }

  return allFiles.filter((file) => file === singleFile);
}

function createEntryId(filename: string, index: number, englishWord: string): string {
  const hash = crypto
    .createHash('sha1')
    .update(`${filename}:${index}:${englishWord.trim().toLowerCase()}`)
    .digest('hex')
    .slice(0, 10);
  return `vocab_${hash}`;
}

function normalizeWord(word: string): string {
  return word.trim().toLowerCase().replace(/\s+/g, ' ');
}

function isMissingValue(value: string | null | undefined): boolean {
  return !value || value.trim().length === 0;
}

async function extractEntriesFromImage(
  ai: GoogleGenAI,
  imagePath: string,
  mimeType: string,
  filename: string
): Promise<RawExtractedEntry[]> {
  const base64Data = fs.readFileSync(imagePath).toString('base64');

  const prompt = [
    `Extract every vocabulary entry row visible in this image (${filename}).`,
    'This image contains a table (or multiple table blocks / two side-by-side pages) with 3 columns:',
    '- Column 1: YOZILISHI -> englishWord',
    '- Column 2: O\'QILISHI -> pronunciation',
    '- Column 3: TARJIMA -> uzbekTranslation',
    '',
    'Strict rules:',
    '1. Extract ALL table blocks across the ENTIRE image — including BOTH left and right pages if the image is a wide two-page spread.',
    '2. Skip header rows (such as YOZILISHI / O\'QILISHI / TARJIMA).',
    '3. Preserve the EXACT original spelling and notation shown in the image (including "(SOQOV)", colons like "PLI:Z", apostrophes, hyphens, parentheses, and any mixed characters).',
    '4. If a single cell wraps onto two lines (e.g., a long translation), join it into one single line with a space.',
    '5. Do NOT invent missing words, pronunciations, translations, synonyms, antonyms, or example sentences.',
    '6. Do NOT skip any row even if a word looks familiar, odd, or repeated.',
    '7. Strip stray text cursors like "|" at the end of a cell (e.g., "DALA|" -> "DALA", "NATIJA|" -> "NATIJA").',
    '8. If a field is illegible or uncertain, provide your best reading, list the field name in "uncertainFields", and set "confidence" to "medium" or "low".',
    '9. Keep entries in reading order (left page top-to-bottom, then right page top-to-bottom).',
  ].join('\n');

  const maxAttempts = 3;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: base64Data,
          },
          {
            type: 'text',
            text: prompt,
          },
        ],
        system_instruction:
          'You are a meticulous bilingual OCR extractor for English-Uzbek vocabulary tables. Never omit a row and never invent content.',
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                englishWord: { type: 'string' },
                pronunciation: { type: 'string' },
                uzbekTranslation: { type: 'string' },
                confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
                uncertainFields: {
                  type: 'array',
                  items: { type: 'string' },
                },
                rawTextNote: { type: 'string' },
              },
              required: ['englishWord', 'uzbekTranslation', 'confidence'],
            },
          },
        },
        store: false,
      });

      const text = interaction.output_text?.trim();
      if (!text) {
        throw new Error(`Empty response received for ${filename}`);
      }

      const parsed = JSON.parse(text) as RawExtractedEntry[];
      if (!Array.isArray(parsed)) {
        throw new Error(`Expected array response for ${filename}`);
      }

      return parsed.filter((row) => {
        const w = (row.englishWord ?? '').trim().toUpperCase();
        const t = (row.uzbekTranslation ?? '').trim().toUpperCase();
        if (w === 'YOZILISHI' && t === 'TARJIMA') return false;
        return w.length > 0 || t.length > 0;
      });
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts) {
        const delayMs = 1500 * Math.pow(2, attempt - 1);
        console.warn(`  Retry ${attempt}/${maxAttempts} for ${filename} in ${delayMs}ms...`);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }

  throw lastError;
}

function buildReportsAndArtifacts(
  allEntries: VocabularyEntry[],
  sets: VocabularySet[],
  perImageStats: ExtractionImportSummary['perImageStats']
): void {
  const byNormalized = new Map<string, DuplicateGroup['occurrences']>();

  for (const entry of allEntries) {
    const key = normalizeWord(entry.englishWord);
    const list = byNormalized.get(key) ?? [];
    list.push({
      id: entry.id,
      englishWord: entry.englishWord,
      pronunciation: entry.pronunciation,
      uzbekTranslation: entry.uzbekTranslation,
      sourceImageFilename: entry.source.sourceImageFilename,
      sourceImageNumber: entry.source.sourceImageNumber,
    });
    byNormalized.set(key, list);
  }

  const duplicates: DuplicateGroup[] = [];
  let totalDuplicateOccurrences = 0;

  for (const [normalizedEnglishWord, occurrences] of byNormalized.entries()) {
    if (occurrences.length > 1) {
      duplicates.push({ normalizedEnglishWord, occurrences });
      totalDuplicateOccurrences += occurrences.length;
    }
  }

  const needsReview = allEntries.filter((entry) => entry.verificationStatus === 'needs_review');
  const verifiedReady = allEntries.filter((entry) => entry.verificationStatus === 'verified');
  const missingFieldsCount = allEntries.filter(
    (entry) =>
      isMissingValue(entry.englishWord) ||
      isMissingValue(entry.uzbekTranslation)
  ).length;

  const summary: ExtractionImportSummary = {
    generatedAt: new Date().toISOString(),
    imagesProcessed: perImageStats.filter((stat) => stat.status === 'ok').length,
    totalEntriesExtracted: allEntries.length,
    uniqueEnglishWords: byNormalized.size,
    duplicateWordGroups: duplicates.length,
    totalDuplicateOccurrences,
    entriesWithMissingFields: missingFieldsCount,
    entriesRequiringManualVerification: needsReview.length,
    verifiedReadyToImport: verifiedReady.length,
    perImageStats,
  };

  fs.writeFileSync(
    path.join(REVIEW_DIR, 'needs-review.json'),
    JSON.stringify(needsReview, null, 2),
    'utf-8'
  );
  fs.writeFileSync(
    path.join(REVIEW_DIR, 'duplicates.json'),
    JSON.stringify(duplicates, null, 2),
    'utf-8'
  );
  fs.writeFileSync(
    path.join(VERIFIED_DIR, 'sets.json'),
    JSON.stringify(sets, null, 2),
    'utf-8'
  );
  fs.writeFileSync(
    path.join(VERIFIED_DIR, 'dataset.json'),
    JSON.stringify(allEntries, null, 2),
    'utf-8'
  );
  fs.writeFileSync(
    path.join(VERIFIED_DIR, 'import-summary.json'),
    JSON.stringify(summary, null, 2),
    'utf-8'
  );

  console.log('\nExtraction Summary:');
  console.log(`- Images processed: ${summary.imagesProcessed}`);
  console.log(`- Total entries extracted: ${summary.totalEntriesExtracted}`);
  console.log(`- Unique English words: ${summary.uniqueEnglishWords}`);
  console.log(`- Duplicate word groups (preserved for review): ${summary.duplicateWordGroups}`);
  console.log(`- Entries with missing required fields: ${summary.entriesWithMissingFields}`);
  console.log(`- Entries requiring manual verification: ${summary.entriesRequiringManualVerification}`);
  console.log(`- Verified & ready to import: ${summary.verifiedReadyToImport}`);
}

async function main(): Promise<void> {
  ensureDirectories();
  const { singleFile, dryRun } = parseArgs(process.argv.slice(2));
  const images = listVocabularyImages(singleFile);

  if (images.length === 0) {
    console.log(
      singleFile
        ? `No matching image found for "${singleFile}" inside images/.`
        : 'No vocabulary images found in images/. Upload all 26 images first.'
    );
    return;
  }

  console.log(`Found ${images.length} image(s) in images/.`);
  if (dryRun) {
    images.forEach((filename, idx) => {
      console.log(`  [${idx + 1}] ${filename}`);
    });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the environment.');
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const results = new Array<{
    entries: VocabularyEntry[];
    set?: VocabularySet;
    stat: ExtractionImportSummary['perImageStats'][number];
  }>(images.length);

  const hashToFiles = new Map<string, string[]>();
  for (const filename of images) {
    const fileBuf = fs.readFileSync(path.join(IMAGES_DIR, filename));
    const md5 = crypto.createHash('md5').update(fileBuf).digest('hex');
    const list = hashToFiles.get(md5) ?? [];
    list.push(filename);
    hashToFiles.set(md5, list);
  }
  const duplicateFileGroups = Array.from(hashToFiles.values()).filter((g) => g.length > 1);
  if (duplicateFileGroups.length > 0) {
    console.warn(`Detected byte-identical image files: ${JSON.stringify(duplicateFileGroups)}`);
  }

  const concurrency = 4;
  let nextIndex = 0;

  async function worker(): Promise<void> {
    while (nextIndex < images.length) {
      const i = nextIndex++;
      const filename = images[i];
      const imageNumber = i + 1;
      const imagePath = path.join(IMAGES_DIR, filename);
      const ext = path.extname(filename).toLowerCase();
      const mimeType = MIME_BY_EXT[ext] ?? 'image/png';
      const setId = `set_${String(imageNumber).padStart(2, '0')}`;

      console.log(`[${imageNumber}/${images.length}] Processing ${filename}...`);

      try {
        const rawEntries = await extractEntriesFromImage(ai, imagePath, mimeType, filename);
        const extractedAt = new Date().toISOString();

        fs.writeFileSync(
          path.join(RAW_DIR, `${setId}_${path.parse(filename).name}.json`),
          JSON.stringify(
            {
              sourceImageNumber: imageNumber,
              sourceImageFilename: filename,
              extractedAt,
              entries: rawEntries,
            },
            null,
            2
          ),
          'utf-8'
        );

        let needsReviewCount = 0;
        let missingFieldCount = 0;

        const normalizedEntries: VocabularyEntry[] = rawEntries.map((item, idx) => {
          const englishWord = (item.englishWord ?? '').trim();
          const pronunciation = item.pronunciation?.trim() ? item.pronunciation.trim() : null;
          const uzbekTranslation = (item.uzbekTranslation ?? '').trim();
          const uncertainFields = Array.isArray(item.uncertainFields) ? [...item.uncertainFields] : [];

          const missingRequired = isMissingValue(englishWord) || isMissingValue(uzbekTranslation);
          if (missingRequired) {
            missingFieldCount++;
            if (isMissingValue(englishWord) && !uncertainFields.includes('englishWord')) {
              uncertainFields.push('englishWord');
            }
            if (isMissingValue(uzbekTranslation) && !uncertainFields.includes('uzbekTranslation')) {
              uncertainFields.push('uzbekTranslation');
            }
          }

          const requiresReview =
            missingRequired || item.confidence !== 'high' || uncertainFields.length > 0;
          if (requiresReview) {
            needsReviewCount++;
          }

          return {
            id: createEntryId(filename, idx, englishWord),
            setId,
            englishWord,
            pronunciation,
            uzbekTranslation,
            difficulty: 'beginner',
            verificationStatus: requiresReview ? 'needs_review' : 'verified',
            source: {
              sourceImageFilename: filename,
              sourceImageNumber: imageNumber,
              entryIndexInImage: idx + 1,
              extractedAt,
              ocrConfidence: item.confidence,
              uncertainFields,
              rawTextNote: item.rawTextNote,
            },
          };
        });

        results[i] = {
          entries: normalizedEntries,
          set: {
            id: setId,
            title: `Vocabulary Set ${imageNumber}`,
            titleUz: `${imageNumber}-to'plam`,
            sourceImageFilename: filename,
            sourceImageNumber: imageNumber,
            wordCount: normalizedEntries.length,
            difficulty: 'beginner',
            createdAt: extractedAt,
          },
          stat: {
            sourceImageNumber: imageNumber,
            sourceImageFilename: filename,
            extractedCount: normalizedEntries.length,
            needsReviewCount,
            missingFieldCount,
            status: 'ok',
          },
        };
        console.log(`  [${imageNumber}/${images.length}] ${filename}: ${normalizedEntries.length} entries (${needsReviewCount} review)`);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error(`  Failed on ${filename}: ${errorMessage}`);
        results[i] = {
          entries: [],
          stat: {
            sourceImageNumber: imageNumber,
            sourceImageFilename: filename,
            extractedCount: 0,
            needsReviewCount: 0,
            missingFieldCount: 0,
            status: 'error',
            errorMessage,
          },
        };
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, images.length) }, () => worker()));

  const allEntries: VocabularyEntry[] = [];
  const sets: VocabularySet[] = [];
  const perImageStats: ExtractionImportSummary['perImageStats'] = [];

  for (const r of results) {
    allEntries.push(...r.entries);
    if (r.set) sets.push(r.set);
    perImageStats.push(r.stat);
  }

  fs.writeFileSync(
    path.join(REVIEW_DIR, 'duplicate-images.json'),
    JSON.stringify(duplicateFileGroups, null, 2),
    'utf-8'
  );

  buildReportsAndArtifacts(allEntries, sets, perImageStats);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
