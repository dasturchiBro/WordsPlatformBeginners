/**
 * Core domain types for VOCABVERSE.
 * Prepared during Phase 1 before vocabulary ingestion.
 */

export type UserRole = 'student' | 'teacher';

export type LanguageCode = 'uz' | 'en';

export type LearningStatus =
  | 'new'
  | 'learning'
  | 'reviewing'
  | 'almost_mastered'
  | 'mastered';

export type DifficultyLevel = 'beginner' | 'elementary' | 'intermediate' | 'advanced';

export type OcrConfidence = 'high' | 'medium' | 'low';

export interface VocabularySourceTrace {
  sourceImageFilename: string;
  sourceImageNumber: number;
  entryIndexInImage: number;
  extractedAt: string;
  ocrConfidence: OcrConfidence;
  uncertainFields: string[];
  rawTextNote?: string;
}

export interface VocabularyEntry {
  id: string;
  setId: string;
  englishWord: string;
  /** Exact pronunciation as supplied in the source image, if available. */
  pronunciation: string | null;
  uzbekTranslation: string;
  /** Populated only after explicit verification; null/undefined means unavailable. */
  partOfSpeech?: string | null;
  synonyms?: string[];
  antonyms?: string[];
  exampleSentence?: string | null;
  exampleSentenceUz?: string | null;
  difficulty: DifficultyLevel;
  verificationStatus: 'pending' | 'needs_review' | 'verified';
  source: VocabularySourceTrace;
}

export interface VocabularySet {
  id: string;
  title: string;
  titleUz: string;
  descriptionUz?: string;
  sourceImageFilename: string;
  sourceImageNumber: number;
  wordCount: number;
  difficulty: DifficultyLevel;
  createdAt: string;
}

export interface DuplicateGroup {
  normalizedEnglishWord: string;
  occurrences: Array<{
    id: string;
    englishWord: string;
    pronunciation: string | null;
    uzbekTranslation: string;
    sourceImageFilename: string;
    sourceImageNumber: number;
  }>;
}

export interface ExtractionImportSummary {
  generatedAt: string;
  imagesProcessed: number;
  totalEntriesExtracted: number;
  uniqueEnglishWords: number;
  duplicateWordGroups: number;
  totalDuplicateOccurrences: number;
  entriesWithMissingFields: number;
  entriesRequiringManualVerification: number;
  verifiedReadyToImport: number;
  perImageStats: Array<{
    sourceImageNumber: number;
    sourceImageFilename: string;
    extractedCount: number;
    needsReviewCount: number;
    missingFieldCount: number;
    status: 'ok' | 'error';
    errorMessage?: string;
  }>;
}

export interface StudentWordProgress {
  userId: string;
  wordId: string;
  status: LearningStatus;
  correctCount: number;
  incorrectCount: number;
  attemptCount: number;
  consecutiveCorrect: number;
  averageResponseTimeMs: number;
  lastReviewedAt: string | null;
  nextReviewAt: string | null;
  easeFactor: number;
  intervalDays: number;
  isFavorite: boolean;
}

export type GameMode =
  | 'word_quiz'
  | 'word_match'
  | 'synonym_antonym'
  | 'active_recall'
  | 'sentence_completion'
  | 'word_quest'
  | 'memory_challenge'
  | 'daily_boss';

export type GrammarTenseId =
  | 'present_simple'
  | 'present_continuous'
  | 'present_perfect'
  | 'present_perfect_continuous'
  | 'past_simple'
  | 'past_continuous'
  | 'past_perfect'
  | 'past_perfect_continuous'
  | 'future_simple'
  | 'future_continuous'
  | 'future_perfect'
  | 'future_perfect_continuous';

export interface UserProfile {
  id: string;
  name: string;
  username: string;
  role: UserRole;
  avatarId?: string;
  preferredLanguage: LanguageCode;
  xp: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
  dailyGoalWords: number;
  createdAt: string;
}
