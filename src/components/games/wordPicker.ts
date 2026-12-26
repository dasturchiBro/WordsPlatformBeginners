import type { StudentWordProgress, VocabularyEntry } from '../../types/vocabverse';

export type SelectionMode = 'smart' | 'sequential';

export function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Returns vocabulary deduplicated by normalized English spelling,
 * filtered optionally by setId, preserving deterministic set order.
 */
export function getUniqueVocabulary(words: VocabularyEntry[], setId?: string): VocabularyEntry[] {
  const filtered = setId && setId !== 'all' ? words.filter((w) => w.setId === setId) : words;
  const seen = new Set<string>();
  const unique: VocabularyEntry[] = [];
  for (const w of filtered) {
    const key = w.englishWord.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(w);
  }
  return unique;
}

export interface WordCoverageStats {
  totalUnique: number;
  practiced: number;
  mastered: number;
  remaining: number;
  coveragePct: number;
  masteredPct: number;
}

export function computeWordCoverage(
  words: VocabularyEntry[],
  progressMap: Record<string, StudentWordProgress>,
  setId?: string
): WordCoverageStats {
  const unique = getUniqueVocabulary(words, setId);
  const progressByNormalized = new Map<string, StudentWordProgress[]>();

  for (const w of words) {
    const p = progressMap[w.id];
    if (!p) continue;
    const key = w.englishWord.trim().toLowerCase();
    const list = progressByNormalized.get(key) ?? [];
    list.push(p);
    progressByNormalized.set(key, list);
  }

  let practiced = 0;
  let mastered = 0;
  for (const w of unique) {
    const key = w.englishWord.trim().toLowerCase();
    const entries = progressByNormalized.get(key) ?? [];
    if (entries.some((p) => p.attemptCount > 0)) {
      practiced += 1;
    }
    if (entries.some((p) => p.status === 'mastered')) {
      mastered += 1;
    }
  }

  const totalUnique = unique.length;
  return {
    totalUnique,
    practiced,
    mastered,
    remaining: Math.max(0, totalUnique - practiced),
    coveragePct: totalUnique > 0 ? Math.round((practiced / totalUnique) * 100) : 0,
    masteredPct: totalUnique > 0 ? Math.round((mastered / totalUnique) * 100) : 0,
  };
}

export function getBatchCount(uniqueCount: number, batchSize: number): number {
  if (uniqueCount <= 0) return 1;
  return Math.max(1, Math.ceil(uniqueCount / Math.max(1, batchSize)));
}

/**
 * Picks a study batch supporting both:
 * - 'sequential': deterministic slice [batchIndex * batchSize ..] so every word can be covered in order
 * - 'smart': unpracticed words first, then overdue / missed words, then remaining
 */
export function pickBatchWords(
  words: VocabularyEntry[],
  progressMap: Record<string, StudentWordProgress>,
  options: {
    setId?: string;
    batchSize: number;
    batchIndex?: number;
    mode?: SelectionMode;
  }
): VocabularyEntry[] {
  const { setId, batchSize, batchIndex = 0, mode = 'smart' } = options;
  const uniquePool = getUniqueVocabulary(words, setId);
  if (uniquePool.length === 0) return [];

  if (mode === 'sequential') {
    const totalBatches = getBatchCount(uniquePool.length, batchSize);
    const safeIdx = ((batchIndex % totalBatches) + totalBatches) % totalBatches;
    const start = safeIdx * batchSize;
    const slice = uniquePool.slice(start, start + batchSize);
    return shuffle(slice);
  }

  const now = Date.now();
  const scored = uniquePool.map((word) => {
    const p = progressMap[word.id];
    let priority = Math.random() * 0.8;
    if (!p || p.attemptCount === 0) {
      // Unpracticed words get highest boost so games sweep through ALL words systematically
      priority += 6;
    } else {
      if (p.incorrectCount > 0 && p.status !== 'mastered') priority += 4.5;
      if (p.nextReviewAt && new Date(p.nextReviewAt).getTime() <= now) priority += 3;
      if (p.status === 'learning') priority += 2;
      if (p.status === 'mastered') priority -= 3;
    }
    return { word, priority };
  });

  scored.sort((a, b) => b.priority - a.priority);
  return shuffle(scored.slice(0, Math.min(batchSize, scored.length)).map((s) => s.word));
}

export function pickStudyWords(
  words: VocabularyEntry[],
  progressMap: Record<string, StudentWordProgress>,
  count: number,
  setId?: string
): VocabularyEntry[] {
  return pickBatchWords(words, progressMap, { setId, batchSize: count, mode: 'smart' });
}
