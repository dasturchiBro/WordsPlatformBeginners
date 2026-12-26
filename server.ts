import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createServer as createViteServer } from 'vite';
import {
  INITIAL_VOCABULARY_ENTRIES,
  INITIAL_VOCABULARY_SETS,
  IMPORT_SUMMARY,
} from './src/data/vocabulary.ts';
import { createInitialProgress, computeNextProgress, getLevelFromXp } from './src/lib/srs.ts';
import { ACHIEVEMENTS } from './src/data/achievements.ts';
import type {
  GameMode,
  GrammarTenseId,
  LanguageCode,
  StudentWordProgress,
  UserRole,
  VocabularyEntry,
  VocabularySet,
} from './src/types/vocabverse.ts';

interface StoredUser {
  id: string;
  name: string;
  username: string;
  role: UserRole;
  avatarId: string;
  preferredLanguage: LanguageCode;
  passwordHash: string; // salt:hash (scrypt)
  xp: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null; // YYYY-MM-DD
  dailyGoalWords: number;
  dailyWordsCount: number;
  dailyWordsDate: string | null;
  achievements: string[];
  createdAt: string;
}

interface SessionRecord {
  token: string;
  userId: string;
  createdAt: string;
}

interface ActivityRecord {
  id: string;
  userId: string;
  type: 'game' | 'grammar' | 'review' | 'achievement';
  labelUz: string;
  labelEn: string;
  xpEarned: number;
  accuracy?: number;
  createdAt: string;
}

interface GrammarProgressRecord {
  tenseId: GrammarTenseId;
  completed: boolean;
  bestAccuracy: number;
  attempts: number;
  lastPracticedAt: string;
}

interface AssignmentRecord {
  id: string;
  title: string;
  type: 'vocab_set' | 'grammar_tense' | 'daily_challenge';
  targetId: string;
  descriptionUz: string;
  createdAt: string;
}

interface ChallengeRecord {
  id: string;
  title: string;
  descriptionUz: string;
  targetType: 'words' | 'accuracy' | 'game';
  targetValue: number;
  xpReward: number;
  period: 'daily' | 'weekly';
  createdAt: string;
}

interface DatabaseSchema {
  users: StoredUser[];
  sessions: SessionRecord[];
  sets: VocabularySet[];
  words: VocabularyEntry[];
  progress: Record<string, Record<string, StudentWordProgress>>; // userId -> wordId -> progress
  grammarProgress: Record<string, Record<string, GrammarProgressRecord>>; // userId -> tenseId -> rec
  activities: ActivityRecord[];
  assignments: AssignmentRecord[];
  challenges: ChallengeRecord[];
  settings: {
    leaderboardEnabled: boolean;
  };
}

const DB_DIR = path.join(process.cwd(), 'data', 'db');
const DB_PATH = path.join(DB_DIR, 'store.json');
const SESSION_COOKIE = 'vv_session';

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(':');
  if (!salt || !expectedHex) return false;
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function todayKey(d: Date = new Date()): string {
  return d.toISOString().slice(0, 10);
}

function yesterdayKey(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return todayKey(d);
}

function createInitialDb(): DatabaseSchema {
  const teacherPassword = process.env.TEACHER_INITIAL_PASSWORD || 'amina2026';
  const teacher: StoredUser = {
    id: 'user_teacher_amina',
    name: 'Amina',
    username: 'amina',
    role: 'teacher',
    avatarId: 'owl',
    preferredLanguage: 'uz',
    passwordHash: hashPassword(teacherPassword),
    xp: 0,
    currentStreak: 0,
    longestStreak: 0,
    lastActiveDate: null,
    dailyGoalWords: 20,
    dailyWordsCount: 0,
    dailyWordsDate: null,
    achievements: [],
    createdAt: new Date().toISOString(),
  };

  return {
    users: [teacher],
    sessions: [],
    sets: structuredClone(INITIAL_VOCABULARY_SETS),
    words: structuredClone(INITIAL_VOCABULARY_ENTRIES),
    progress: {},
    grammarProgress: {},
    activities: [],
    assignments: [],
    challenges: [
      {
        id: 'chal_daily_default',
        title: 'Kunlik 15 so‘z maqsadi',
        descriptionUz: 'Bugun kamida 15 ta lug‘at so‘zini takrorlang va seriyangizni saqlang.',
        targetType: 'words',
        targetValue: 15,
        xpReward: 40,
        period: 'daily',
        createdAt: new Date().toISOString(),
      },
    ],
    settings: {
      leaderboardEnabled: true,
    },
  };
}

let db: DatabaseSchema = loadDb();

function loadDb(): DatabaseSchema {
  fs.mkdirSync(DB_DIR, { recursive: true });
  if (!fs.existsSync(DB_PATH)) {
    const fresh = createInitialDb();
    saveDbSync(fresh);
    return fresh;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8')) as DatabaseSchema;
    if (!parsed.users || !parsed.sets || !parsed.words) {
      throw new Error('Invalid DB shape');
    }
    return parsed;
  } catch {
    const fresh = createInitialDb();
    saveDbSync(fresh);
    return fresh;
  }
}

function saveDbSync(data: DatabaseSchema = db): void {
  fs.mkdirSync(DB_DIR, { recursive: true });
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_PATH);
}

function sanitizeUser(user: StoredUser) {
  const levelInfo = getLevelFromXp(user.xp);
  const userProg = db.progress[user.id] ?? {};
  const progValues = Object.values(userProg);
  const wordsLearned = progValues.filter((p) => p.attemptCount > 0).length;
  const wordsMastered = progValues.filter((p) => p.status === 'mastered').length;
  const today = todayKey();
  const dailyWordsCount = user.dailyWordsDate === today ? user.dailyWordsCount : 0;

  return {
    id: user.id,
    name: user.name,
    username: user.username,
    role: user.role,
    avatarId: user.avatarId,
    preferredLanguage: user.preferredLanguage,
    xp: user.xp,
    level: levelInfo.level,
    levelTitleUz: levelInfo.titleUz,
    levelTitleEn: levelInfo.titleEn,
    levelProgressPct: levelInfo.progressPct,
    currentLevelXp: levelInfo.currentLevelXp,
    nextLevelXp: levelInfo.nextLevelXp,
    currentStreak: user.currentStreak,
    longestStreak: user.longestStreak,
    dailyGoalWords: user.dailyGoalWords,
    dailyWordsCount,
    wordsLearned,
    wordsMastered,
    achievements: user.achievements,
    createdAt: user.createdAt,
  };
}

function updateUserStreakAndDaily(user: StoredUser, wordsIncrement: number): void {
  const today = todayKey();
  const yesterday = yesterdayKey();

  if (user.lastActiveDate !== today) {
    if (user.lastActiveDate === yesterday) {
      user.currentStreak += 1;
    } else {
      user.currentStreak = 1;
    }
    user.lastActiveDate = today;
    if (user.currentStreak > user.longestStreak) {
      user.longestStreak = user.currentStreak;
    }
  }

  if (user.dailyWordsDate !== today) {
    user.dailyWordsDate = today;
    user.dailyWordsCount = 0;
  }
  user.dailyWordsCount += wordsIncrement;
}

function unlockAchievement(user: StoredUser, achId: string): string | null {
  if (user.achievements.includes(achId)) return null;
  const def = ACHIEVEMENTS.find((a) => a.id === achId);
  if (!def) return null;
  user.achievements.push(achId);
  user.xp += def.xpBonus;
  db.activities.unshift({
    id: `act_${crypto.randomBytes(6).toString('hex')}`,
    userId: user.id,
    type: 'achievement',
    labelUz: `Yutuq ochildi: ${def.titleUz}`,
    labelEn: `Achievement unlocked: ${def.titleEn}`,
    xpEarned: def.xpBonus,
    createdAt: new Date().toISOString(),
  });
  return achId;
}

function checkAutomaticAchievements(user: StoredUser): string[] {
  const unlocked: string[] = [];
  const uniqueReviewed = Object.values(db.progress[user.id] ?? {}).filter((p) => p.attemptCount > 0).length;
  if (uniqueReviewed >= 10) {
    const u = unlockAchievement(user, 'first_10');
    if (u) unlocked.push(u);
  }
  if (uniqueReviewed >= 50) {
    const u = unlockAchievement(user, 'explorer_50');
    if (u) unlocked.push(u);
  }
  if (user.currentStreak >= 7) {
    const u = unlockAchievement(user, 'streak_7');
    if (u) unlocked.push(u);
  }
  const completedGrammar = Object.values(db.grammarProgress[user.id] ?? {}).filter((g) => g.completed).length;
  if (completedGrammar >= 4) {
    const u = unlockAchievement(user, 'grammar_master');
    if (u) unlocked.push(u);
  }
  return unlocked;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx === -1) return;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    out[key] = val;
  });
  return out;
}

function extractToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    const t = auth.slice(7).trim();
    if (t) return t;
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[SESSION_COOKIE] || null;
}

function getAuthenticatedUser(req: Request): StoredUser | null {
  const token = extractToken(req);
  if (!token) return null;
  const session = db.sessions.find((s) => s.token === token);
  if (!session) return null;
  return db.users.find((u) => u.id === session.userId) ?? null;
}

function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  (req as Request & { user: StoredUser }).user = user;
  next();
}

function requireTeacher(req: Request, res: Response, next: NextFunction): void {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  if (user.role !== 'teacher') {
    res.status(403).json({ error: 'Forbidden: teacher access required' });
    return;
  }
  (req as Request & { user: StoredUser }).user = user;
  next();
}

function csvCell(value: unknown): string {
  const s = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

function buildLeaderboard() {
  if (!db.settings.leaderboardEnabled) return [];
  return db.users
    .filter((u) => u.role === 'student')
    .map((u) => ({
      username: u.username,
      avatarId: u.avatarId,
      xp: u.xp,
      level: getLevelFromXp(u.xp).level,
      currentStreak: u.currentStreak,
    }))
    .sort((a, b) => b.xp - a.xp)
    .slice(0, 20);
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Auth routes
  app.post('/api/auth/register', (req, res) => {
    const name = String(req.body?.name ?? '').trim();
    const rawUsername = String(req.body?.username ?? '').trim().toLowerCase();
    const username = rawUsername.replace(/\s+/g, '');
    const password = String(req.body?.password ?? '');
    const avatarId = String(req.body?.avatarId ?? 'fox').trim().slice(0, 24) || 'fox';

    if (name.length < 1 || name.length > 60) {
      res.status(400).json({ error: 'Ismingizni kiriting.' });
      return;
    }
    if (username.length < 2 || username.length > 30) {
      res.status(400).json({
        error: 'Foydalanuvchi nomini kiriting (kamida 2 ta belgi).',
      });
      return;
    }
    if (!password) {
      res.status(400).json({ error: 'Parol kiriting.' });
      return;
    }
    if (db.users.some((u) => u.username === username)) {
      res.status(409).json({ error: 'Bu foydalanuvchi nomi band.' });
      return;
    }

    const user: StoredUser = {
      id: `user_${crypto.randomBytes(8).toString('hex')}`,
      name,
      username,
      role: 'student',
      avatarId,
      preferredLanguage: 'uz',
      passwordHash: hashPassword(password),
      xp: 0,
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDate: null,
      dailyGoalWords: 20,
      dailyWordsCount: 0,
      dailyWordsDate: null,
      achievements: [],
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);

    const token = crypto.randomBytes(32).toString('hex');
    db.sessions.push({ token, userId: user.id, createdAt: new Date().toISOString() });
    saveDbSync();

    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`
    );
    res.status(201).json({ token, user: sanitizeUser(user) });
  });

  app.post('/api/auth/login', (req, res) => {
    const username = String(req.body?.username ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const user = db.users.find((u) => u.username === username);

    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Foydalanuvchi nomi yoki parol noto‘g‘ri.' });
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    db.sessions.push({ token, userId: user.id, createdAt: new Date().toISOString() });
    saveDbSync();

    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`
    );
    res.json({ token, user: sanitizeUser(user) });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractToken(req);
    if (token) {
      db.sessions = db.sessions.filter((s) => s.token !== token);
      saveDbSync();
    }
    res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    res.json({ user: sanitizeUser(user) });
  });

  // Main hydrated state
  app.get('/api/state', requireAuth, (req, res) => {
    const user = (req as Request & { user: StoredUser }).user;
    const recentActivities = db.activities
      .filter((a) => a.userId === user.id)
      .slice(0, 15);

    res.json({
      user: sanitizeUser(user),
      sets: db.sets,
      words: db.words,
      wordProgress: db.progress[user.id] ?? {},
      grammarProgress: db.grammarProgress[user.id] ?? {},
      recentActivities,
      assignments: db.assignments,
      challenges: db.challenges,
      leaderboardEnabled: db.settings.leaderboardEnabled,
      leaderboard: buildLeaderboard(),
      importSummary: IMPORT_SUMMARY,
    });
  });

  // Public vocabulary summary endpoint (used on welcome screen safely, no private info)
  app.get('/api/public/summary', (_req, res) => {
    res.json({
      totalSets: db.sets.length,
      totalEntries: db.words.length,
      uniqueWords: IMPORT_SUMMARY.uniqueEnglishWords,
    });
  });

  // Word review / spaced repetition
  app.post('/api/progress/review', requireAuth, (req, res) => {
    const user = (req as Request & { user: StoredUser }).user;
    const wordId = String(req.body?.wordId ?? '');
    const isCorrect = Boolean(req.body?.isCorrect);
    const responseTimeMs = Number(req.body?.responseTimeMs ?? 3000);

    if (!db.words.some((w) => w.id === wordId)) {
      res.status(404).json({ error: 'Word not found' });
      return;
    }

    if (!db.progress[user.id]) db.progress[user.id] = {};
    const existing = db.progress[user.id][wordId] ?? createInitialProgress(user.id, wordId);
    const updated = computeNextProgress(existing, isCorrect, responseTimeMs);
    db.progress[user.id][wordId] = updated;

    const xpEarned = isCorrect ? 8 : 2;
    user.xp += xpEarned;
    updateUserStreakAndDaily(user, 1);
    const unlocked = checkAutomaticAchievements(user);
    saveDbSync();

    res.json({
      progress: updated,
      xpEarned,
      unlockedAchievements: unlocked,
      user: sanitizeUser(user),
    });
  });

  app.post('/api/progress/favorite', requireAuth, (req, res) => {
    const user = (req as Request & { user: StoredUser }).user;
    const wordId = String(req.body?.wordId ?? '');
    if (!db.words.some((w) => w.id === wordId)) {
      res.status(404).json({ error: 'Word not found' });
      return;
    }
    if (!db.progress[user.id]) db.progress[user.id] = {};
    const existing = db.progress[user.id][wordId] ?? createInitialProgress(user.id, wordId);
    existing.isFavorite = !existing.isFavorite;
    db.progress[user.id][wordId] = existing;
    saveDbSync();
    res.json({ progress: existing });
  });

  app.post('/api/progress/game-session', requireAuth, (req, res) => {
    const user = (req as Request & { user: StoredUser }).user;
    const mode = String(req.body?.mode ?? 'word_match') as GameMode;
    const totalQuestions = Math.max(1, Number(req.body?.totalQuestions ?? 1));
    const correctCount = Math.max(0, Math.min(totalQuestions, Number(req.body?.correctCount ?? 0)));
    const accuracy = Math.round((correctCount / totalQuestions) * 100);
    const completedAllStages = Boolean(req.body?.completedAllStages);

    const modeLabels: Record<GameMode, { uz: string; en: string; baseXp: number }> = {
      word_quiz: { uz: 'So‘z testi (Quiz)', en: 'Word Quiz session', baseXp: 30 },
      word_match: { uz: 'Word Match o‘yini', en: 'Word Match session', baseXp: 25 },
      synonym_antonym: { uz: 'Sinonim / Antonim', en: 'Synonym or Antonym', baseXp: 30 },
      active_recall: { uz: 'Active Recall mashqi', en: 'Active Recall drill', baseXp: 35 },
      sentence_completion: { uz: 'Gapni to‘ldirish', en: 'Sentence Completion', baseXp: 30 },
      word_quest: { uz: 'Word Quest sarguzashti', en: 'Word Quest adventure', baseXp: 50 },
      memory_challenge: { uz: 'Xotira sinovi', en: 'Memory Challenge', baseXp: 30 },
      daily_boss: { uz: 'Kunlik Boss sinovi', en: 'Daily Boss Challenge', baseXp: 65 },
    };

    const meta = modeLabels[mode] ?? modeLabels.word_match;
    const xpEarned = Math.round(meta.baseXp * (0.3 + 0.7 * (accuracy / 100)));
    user.xp += xpEarned;
    updateUserStreakAndDaily(user, Math.min(totalQuestions, 10));

    db.activities.unshift({
      id: `act_${crypto.randomBytes(6).toString('hex')}`,
      userId: user.id,
      type: 'game',
      labelUz: `${meta.uz} (${accuracy}%)`,
      labelEn: `${meta.en} (${accuracy}%)`,
      xpEarned,
      accuracy,
      createdAt: new Date().toISOString(),
    });

    const unlocked = checkAutomaticAchievements(user);
    if (mode === 'word_match' && accuracy === 100 && totalQuestions >= 5) {
      const u = unlockAchievement(user, 'perfect_match');
      if (u) unlocked.push(u);
    }
    if (mode === 'active_recall' && accuracy >= 80 && totalQuestions >= 5) {
      const u = unlockAchievement(user, 'spelling_champ');
      if (u) unlocked.push(u);
    }
    if (mode === 'word_quest' && completedAllStages) {
      const u = unlockAchievement(user, 'quest_champ');
      if (u) unlocked.push(u);
    }

    saveDbSync();
    res.json({
      xpEarned,
      accuracy,
      unlockedAchievements: unlocked,
      user: sanitizeUser(user),
      recentActivities: db.activities.filter((a) => a.userId === user.id).slice(0, 15),
    });
  });

  app.post('/api/progress/grammar', requireAuth, (req, res) => {
    const user = (req as Request & { user: StoredUser }).user;
    const tenseId = String(req.body?.tenseId ?? '') as GrammarTenseId;
    const accuracy = Math.max(0, Math.min(100, Number(req.body?.accuracy ?? 0)));

    if (!db.grammarProgress[user.id]) db.grammarProgress[user.id] = {};
    const prev = db.grammarProgress[user.id][tenseId];
    const completed = accuracy >= 60 || Boolean(prev?.completed);
    const updated: GrammarProgressRecord = {
      tenseId,
      completed,
      bestAccuracy: Math.max(prev?.bestAccuracy ?? 0, accuracy),
      attempts: (prev?.attempts ?? 0) + 1,
      lastPracticedAt: new Date().toISOString(),
    };
    db.grammarProgress[user.id][tenseId] = updated;

    const xpEarned = Math.round(25 * (0.4 + 0.6 * (accuracy / 100)));
    user.xp += xpEarned;
    updateUserStreakAndDaily(user, 2);

    db.activities.unshift({
      id: `act_${crypto.randomBytes(6).toString('hex')}`,
      userId: user.id,
      type: 'grammar',
      labelUz: `Grammatika mashqi: ${tenseId.replace(/_/g, ' ')} (${accuracy}%)`,
      labelEn: `Grammar practice: ${tenseId.replace(/_/g, ' ')} (${accuracy}%)`,
      xpEarned,
      accuracy,
      createdAt: new Date().toISOString(),
    });

    const unlocked = checkAutomaticAchievements(user);
    saveDbSync();

    res.json({
      grammarProgress: updated,
      xpEarned,
      unlockedAchievements: unlocked,
      user: sanitizeUser(user),
    });
  });

  app.patch('/api/profile/preferences', requireAuth, (req, res) => {
    const user = (req as Request & { user: StoredUser }).user;
    if (req.body?.preferredLanguage === 'uz' || req.body?.preferredLanguage === 'en') {
      user.preferredLanguage = req.body.preferredLanguage;
    }
    if (Number.isFinite(Number(req.body?.dailyGoalWords))) {
      user.dailyGoalWords = Math.max(5, Math.min(100, Math.round(Number(req.body.dailyGoalWords))));
    }
    if (typeof req.body?.avatarId === 'string' && req.body.avatarId.trim()) {
      user.avatarId = req.body.avatarId.trim().slice(0, 24);
    }
    saveDbSync();
    res.json({ user: sanitizeUser(user) });
  });

  app.get('/api/leaderboard', requireAuth, (_req, res) => {
    res.json({
      enabled: db.settings.leaderboardEnabled,
      leaderboard: buildLeaderboard(),
    });
  });

  // Teacher RBAC routes
  app.get('/api/teacher/analytics', requireTeacher, (_req, res) => {
    const students = db.users.filter((u) => u.role === 'student');
    const now = Date.now();
    const threeDaysMs = 3 * 24 * 60 * 60 * 1000;

    let totalCorrect = 0;
    let totalAttempts = 0;

    const wordStats = new Map<string, { word: VocabularyEntry; correct: number; incorrect: number; attempts: number }>();
    const setStats = new Map<string, { set: VocabularySet; correct: number; attempts: number }>();
    const grammarTopicStats = new Map<string, { tenseId: string; totalAcc: number; count: number }>();

    for (const s of db.sets) {
      setStats.set(s.id, { set: s, correct: 0, attempts: 0 });
    }

    const studentSummaries = students.map((student) => {
      const progMap = db.progress[student.id] ?? {};
      let sCorrect = 0;
      let sAttempts = 0;
      let sMastered = 0;
      for (const p of Object.values(progMap)) {
        sCorrect += p.correctCount;
        sAttempts += p.attemptCount;
        if (p.status === 'mastered') sMastered += 1;

        const w = db.words.find((item) => item.id === p.wordId);
        if (w) {
          const ws = wordStats.get(w.id) ?? { word: w, correct: 0, incorrect: 0, attempts: 0 };
          ws.correct += p.correctCount;
          ws.incorrect += p.incorrectCount;
          ws.attempts += p.attemptCount;
          wordStats.set(w.id, ws);

          const ss = setStats.get(w.setId);
          if (ss) {
            ss.correct += p.correctCount;
            ss.attempts += p.attemptCount;
          }
        }
      }

      totalCorrect += sCorrect;
      totalAttempts += sAttempts;

      const gMap = db.grammarProgress[student.id] ?? {};
      for (const g of Object.values(gMap)) {
        const gt = grammarTopicStats.get(g.tenseId) ?? { tenseId: g.tenseId, totalAcc: 0, count: 0 };
        gt.totalAcc += g.bestAccuracy;
        gt.count += 1;
        grammarTopicStats.set(g.tenseId, gt);
      }

      const lastActiveTs = student.lastActiveDate ? new Date(student.lastActiveDate).getTime() : 0;
      const isInactive = !student.lastActiveDate || now - lastActiveTs > threeDaysMs;
      const accuracy = sAttempts > 0 ? Math.round((sCorrect / sAttempts) * 100) : 0;

      return {
        id: student.id,
        name: student.name,
        username: student.username,
        xp: student.xp,
        level: getLevelFromXp(student.xp).level,
        currentStreak: student.currentStreak,
        wordsLearned: Object.values(progMap).filter((p) => p.attemptCount > 0).length,
        wordsMastered: sMastered,
        accuracy,
        lastActiveDate: student.lastActiveDate,
        isInactive,
        needsAttention: sAttempts >= 5 && accuracy < 60,
      };
    });

    const difficultWords = Array.from(wordStats.values())
      .filter((item) => item.incorrect > 0)
      .sort((a, b) => b.incorrect - a.incorrect)
      .slice(0, 12)
      .map((item) => ({
        wordId: item.word.id,
        englishWord: item.word.englishWord,
        uzbekTranslation: item.word.uzbekTranslation,
        sourceImageFilename: item.word.source.sourceImageFilename,
        incorrect: item.incorrect,
        attempts: item.attempts,
        accuracy: item.attempts > 0 ? Math.round((item.correct / item.attempts) * 100) : 0,
      }));

    const difficultSets = Array.from(setStats.values())
      .filter((item) => item.attempts > 0)
      .map((item) => ({
        setId: item.set.id,
        title: item.set.title,
        titleUz: item.set.titleUz,
        attempts: item.attempts,
        accuracy: Math.round((item.correct / item.attempts) * 100),
      }))
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 8);

    const grammarAccuracy = Array.from(grammarTopicStats.values())
      .map((g) => ({
        tenseId: g.tenseId,
        averageAccuracy: Math.round(g.totalAcc / g.count),
        studentCount: g.count,
      }))
      .sort((a, b) => a.averageAccuracy - b.averageAccuracy);

    // Build last-7-days activity series from real activities
    const activityByDay: Array<{ date: string; count: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() - i);
      const key = todayKey(d);
      const count = db.activities.filter((a) => a.createdAt.startsWith(key)).length;
      activityByDay.push({ date: key, count });
    }

    res.json({
      studentCount: students.length,
      averageAccuracy: totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0,
      totalAttempts,
      inactiveCount: studentSummaries.filter((s) => s.isInactive).length,
      students: studentSummaries,
      difficultWords,
      difficultSets,
      grammarAccuracy,
      activityByDay,
      flaggedWords: db.words.filter((w) => w.verificationStatus === 'needs_review'),
      duplicateImageGroups: IMPORT_SUMMARY.duplicateImageGroups,
      importSummary: IMPORT_SUMMARY,
      leaderboardEnabled: db.settings.leaderboardEnabled,
      assignments: db.assignments,
      challenges: db.challenges,
    });
  });

  app.post('/api/teacher/vocab/sets', requireTeacher, (req, res) => {
    const title = String(req.body?.title ?? '').trim();
    const titleUz = String(req.body?.titleUz ?? title).trim();
    const difficulty = (req.body?.difficulty === 'intermediate' || req.body?.difficulty === 'elementary'
      ? req.body.difficulty
      : 'beginner') as VocabularySet['difficulty'];

    if (!title) {
      res.status(400).json({ error: 'To‘plam nomi majburiy.' });
      return;
    }

    const nextNum = db.sets.length + 1;
    const set: VocabularySet = {
      id: `set_custom_${crypto.randomBytes(4).toString('hex')}`,
      title,
      titleUz,
      sourceImageFilename: 'teacher-created',
      sourceImageNumber: nextNum,
      wordCount: 0,
      difficulty,
      createdAt: new Date().toISOString(),
    };
    db.sets.push(set);
    saveDbSync();
    res.status(201).json({ set });
  });

  app.delete('/api/teacher/vocab/sets/:id', requireTeacher, (req, res) => {
    const id = req.params.id;
    db.sets = db.sets.filter((s) => s.id !== id);
    db.words = db.words.filter((w) => w.setId !== id);
    saveDbSync();
    res.json({ ok: true });
  });

  app.post('/api/teacher/vocab/words', requireTeacher, (req, res) => {
    const setId = String(req.body?.setId ?? '');
    const englishWord = String(req.body?.englishWord ?? '').trim();
    const pronunciation = String(req.body?.pronunciation ?? '').trim() || null;
    const uzbekTranslation = String(req.body?.uzbekTranslation ?? '').trim();

    if (!setId || !englishWord || !uzbekTranslation) {
      res.status(400).json({ error: 'To‘plam, inglizcha so‘z va tarjima majburiy.' });
      return;
    }

    const targetSet = db.sets.find((s) => s.id === setId);
    if (!targetSet) {
      res.status(404).json({ error: 'Vocabulary set not found' });
      return;
    }

    const word: VocabularyEntry = {
      id: `vocab_custom_${crypto.randomBytes(5).toString('hex')}`,
      setId,
      englishWord,
      pronunciation,
      uzbekTranslation,
      difficulty: targetSet.difficulty,
      verificationStatus: 'verified',
      source: {
        sourceImageFilename: targetSet.sourceImageFilename,
        sourceImageNumber: targetSet.sourceImageNumber,
        entryIndexInImage: targetSet.wordCount + 1,
        extractedAt: new Date().toISOString(),
        ocrConfidence: 'high',
        uncertainFields: [],
      },
    };
    db.words.push(word);
    targetSet.wordCount = db.words.filter((w) => w.setId === setId).length;
    saveDbSync();
    res.status(201).json({ word });
  });

  app.patch('/api/teacher/vocab/words/:id', requireTeacher, (req, res) => {
    const word = db.words.find((w) => w.id === req.params.id);
    if (!word) {
      res.status(404).json({ error: 'Word not found' });
      return;
    }
    if (typeof req.body?.englishWord === 'string' && req.body.englishWord.trim()) {
      word.englishWord = req.body.englishWord.trim();
    }
    if (typeof req.body?.pronunciation === 'string') {
      word.pronunciation = req.body.pronunciation.trim() || null;
    }
    if (typeof req.body?.uzbekTranslation === 'string' && req.body.uzbekTranslation.trim()) {
      word.uzbekTranslation = req.body.uzbekTranslation.trim();
    }
    if (req.body?.verificationStatus === 'verified' || req.body?.verificationStatus === 'needs_review') {
      word.verificationStatus = req.body.verificationStatus;
    }
    saveDbSync();
    res.json({ word });
  });

  app.delete('/api/teacher/vocab/words/:id', requireTeacher, (req, res) => {
    const word = db.words.find((w) => w.id === req.params.id);
    if (!word) {
      res.status(404).json({ error: 'Word not found' });
      return;
    }
    db.words = db.words.filter((w) => w.id !== req.params.id);
    const s = db.sets.find((item) => item.id === word.setId);
    if (s) s.wordCount = db.words.filter((w) => w.setId === s.id).length;
    saveDbSync();
    res.json({ ok: true });
  });

  app.post('/api/teacher/vocab/verify/:id', requireTeacher, (req, res) => {
    const word = db.words.find((w) => w.id === req.params.id);
    if (!word) {
      res.status(404).json({ error: 'Word not found' });
      return;
    }
    word.verificationStatus = 'verified';
    word.source.uncertainFields = [];
    word.source.ocrConfidence = 'high';
    saveDbSync();
    res.json({ word });
  });

  app.post('/api/teacher/assignments', requireTeacher, (req, res) => {
    const title = String(req.body?.title ?? '').trim();
    const type = req.body?.type as AssignmentRecord['type'];
    const targetId = String(req.body?.targetId ?? '').trim();
    const descriptionUz = String(req.body?.descriptionUz ?? '').trim();

    if (!title || !targetId) {
      res.status(400).json({ error: 'Vazifa nomi va manbasi majburiy.' });
      return;
    }

    const assignment: AssignmentRecord = {
      id: `asg_${crypto.randomBytes(5).toString('hex')}`,
      title,
      type: type || 'vocab_set',
      targetId,
      descriptionUz,
      createdAt: new Date().toISOString(),
    };
    db.assignments.unshift(assignment);
    saveDbSync();
    res.status(201).json({ assignment });
  });

  app.delete('/api/teacher/assignments/:id', requireTeacher, (req, res) => {
    db.assignments = db.assignments.filter((a) => a.id !== req.params.id);
    saveDbSync();
    res.json({ ok: true });
  });

  app.post('/api/teacher/challenges', requireTeacher, (req, res) => {
    const title = String(req.body?.title ?? '').trim();
    const descriptionUz = String(req.body?.descriptionUz ?? '').trim();
    const targetValue = Math.max(1, Number(req.body?.targetValue ?? 10));
    const xpReward = Math.max(10, Math.min(500, Number(req.body?.xpReward ?? 50)));
    const period = req.body?.period === 'weekly' ? 'weekly' : 'daily';

    if (!title) {
      res.status(400).json({ error: 'Sinov nomi majburiy.' });
      return;
    }

    const challenge: ChallengeRecord = {
      id: `chal_${crypto.randomBytes(5).toString('hex')}`,
      title,
      descriptionUz,
      targetType: 'words',
      targetValue,
      xpReward,
      period,
      createdAt: new Date().toISOString(),
    };
    db.challenges.unshift(challenge);
    saveDbSync();
    res.status(201).json({ challenge });
  });

  app.patch('/api/teacher/settings', requireTeacher, (req, res) => {
    if (typeof req.body?.leaderboardEnabled === 'boolean') {
      db.settings.leaderboardEnabled = req.body.leaderboardEnabled;
    }
    saveDbSync();
    res.json({ settings: db.settings });
  });

  app.get('/api/teacher/export/csv', requireTeacher, (_req, res) => {
    const students = db.users.filter((u) => u.role === 'student');
    const header = ['Name', 'Username', 'Level', 'XP', 'Streak', 'Words Learned', 'Words Mastered', 'Accuracy %', 'Last Active'];
    const rows = students.map((student) => {
      const prog = Object.values(db.progress[student.id] ?? {});
      const attempts = prog.reduce((acc, p) => acc + p.attemptCount, 0);
      const correct = prog.reduce((acc, p) => acc + p.correctCount, 0);
      const accuracy = attempts > 0 ? Math.round((correct / attempts) * 100) : 0;
      return [
        student.name,
        student.username,
        getLevelFromXp(student.xp).level,
        student.xp,
        student.currentStreak,
        prog.filter((p) => p.attemptCount > 0).length,
        prog.filter((p) => p.status === 'mastered').length,
        accuracy,
        student.lastActiveDate || 'Never',
      ].map(csvCell).join(',');
    });
    const csv = [header.map(csvCell).join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="vocabverse-students.csv"');
    res.send(csv);
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`VOCABVERSE server running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start VOCABVERSE server:', err);
  process.exit(1);
});
