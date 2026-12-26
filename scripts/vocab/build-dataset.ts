/**
 * VOCABVERSE — Consolidate raw extraction snapshots from all 26 images
 * into verified dataset, review queues, import summary, and app module.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  DifficultyLevel,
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
const SRC_DATA_DIR = path.join(ROOT_DIR, 'src', 'data');

interface RawSnapshot {
  sourceImageNumber: number;
  sourceImageFilename: string;
  extractedAt: string;
  entries: Array<{
    englishWord: string;
    pronunciation?: string | null;
    uzbekTranslation: string;
    confidence: OcrConfidence;
    uncertainFields?: string[];
    rawTextNote?: string;
  }>;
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

function inferDifficulty(imageNumber: number): DifficultyLevel {
  if (imageNumber <= 8) return 'beginner';
  if (imageNumber <= 17) return 'elementary';
  return 'intermediate';
}

function main(): void {
  fs.mkdirSync(REVIEW_DIR, { recursive: true });
  fs.mkdirSync(VERIFIED_DIR, { recursive: true });
  fs.mkdirSync(SRC_DATA_DIR, { recursive: true });

  // Detect identical source image files
  const hashToFiles = new Map<string, string[]>();
  const imageFiles = fs
    .readdirSync(IMAGES_DIR)
    .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  for (const filename of imageFiles) {
    const buf = fs.readFileSync(path.join(IMAGES_DIR, filename));
    const md5 = crypto.createHash('md5').update(buf).digest('hex');
    const arr = hashToFiles.get(md5) ?? [];
    arr.push(filename);
    hashToFiles.set(md5, arr);
  }
  const duplicateImageGroups = Array.from(hashToFiles.values()).filter((g) => g.length > 1);

  const rawFiles = fs
    .readdirSync(RAW_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  const allEntries: VocabularyEntry[] = [];
  const sets: VocabularySet[] = [];
  const perImageStats: ExtractionImportSummary['perImageStats'] = [];

  for (const file of rawFiles) {
    const snap = JSON.parse(fs.readFileSync(path.join(RAW_DIR, file), 'utf-8')) as RawSnapshot;
    const setId = `set_${String(snap.sourceImageNumber).padStart(2, '0')}`;
    const difficulty = inferDifficulty(snap.sourceImageNumber);

    let needsReviewCount = 0;
    let missingFieldCount = 0;

    const entries: VocabularyEntry[] = snap.entries.map((item, idx) => {
      const englishWord = (item.englishWord ?? '').trim();
      const pronunciation = item.pronunciation?.trim() ? item.pronunciation.trim() : null;
      const uzbekTranslation = (item.uzbekTranslation ?? '').trim();
      const uncertainFields = Array.isArray(item.uncertainFields) ? [...item.uncertainFields] : [];

      const missingRequired = !englishWord || !uzbekTranslation;
      if (missingRequired) {
        missingFieldCount++;
      }

      const requiresReview =
        missingRequired || item.confidence !== 'high' || uncertainFields.length > 0;
      if (requiresReview) {
        needsReviewCount++;
      }

      return {
        id: createEntryId(snap.sourceImageFilename, idx, englishWord),
        setId,
        englishWord,
        pronunciation,
        uzbekTranslation,
        difficulty,
        verificationStatus: requiresReview ? 'needs_review' : 'verified',
        source: {
          sourceImageFilename: snap.sourceImageFilename,
          sourceImageNumber: snap.sourceImageNumber,
          entryIndexInImage: idx + 1,
          extractedAt: snap.extractedAt,
          ocrConfidence: item.confidence,
          uncertainFields,
          rawTextNote: item.rawTextNote,
        },
      };
    });

    allEntries.push(...entries);
    sets.push({
      id: setId,
      title: `Vocabulary Set ${snap.sourceImageNumber}`,
      titleUz: `${snap.sourceImageNumber}-to'plam`,
      sourceImageFilename: snap.sourceImageFilename,
      sourceImageNumber: snap.sourceImageNumber,
      wordCount: entries.length,
      difficulty,
      createdAt: snap.extractedAt,
    });

    perImageStats.push({
      sourceImageNumber: snap.sourceImageNumber,
      sourceImageFilename: snap.sourceImageFilename,
      extractedCount: entries.length,
      needsReviewCount,
      missingFieldCount,
      status: 'ok',
    });
  }

  // Group duplicate English words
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

  const needsReview = allEntries.filter((e) => e.verificationStatus === 'needs_review');
  const verifiedReady = allEntries.filter((e) => e.verificationStatus === 'verified');
  const missingFieldsCount = allEntries.filter((e) => !e.englishWord || !e.uzbekTranslation).length;

  const summary: ExtractionImportSummary & { duplicateImageGroups: string[][] } = {
    generatedAt: new Date().toISOString(),
    imagesProcessed: perImageStats.length,
    totalEntriesExtracted: allEntries.length,
    uniqueEnglishWords: byNormalized.size,
    duplicateWordGroups: duplicates.length,
    totalDuplicateOccurrences,
    entriesWithMissingFields: missingFieldsCount,
    entriesRequiringManualVerification: needsReview.length,
    verifiedReadyToImport: verifiedReady.length,
    duplicateImageGroups,
    perImageStats,
  };

  fs.writeFileSync(path.join(REVIEW_DIR, 'needs-review.json'), JSON.stringify(needsReview, null, 2));
  fs.writeFileSync(path.join(REVIEW_DIR, 'duplicates.json'), JSON.stringify(duplicates, null, 2));
  fs.writeFileSync(
    path.join(REVIEW_DIR, 'duplicate-images.json'),
    JSON.stringify(duplicateImageGroups, null, 2)
  );
  fs.writeFileSync(path.join(VERIFIED_DIR, 'sets.json'), JSON.stringify(sets, null, 2));
  fs.writeFileSync(path.join(VERIFIED_DIR, 'dataset.json'), JSON.stringify(allEntries, null, 2));
  fs.writeFileSync(path.join(VERIFIED_DIR, 'import-summary.json'), JSON.stringify(summary, null, 2));

  // Generate compact client-importable TS module with verified entries + sets + summary
  const compactEntries = allEntries.map((e) => ({
    id: e.id,
    setId: e.setId,
    englishWord: e.englishWord,
    pronunciation: e.pronunciation,
    uzbekTranslation: e.uzbekTranslation,
    difficulty: e.difficulty,
    verificationStatus: e.verificationStatus,
    source: e.source,
  }));

  const tsOutput = `/**
 * AUTO-GENERATED from verified extraction of the 26 source vocabulary images.
 * Run \`npx tsx scripts/vocab/build-dataset.ts\` to regenerate.
 */
import type { VocabularyEntry, VocabularySet } from '../types/vocabverse';

export const IMPORT_SUMMARY = ${JSON.stringify(summary, null, 2)} as const;

export const INITIAL_VOCABULARY_SETS: VocabularySet[] = ${JSON.stringify(sets, null, 2)};

export const INITIAL_VOCABULARY_ENTRIES: VocabularyEntry[] = ${JSON.stringify(compactEntries, null, 2)};
`;

  fs.writeFileSync(path.join(SRC_DATA_DIR, 'vocabulary.ts'), tsOutput, 'utf-8');

  console.log('Consolidated ALL 26 images:');
  console.log(`- Images processed: ${summary.imagesProcessed}`);
  console.log(`- Byte-identical image groups: ${JSON.stringify(duplicateImageGroups)}`);
  console.log(`- Total entries extracted: ${summary.totalEntriesExtracted}`);
  console.log(`- Unique English words: ${summary.uniqueEnglishWords}`);
  console.log(`- Duplicate word groups: ${summary.duplicateWordGroups}`);
  console.log(`- Missing required fields: ${summary.entriesWithMissingFields}`);
  console.log(`- Entries needing review: ${summary.entriesRequiringManualVerification}`);
  console.log(`- Verified ready to import: ${summary.verifiedReadyToImport}`);
}

main();
