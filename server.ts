import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'node:path';
import crypto from 'node:crypto';
import { createServer as createViteServer } from 'vite';
import { IMPORT_SUMMARY } from './src/data/vocabulary.ts';
import { createInitialProgress, computeNextProgress, getLevelFromXp } from './src/lib/srs.ts';
import { ACHIEVEMENTS } from './src/data/achievements.ts';
import {
  hashPassword,
  initDatabase,
  repo,
  SQLITE_PATH,
  verifyPassword,
  type AssignmentRecord,
  type ChallengeRecord,
  type GrammarProgressRecord,
  type StoredUser,
} from './server/db.ts';
import type {
  GameMode,
  GrammarTenseId,
  VocabularyEntry,
  VocabularySet,
} from './src/types/vocabverse.ts';

const SESSION_COOKIE = 'vv_session';
const SERVER_PORT = Number(process.env.PORT) || 3000;

function todayKey(d: Date = new Date()): string {
  return d.toISOString().slice(0, 10);
}

function yesterdayKey(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return todayKey(d);
}

function sanitizeUser(user: StoredUser) {
  const levelInfo = getLevelFromXp(user.xp);
  const progValues = Object.values(repo.getWordProgressMap(user.id));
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
  repo.addActivity({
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
  const uniqueReviewed = Object.values(repo.getWordProgressMap(user.id)).filter(
    (p) => p.attemptCount > 0
  ).length;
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
  const completedGrammar = Object.values(repo.getGrammarProgressMap(user.id)).filter(
    (g) => g.completed
  ).length;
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
  return repo.getUserBySession(token);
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
    res.status(403).json({ error: 'Forbidden: admin access required' });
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
  if (!repo.getLeaderboardEnabled()) return [];
  return repo
    .getStudents()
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
  // Initialize local SQLite database without erasing or resetting existing records
  initDatabase();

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
    if (repo.getUserByUsername(username)) {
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
    repo.createUser(user);

    const token = crypto.randomBytes(32).toString('hex');
    repo.createSession(token, user.id);

    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`
    );
    res.status(201).json({ token, user: sanitizeUser(user) });
  });

  app.post('/api/auth/login', (req, res) => {
    const username = String(req.body?.username ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const user = repo.getUserByUsername(username);

    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Foydalanuvchi nomi yoki parol noto‘g‘ri.' });
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    repo.createSession(token, user.id);

    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`
    );
    res.json({ token, user: sanitizeUser(user) });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractToken(req);
    if (token) {
      repo.deleteSession(token);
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

    res.json({
      user: sanitizeUser(user),
      sets: repo.getSets(),
      words: repo.getWords(),
      wordProgress: repo.getWordProgressMap(user.id),
      grammarProgress: repo.getGrammarProgressMap(user.id),
      recentActivities: repo.getRecentActivities(user.id, 15),
      assignments: repo.getAssignments(),
      challenges: repo.getChallenges(),
      leaderboardEnabled: repo.getLeaderboardEnabled(),
      leaderboard: buildLeaderboard(),
      importSummary: IMPORT_SUMMARY,
    });
  });

  // Public vocabulary summary endpoint (no private info)
  app.get('/api/public/summary', (_req, res) => {
    res.json(repo.getSummaryCounts());
  });

  // Word review / spaced repetition
  app.post('/api/progress/review', requireAuth, (req, res) => {
    const user = (req as Request & { user: StoredUser }).user;
    const wordId = String(req.body?.wordId ?? '');
    const isCorrect = Boolean(req.body?.isCorrect);
    const responseTimeMs = Number(req.body?.responseTimeMs ?? 3000);

    if (!repo.getWordById(wordId)) {
      res.status(404).json({ error: 'Word not found' });
      return;
    }

    const existing = repo.getWordProgress(user.id, wordId) ?? createInitialProgress(user.id, wordId);
    const updated = computeNextProgress(existing, isCorrect, responseTimeMs);
    repo.upsertWordProgress(updated);

    const xpEarned = isCorrect ? 8 : 2;
    user.xp += xpEarned;
    updateUserStreakAndDaily(user, 1);
    const unlocked = checkAutomaticAchievements(user);
    repo.saveUser(user);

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
    if (!repo.getWordById(wordId)) {
      res.status(404).json({ error: 'Word not found' });
      return;
    }
    const existing = repo.getWordProgress(user.id, wordId) ?? createInitialProgress(user.id, wordId);
    existing.isFavorite = !existing.isFavorite;
    repo.upsertWordProgress(existing);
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

    repo.addActivity({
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

    repo.saveUser(user);
    res.json({
      xpEarned,
      accuracy,
      unlockedAchievements: unlocked,
      user: sanitizeUser(user),
      recentActivities: repo.getRecentActivities(user.id, 15),
    });
  });

  app.post('/api/progress/grammar', requireAuth, (req, res) => {
    const user = (req as Request & { user: StoredUser }).user;
    const tenseId = String(req.body?.tenseId ?? '') as GrammarTenseId;
    const accuracy = Math.max(0, Math.min(100, Number(req.body?.accuracy ?? 0)));

    const prevMap = repo.getGrammarProgressMap(user.id);
    const prev = prevMap[tenseId];
    const completed = accuracy >= 60 || Boolean(prev?.completed);
    const updated: GrammarProgressRecord = {
      tenseId,
      completed,
      bestAccuracy: Math.max(prev?.bestAccuracy ?? 0, accuracy),
      attempts: (prev?.attempts ?? 0) + 1,
      lastPracticedAt: new Date().toISOString(),
    };
    repo.upsertGrammarProgress(user.id, updated);

    const xpEarned = Math.round(25 * (0.4 + 0.6 * (accuracy / 100)));
    user.xp += xpEarned;
    updateUserStreakAndDaily(user, 2);

    repo.addActivity({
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
    repo.saveUser(user);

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
    repo.saveUser(user);
    res.json({ user: sanitizeUser(user) });
  });

  app.get('/api/leaderboard', requireAuth, (_req, res) => {
    res.json({
      enabled: repo.getLeaderboardEnabled(),
      leaderboard: buildLeaderboard(),
    });
  });

  // Admin account credentials update (optional — admin can change login and/or password anytime)
  app.patch('/api/teacher/account', requireTeacher, (req, res) => {
    const user = (req as Request & { user: StoredUser }).user;
    const currentPassword = String(req.body?.currentPassword ?? '');
    const newUsernameRaw =
      typeof req.body?.newUsername === 'string' ? req.body.newUsername.trim().toLowerCase().replace(/\s+/g, '') : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const newName = typeof req.body?.newName === 'string' ? req.body.newName.trim() : '';

    if (!currentPassword || !verifyPassword(currentPassword, user.passwordHash)) {
      res.status(401).json({ error: 'Joriy parol noto‘g‘ri.' });
      return;
    }

    if (!newUsernameRaw && !newPassword && !newName) {
      res.status(400).json({ error: 'O‘zgartirish uchun yangi login yoki parol kiriting.' });
      return;
    }

    if (newUsernameRaw) {
      if (newUsernameRaw.length < 2 || newUsernameRaw.length > 30) {
        res.status(400).json({ error: 'Login kamida 2 ta belgidan iborat bo‘lishi kerak.' });
        return;
      }
      const existing = repo.getUserByUsername(newUsernameRaw);
      if (existing && existing.id !== user.id) {
        res.status(409).json({ error: 'Bu login allaqachon band.' });
        return;
      }
      user.username = newUsernameRaw;
    }

    if (newPassword) {
      user.passwordHash = hashPassword(newPassword);
    }

    if (newName) {
      user.name = newName.slice(0, 60);
    }

    repo.saveUser(user);
    res.json({ user: sanitizeUser(user) });
  });

  // Admin / Teacher RBAC routes
  app.get('/api/teacher/analytics', requireTeacher, (_req, res) => {
    const students = repo.getStudents();
    const sets = repo.getSets();
    const words = repo.getWords();
    const wordById = new Map(words.map((w) => [w.id, w]));

    const now = Date.now();
    const threeDaysMs = 3 * 24 * 60 * 60 * 1000;

    let totalCorrect = 0;
    let totalAttempts = 0;

    const wordStats = new Map<
      string,
      { word: VocabularyEntry; correct: number; incorrect: number; attempts: number }
    >();
    const setStats = new Map<string, { set: VocabularySet; correct: number; attempts: number }>();
    const grammarTopicStats = new Map<
      string,
      { tenseId: string; totalAcc: number; count: number }
    >();

    for (const s of sets) {
      setStats.set(s.id, { set: s, correct: 0, attempts: 0 });
    }

    const studentSummaries = students.map((student) => {
      const progMap = repo.getWordProgressMap(student.id);
      let sCorrect = 0;
      let sAttempts = 0;
      let sMastered = 0;
      for (const p of Object.values(progMap)) {
        sCorrect += p.correctCount;
        sAttempts += p.attemptCount;
        if (p.status === 'mastered') sMastered += 1;

        const w = wordById.get(p.wordId);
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

      const gMap = repo.getGrammarProgressMap(student.id);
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

    const activityByDay: Array<{ date: string; count: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() - i);
      const key = todayKey(d);
      activityByDay.push({ date: key, count: repo.countActivitiesForDatePrefix(key) });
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
      flaggedWords: repo.getFlaggedWords(),
      duplicateImageGroups: IMPORT_SUMMARY.duplicateImageGroups,
      importSummary: IMPORT_SUMMARY,
      leaderboardEnabled: repo.getLeaderboardEnabled(),
      assignments: repo.getAssignments(),
      challenges: repo.getChallenges(),
    });
  });

  app.post('/api/teacher/vocab/sets', requireTeacher, (req, res) => {
    const title = String(req.body?.title ?? '').trim();
    const titleUz = String(req.body?.titleUz ?? title).trim();
    const difficulty = (
      req.body?.difficulty === 'intermediate' || req.body?.difficulty === 'elementary'
        ? req.body.difficulty
        : 'beginner'
    ) as VocabularySet['difficulty'];

    if (!title) {
      res.status(400).json({ error: 'To‘plam nomi majburiy.' });
      return;
    }

    const nextNum = repo.getSets().length + 1;
    const set: VocabularySet = {
      id: `set_custom_${crypto.randomBytes(4).toString('hex')}`,
      title,
      titleUz,
      sourceImageFilename: 'admin-created',
      sourceImageNumber: nextNum,
      wordCount: 0,
      difficulty,
      createdAt: new Date().toISOString(),
    };
    repo.createSet(set);
    res.status(201).json({ set });
  });

  app.delete('/api/teacher/vocab/sets/:id', requireTeacher, (req, res) => {
    repo.deleteSet(String(req.params.id));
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

    const targetSet = repo.getSetById(setId);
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
    repo.createWord(word);
    res.status(201).json({ word });
  });

  app.patch('/api/teacher/vocab/words/:id', requireTeacher, (req, res) => {
    const word = repo.getWordById(String(req.params.id));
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
    if (
      req.body?.verificationStatus === 'verified' ||
      req.body?.verificationStatus === 'needs_review'
    ) {
      word.verificationStatus = req.body.verificationStatus;
    }
    repo.updateWord(word);
    res.json({ word });
  });

  app.delete('/api/teacher/vocab/words/:id', requireTeacher, (req, res) => {
    const word = repo.getWordById(String(req.params.id));
    if (!word) {
      res.status(404).json({ error: 'Word not found' });
      return;
    }
    repo.deleteWord(word.id);
    res.json({ ok: true });
  });

  app.post('/api/teacher/vocab/verify/:id', requireTeacher, (req, res) => {
    const word = repo.getWordById(String(req.params.id));
    if (!word) {
      res.status(404).json({ error: 'Word not found' });
      return;
    }
    word.verificationStatus = 'verified';
    word.source.uncertainFields = [];
    word.source.ocrConfidence = 'high';
    repo.updateWord(word);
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
    repo.createAssignment(assignment);
    res.status(201).json({ assignment });
  });

  app.delete('/api/teacher/assignments/:id', requireTeacher, (req, res) => {
    repo.deleteAssignment(String(req.params.id));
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
    repo.createChallenge(challenge);
    res.status(201).json({ challenge });
  });

  app.patch('/api/teacher/settings', requireTeacher, (req, res) => {
    if (typeof req.body?.leaderboardEnabled === 'boolean') {
      repo.setLeaderboardEnabled(req.body.leaderboardEnabled);
    }
    res.json({ settings: { leaderboardEnabled: repo.getLeaderboardEnabled() } });
  });

  app.get('/api/teacher/export/csv', requireTeacher, (_req, res) => {
    const students = repo.getStudents();
    const header = [
      'Name',
      'Username',
      'Level',
      'XP',
      'Streak',
      'Words Learned',
      'Words Mastered',
      'Accuracy %',
      'Last Active',
    ];
    const rows = students.map((student) => {
      const prog = Object.values(repo.getWordProgressMap(student.id));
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
      ]
        .map(csvCell)
        .join(',');
    });
    const csv = [header.map(csvCell).join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="vocabverse-students.csv"');
    res.send(csv);
  });

  const isProd = process.argv.includes('--prod');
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

  app.listen(SERVER_PORT, '0.0.0.0', () => {
    console.log(`VOCABVERSE server running on http://localhost:${SERVER_PORT} (SQLite: ${SQLITE_PATH})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start VOCABVERSE server:', err);
  process.exit(1);
});
