import type {
  GameMode,
  GrammarTenseId,
  LanguageCode,
  StudentWordProgress,
  UserRole,
  VocabularyEntry,
  VocabularySet,
} from '../types/vocabverse';

const TOKEN_KEY = 'vocabverse_session_token';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch {
      // ignore
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export interface ApiUser {
  id: string;
  name: string;
  username: string;
  role: UserRole;
  avatarId: string;
  preferredLanguage: LanguageCode;
  xp: number;
  level: number;
  levelTitleUz: string;
  levelTitleEn: string;
  levelProgressPct: number;
  currentLevelXp: number;
  nextLevelXp: number;
  currentStreak: number;
  longestStreak: number;
  dailyGoalWords: number;
  dailyWordsCount: number;
  wordsLearned: number;
  wordsMastered: number;
  achievements: string[];
  createdAt: string;
}

export interface ActivityItem {
  id: string;
  userId: string;
  type: 'game' | 'grammar' | 'review' | 'achievement';
  labelUz: string;
  labelEn: string;
  xpEarned: number;
  accuracy?: number;
  createdAt: string;
}

export interface GrammarProgressItem {
  tenseId: GrammarTenseId;
  completed: boolean;
  bestAccuracy: number;
  attempts: number;
  lastPracticedAt: string;
}

export interface AssignmentItem {
  id: string;
  title: string;
  type: 'vocab_set' | 'grammar_tense' | 'daily_challenge';
  targetId: string;
  descriptionUz: string;
  createdAt: string;
}

export interface ChallengeItem {
  id: string;
  title: string;
  descriptionUz: string;
  targetType: string;
  targetValue: number;
  xpReward: number;
  period: 'daily' | 'weekly';
  createdAt: string;
}

export interface LeaderboardEntry {
  username: string;
  avatarId: string;
  xp: number;
  level: number;
  currentStreak: number;
}

export interface AppStatePayload {
  user: ApiUser;
  sets: VocabularySet[];
  words: VocabularyEntry[];
  wordProgress: Record<string, StudentWordProgress>;
  grammarProgress: Record<string, GrammarProgressItem>;
  recentActivities: ActivityItem[];
  assignments: AssignmentItem[];
  challenges: ChallengeItem[];
  leaderboardEnabled: boolean;
  leaderboard: LeaderboardEntry[];
  importSummary: {
    imagesProcessed: number;
    totalEntriesExtracted: number;
    uniqueEnglishWords: number;
    duplicateWordGroups: number;
    entriesRequiringManualVerification: number;
    verifiedReadyToImport: number;
    duplicateImageGroups: string[][];
  };
}

export interface TeacherAnalyticsPayload {
  studentCount: number;
  averageAccuracy: number;
  totalAttempts: number;
  inactiveCount: number;
  students: Array<{
    id: string;
    name: string;
    username: string;
    xp: number;
    level: number;
    currentStreak: number;
    wordsLearned: number;
    wordsMastered: number;
    accuracy: number;
    lastActiveDate: string | null;
    isInactive: boolean;
    needsAttention: boolean;
  }>;
  difficultWords: Array<{
    wordId: string;
    englishWord: string;
    uzbekTranslation: string;
    sourceImageFilename: string;
    incorrect: number;
    attempts: number;
    accuracy: number;
  }>;
  difficultSets: Array<{
    setId: string;
    title: string;
    titleUz: string;
    attempts: number;
    accuracy: number;
  }>;
  grammarAccuracy: Array<{
    tenseId: string;
    averageAccuracy: number;
    studentCount: number;
  }>;
  activityByDay: Array<{ date: string; count: number }>;
  flaggedWords: VocabularyEntry[];
  duplicateImageGroups: string[][];
  importSummary: AppStatePayload['importSummary'];
  leaderboardEnabled: boolean;
  assignments: AssignmentItem[];
  challenges: ChallengeItem[];
}

export const api = {
  getPublicSummary: () =>
    request<{ totalSets: number; totalEntries: number; uniqueWords: number }>('/api/public/summary'),

  register: (payload: { name: string; username: string; password: string; avatarId: string }) =>
    request<{ token: string; user: ApiUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { username: string; password: string }) =>
    request<{ token: string; user: ApiUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  getState: () => request<AppStatePayload>('/api/state'),

  reviewWord: (wordId: string, isCorrect: boolean, responseTimeMs: number) =>
    request<{ progress: StudentWordProgress; xpEarned: number; unlockedAchievements: string[]; user: ApiUser }>(
      '/api/progress/review',
      {
        method: 'POST',
        body: JSON.stringify({ wordId, isCorrect, responseTimeMs }),
      }
    ),

  toggleFavorite: (wordId: string) =>
    request<{ progress: StudentWordProgress }>('/api/progress/favorite', {
      method: 'POST',
      body: JSON.stringify({ wordId }),
    }),

  submitGameSession: (payload: {
    mode: GameMode;
    totalQuestions: number;
    correctCount: number;
    completedAllStages?: boolean;
  }) =>
    request<{
      xpEarned: number;
      accuracy: number;
      unlockedAchievements: string[];
      user: ApiUser;
      recentActivities: ActivityItem[];
    }>('/api/progress/game-session', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  submitGrammar: (tenseId: GrammarTenseId, accuracy: number) =>
    request<{ grammarProgress: GrammarProgressItem; xpEarned: number; unlockedAchievements: string[]; user: ApiUser }>(
      '/api/progress/grammar',
      {
        method: 'POST',
        body: JSON.stringify({ tenseId, accuracy }),
      }
    ),

  updatePreferences: (payload: { preferredLanguage?: LanguageCode; dailyGoalWords?: number; avatarId?: string }) =>
    request<{ user: ApiUser }>('/api/profile/preferences', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  teacher: {
    analytics: () => request<TeacherAnalyticsPayload>('/api/teacher/analytics'),
    createSet: (payload: { title: string; titleUz: string; difficulty: string }) =>
      request<{ set: VocabularySet }>('/api/teacher/vocab/sets', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    deleteSet: (id: string) => request<{ ok: boolean }>(`/api/teacher/vocab/sets/${id}`, { method: 'DELETE' }),
    createWord: (payload: { setId: string; englishWord: string; pronunciation: string; uzbekTranslation: string }) =>
      request<{ word: VocabularyEntry }>('/api/teacher/vocab/words', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    updateWord: (
      id: string,
      payload: { englishWord?: string; pronunciation?: string; uzbekTranslation?: string; verificationStatus?: string }
    ) =>
      request<{ word: VocabularyEntry }>(`/api/teacher/vocab/words/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    deleteWord: (id: string) => request<{ ok: boolean }>(`/api/teacher/vocab/words/${id}`, { method: 'DELETE' }),
    verifyWord: (id: string) => request<{ word: VocabularyEntry }>(`/api/teacher/vocab/verify/${id}`, { method: 'POST' }),
    createAssignment: (payload: { title: string; type: string; targetId: string; descriptionUz: string }) =>
      request<{ assignment: AssignmentItem }>('/api/teacher/assignments', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    deleteAssignment: (id: string) => request<{ ok: boolean }>(`/api/teacher/assignments/${id}`, { method: 'DELETE' }),
    createChallenge: (payload: { title: string; descriptionUz: string; targetValue: number; xpReward: number; period: string }) =>
      request<{ challenge: ChallengeItem }>('/api/teacher/challenges', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    updateSettings: (payload: { leaderboardEnabled: boolean }) =>
      request<{ settings: { leaderboardEnabled: boolean } }>('/api/teacher/settings', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    updateAccount: (payload: {
      currentPassword: string;
      newUsername?: string;
      newPassword?: string;
      newName?: string;
    }) =>
      request<{ user: ApiUser }>('/api/teacher/account', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    downloadCsvUrl: '/api/teacher/export/csv',
  },
};
