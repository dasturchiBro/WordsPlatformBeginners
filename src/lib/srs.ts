/**
 * Transparent spaced-repetition scheduler inspired by SM-2.
 * Never marks a word permanently mastered after a single recall.
 */

import type { LearningStatus, StudentWordProgress } from '../types/vocabverse';

export interface SrsConfig {
  minEaseFactor: number;
  initialEaseFactor: number;
  masteryConsecutiveRequired: number;
  masteryMinIntervalDays: number;
}

export const DEFAULT_SRS_CONFIG: SrsConfig = {
  minEaseFactor: 1.3,
  initialEaseFactor: 2.5,
  masteryConsecutiveRequired: 4,
  masteryMinIntervalDays: 7,
};

export function createInitialProgress(userId: string, wordId: string): StudentWordProgress {
  return {
    userId,
    wordId,
    status: 'new',
    correctCount: 0,
    incorrectCount: 0,
    attemptCount: 0,
    consecutiveCorrect: 0,
    averageResponseTimeMs: 0,
    lastReviewedAt: null,
    nextReviewAt: null,
    easeFactor: DEFAULT_SRS_CONFIG.initialEaseFactor,
    intervalDays: 0,
    isFavorite: false,
  };
}

export function computeNextProgress(
  existing: StudentWordProgress,
  isCorrect: boolean,
  responseTimeMs: number,
  now: Date = new Date(),
  config: SrsConfig = DEFAULT_SRS_CONFIG
): StudentWordProgress {
  const attemptCount = existing.attemptCount + 1;
  const clampedResponse = Math.max(200, Math.min(60000, responseTimeMs || 3000));
  const averageResponseTimeMs =
    existing.attemptCount === 0
      ? clampedResponse
      : Math.round((existing.averageResponseTimeMs * existing.attemptCount + clampedResponse) / attemptCount);

  let correctCount = existing.correctCount;
  let incorrectCount = existing.incorrectCount;
  let consecutiveCorrect = existing.consecutiveCorrect;
  let easeFactor = existing.easeFactor;
  let intervalDays = existing.intervalDays;

  if (isCorrect) {
    correctCount += 1;
    consecutiveCorrect += 1;
    const speedBonus = clampedResponse < 4500 ? 0.08 : clampedResponse < 9000 ? 0.02 : -0.05;
    easeFactor = Math.max(config.minEaseFactor, Math.min(3.0, Number((easeFactor + speedBonus).toFixed(2))));

    if (consecutiveCorrect === 1) {
      intervalDays = 0.5; // 12 hours
    } else if (consecutiveCorrect === 2) {
      intervalDays = 2;
    } else if (consecutiveCorrect === 3) {
      intervalDays = 4;
    } else {
      intervalDays = Math.min(90, Math.round(Math.max(4, intervalDays) * easeFactor));
    }
  } else {
    incorrectCount += 1;
    consecutiveCorrect = 0;
    easeFactor = Math.max(config.minEaseFactor, Number((easeFactor - 0.2).toFixed(2)));
    intervalDays = 0.08; // ~2 hours so difficult words come back soon
  }

  let status: LearningStatus = 'learning';
  if (
    consecutiveCorrect >= config.masteryConsecutiveRequired &&
    intervalDays >= config.masteryMinIntervalDays
  ) {
    status = 'mastered';
  } else if (consecutiveCorrect >= 3) {
    status = 'almost_mastered';
  } else if (consecutiveCorrect === 2) {
    status = 'reviewing';
  } else {
    status = 'learning';
  }

  const nextReviewAt = new Date(now.getTime() + intervalDays * 24 * 60 * 60 * 1000).toISOString();

  return {
    ...existing,
    status,
    correctCount,
    incorrectCount,
    attemptCount,
    consecutiveCorrect,
    averageResponseTimeMs,
    lastReviewedAt: now.toISOString(),
    nextReviewAt,
    easeFactor,
    intervalDays,
  };
}

export function getLevelFromXp(xp: number): {
  level: number;
  titleUz: string;
  titleEn: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
} {
  const thresholds = [0, 150, 400, 750, 1200, 1800, 2600, 3600, 5000, 6800, 9000, 12000];
  const titles = [
    { uz: 'Boshlovchi', en: 'Newcomer' },
    { uz: 'Kashfiyotchi', en: 'Explorer' },
    { uz: "So'z izlovchi", en: 'Word Seeker' },
    { uz: 'Yo‘lovchi', en: 'Pathfinder' },
    { uz: 'Bilimdon', en: 'Scholar' },
    { uz: 'Til ustasi', en: 'Linguist' },
    { uz: 'Grammatika ritsari', en: 'Grammar Knight' },
    { uz: 'Xotira posboni', en: 'Memory Keeper' },
    { uz: 'Ustoz yordamchisi', en: 'Mentor' },
    { uz: 'So‘z qahramoni', en: 'Lexicon Hero' },
    { uz: 'Fazo sayohatchisi', en: 'Verse Voyager' },
    { uz: 'Grandmaster', en: 'Grandmaster' },
  ];

  let level = 1;
  for (let i = 0; i < thresholds.length; i++) {
    if (xp >= thresholds[i]) {
      level = i + 1;
    }
  }

  const currentMin = thresholds[level - 1] ?? 0;
  const nextMax = thresholds[level] ?? currentMin + 3000;
  const span = Math.max(1, nextMax - currentMin);
  const progressPct = Math.min(100, Math.round(((xp - currentMin) / span) * 100));
  const title = titles[Math.min(titles.length - 1, level - 1)];

  return {
    level,
    titleUz: title.uz,
    titleEn: title.en,
    currentLevelXp: xp - currentMin,
    nextLevelXp: nextMax - currentMin,
    progressPct,
  };
}

export function getSpellingHint(expected: string, attempt: string): string {
  const cleanExp = expected.trim().toLowerCase();
  const cleanAtt = attempt.trim().toLowerCase();
  if (!cleanAtt) return `Birinchi harf: "${expected.trim().charAt(0).toUpperCase()}".`;
  if (cleanAtt.length < cleanExp.length - 1) {
    return `So'z ${cleanExp.length} ta belgidan iborat. Birinchi harflari: "${expected.trim().slice(0, Math.min(2, expected.length))}".`;
  }
  let diffs = 0;
  const maxLen = Math.max(cleanExp.length, cleanAtt.length);
  for (let i = 0; i < maxLen; i++) {
    if (cleanExp[i] !== cleanAtt[i]) diffs++;
  }
  if (diffs <= 2) {
    return `Juda yaqin! Imlosini diqqat bilan tekshiring — "${expected}" deb yoziladi.`;
  }
  return `To'g'ri javob: "${expected}". Uning yozilishini eslab qoling.`;
}
