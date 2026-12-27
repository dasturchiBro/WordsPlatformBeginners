import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  INITIAL_VOCABULARY_ENTRIES,
  INITIAL_VOCABULARY_SETS,
} from '../src/data/vocabulary.ts';
import type {
  GrammarTenseId,
  LanguageCode,
  StudentWordProgress,
  UserRole,
  VocabularyEntry,
  VocabularySet,
} from '../src/types/vocabverse.ts';

export interface StoredUser {
  id: string;
  name: string;
  username: string;
  role: UserRole;
  avatarId: string;
  preferredLanguage: LanguageCode;
  passwordHash: string; // salt:scryptHex
  xp: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
  dailyGoalWords: number;
  dailyWordsCount: number;
  dailyWordsDate: string | null;
  achievements: string[];
  createdAt: string;
}

export interface ActivityRecord {
  id: string;
  userId: string;
  type: 'game' | 'grammar' | 'review' | 'achievement';
  labelUz: string;
  labelEn: string;
  xpEarned: number;
  accuracy?: number;
  createdAt: string;
}

export interface GrammarProgressRecord {
  tenseId: GrammarTenseId;
  completed: boolean;
  bestAccuracy: number;
  attempts: number;
  lastPracticedAt: string;
}

export interface AssignmentRecord {
  id: string;
  title: string;
  type: 'vocab_set' | 'grammar_tense' | 'daily_challenge';
  targetId: string;
  descriptionUz: string;
  createdAt: string;
}

export interface ChallengeRecord {
  id: string;
  title: string;
  descriptionUz: string;
  targetType: 'words' | 'accuracy' | 'game';
  targetValue: number;
  xpReward: number;
  period: 'daily' | 'weekly';
  createdAt: string;
}

interface LegacyJsonDb {
  users?: StoredUser[];
  sessions?: Array<{ token: string; userId: string; createdAt: string }>;
  sets?: VocabularySet[];
  words?: VocabularyEntry[];
  progress?: Record<string, Record<string, StudentWordProgress>>;
  grammarProgress?: Record<string, Record<string, GrammarProgressRecord>>;
  activities?: ActivityRecord[];
  assignments?: AssignmentRecord[];
  challenges?: ChallengeRecord[];
  settings?: { leaderboardEnabled?: boolean };
}

export const DB_DIR = process.env.DB_DIR || path.join(process.cwd(), 'data', 'db');
export const SQLITE_PATH = process.env.SQLITE_PATH || path.join(DB_DIR, 'vocabverse.sqlite');
const LEGACY_JSON_PATH = path.join(DB_DIR, 'store.json');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(':');
  if (!salt || !expectedHex) return false;
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

let sqlite: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (!sqlite) {
    throw new Error('SQLite database has not been initialized yet.');
  }
  return sqlite;
}

function runInTransaction(db: DatabaseSync, fn: () => void): void {
  db.exec('BEGIN IMMEDIATE;');
  try {
    fn();
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}

function createSchema(db: DatabaseSync): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = FULL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      username TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL CHECK(role IN ('student', 'teacher')),
      avatar_id TEXT NOT NULL DEFAULT 'fox',
      preferred_language TEXT NOT NULL DEFAULT 'uz',
      password_hash TEXT NOT NULL,
      xp INTEGER NOT NULL DEFAULT 0,
      current_streak INTEGER NOT NULL DEFAULT 0,
      longest_streak INTEGER NOT NULL DEFAULT 0,
      last_active_date TEXT,
      daily_goal_words INTEGER NOT NULL DEFAULT 20,
      daily_words_count INTEGER NOT NULL DEFAULT 0,
      daily_words_date TEXT,
      achievements_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS vocabulary_sets (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      title_uz TEXT NOT NULL,
      description_uz TEXT,
      source_image_filename TEXT NOT NULL,
      source_image_number INTEGER NOT NULL,
      word_count INTEGER NOT NULL DEFAULT 0,
      difficulty TEXT NOT NULL,
      created_at TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS vocabulary_words (
      id TEXT PRIMARY KEY,
      set_id TEXT NOT NULL,
      english_word TEXT NOT NULL,
      pronunciation TEXT,
      uzbek_translation TEXT NOT NULL,
      part_of_speech TEXT,
      synonyms_json TEXT,
      antonyms_json TEXT,
      example_sentence TEXT,
      example_sentence_uz TEXT,
      difficulty TEXT NOT NULL,
      verification_status TEXT NOT NULL DEFAULT 'verified',
      source_json TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (set_id) REFERENCES vocabulary_sets(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_words_set_id ON vocabulary_words(set_id);

    CREATE TABLE IF NOT EXISTS word_progress (
      user_id TEXT NOT NULL,
      word_id TEXT NOT NULL,
      status TEXT NOT NULL,
      correct_count INTEGER NOT NULL DEFAULT 0,
      incorrect_count INTEGER NOT NULL DEFAULT 0,
      attempt_count INTEGER NOT NULL DEFAULT 0,
      consecutive_correct INTEGER NOT NULL DEFAULT 0,
      average_response_time_ms REAL NOT NULL DEFAULT 0,
      last_reviewed_at TEXT,
      next_review_at TEXT,
      ease_factor REAL NOT NULL DEFAULT 2.5,
      interval_days INTEGER NOT NULL DEFAULT 0,
      is_favorite INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, word_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (word_id) REFERENCES vocabulary_words(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS grammar_progress (
      user_id TEXT NOT NULL,
      tense_id TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      best_accuracy INTEGER NOT NULL DEFAULT 0,
      attempts INTEGER NOT NULL DEFAULT 0,
      last_practiced_at TEXT NOT NULL,
      PRIMARY KEY (user_id, tense_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS activities (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      type TEXT NOT NULL,
      label_uz TEXT NOT NULL,
      label_en TEXT NOT NULL,
      xp_earned INTEGER NOT NULL DEFAULT 0,
      accuracy INTEGER,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_activities_user_created ON activities(user_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS assignments (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      description_uz TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS challenges (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description_uz TEXT NOT NULL DEFAULT '',
      target_type TEXT NOT NULL,
      target_value INTEGER NOT NULL,
      xp_reward INTEGER NOT NULL,
      period TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}

function insertSet(db: DatabaseSync, set: VocabularySet, sortOrder: number): void {
  db.prepare(`
    INSERT OR IGNORE INTO vocabulary_sets
      (id, title, title_uz, description_uz, source_image_filename, source_image_number, word_count, difficulty, created_at, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    set.id,
    set.title,
    set.titleUz,
    set.descriptionUz ?? null,
    set.sourceImageFilename,
    set.sourceImageNumber,
    set.wordCount,
    set.difficulty,
    set.createdAt,
    sortOrder
  );
}

function insertWord(db: DatabaseSync, word: VocabularyEntry, sortOrder: number): void {
  db.prepare(`
    INSERT OR IGNORE INTO vocabulary_words
      (id, set_id, english_word, pronunciation, uzbek_translation, part_of_speech, synonyms_json, antonyms_json, example_sentence, example_sentence_uz, difficulty, verification_status, source_json, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    word.id,
    word.setId,
    word.englishWord,
    word.pronunciation ?? null,
    word.uzbekTranslation,
    word.partOfSpeech ?? null,
    word.synonyms ? JSON.stringify(word.synonyms) : null,
    word.antonyms ? JSON.stringify(word.antonyms) : null,
    word.exampleSentence ?? null,
    word.exampleSentenceUz ?? null,
    word.difficulty,
    word.verificationStatus,
    JSON.stringify(word.source),
    sortOrder
  );
}

function seedOrMigrateIfEmpty(db: DatabaseSync): void {
  // Always keep leaderboard setting initialized without overwriting existing value
  db.prepare(`INSERT OR IGNORE INTO settings (key, value) VALUES ('leaderboard_enabled', 'true')`).run();

  const existingSetCount = Number(
    (db.prepare('SELECT COUNT(*) AS cnt FROM vocabulary_sets').get() as { cnt: number }).cnt
  );

  // Only populate sets/words when the SQLite database has never been initialized.
  // Existing databases are NEVER wiped, truncated, or overwritten on restart.
  if (existingSetCount === 0) {
    let legacy: LegacyJsonDb | null = null;
    if (fs.existsSync(LEGACY_JSON_PATH)) {
      try {
        legacy = JSON.parse(fs.readFileSync(LEGACY_JSON_PATH, 'utf-8')) as LegacyJsonDb;
      } catch {
        legacy = null;
      }
    }

    runInTransaction(db, () => {
      const setsToSeed = legacy?.sets?.length ? legacy.sets : INITIAL_VOCABULARY_SETS;
      const wordsToSeed = legacy?.words?.length ? legacy.words : INITIAL_VOCABULARY_ENTRIES;

      setsToSeed.forEach((s, idx) => insertSet(db, s, idx));
      wordsToSeed.forEach((w, idx) => insertWord(db, w, idx));

      if (legacy?.settings && typeof legacy.settings.leaderboardEnabled === 'boolean') {
        db.prepare(`INSERT OR REPLACE INTO settings (key, value) VALUES ('leaderboard_enabled', ?)`).run(
          legacy.settings.leaderboardEnabled ? 'true' : 'false'
        );
      }

      // Preserve any existing student accounts and their progress from legacy store.json.
      // Intentionally do NOT import old legacy teacher account so default admin/admin is the sole initial admin.
      if (legacy?.users) {
        const studentUsers = legacy.users.filter((u) => u.role === 'student');
        const insertUserStmt = db.prepare(`
          INSERT OR IGNORE INTO users
            (id, name, username, role, avatar_id, preferred_language, password_hash, xp, current_streak, longest_streak, last_active_date, daily_goal_words, daily_words_count, daily_words_date, achievements_json, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        const studentIds = new Set<string>();
        for (const u of studentUsers) {
          studentIds.add(u.id);
          insertUserStmt.run(
            u.id,
            u.name,
            u.username,
            'student',
            u.avatarId || 'fox',
            u.preferredLanguage || 'uz',
            u.passwordHash,
            u.xp ?? 0,
            u.currentStreak ?? 0,
            u.longestStreak ?? 0,
            u.lastActiveDate ?? null,
            u.dailyGoalWords ?? 20,
            u.dailyWordsCount ?? 0,
            u.dailyWordsDate ?? null,
            JSON.stringify(u.achievements ?? []),
            u.createdAt || new Date().toISOString()
          );
        }

        if (legacy.sessions) {
          const insertSess = db.prepare(
            `INSERT OR IGNORE INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)`
          );
          for (const s of legacy.sessions) {
            if (studentIds.has(s.userId)) {
              insertSess.run(s.token, s.userId, s.createdAt);
            }
          }
        }

        if (legacy.progress) {
          const insertProg = db.prepare(`
            INSERT OR IGNORE INTO word_progress
              (user_id, word_id, status, correct_count, incorrect_count, attempt_count, consecutive_correct, average_response_time_ms, last_reviewed_at, next_review_at, ease_factor, interval_days, is_favorite)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `);
          for (const [userId, wordMap] of Object.entries(legacy.progress)) {
            if (!studentIds.has(userId) || !wordMap) continue;
            for (const p of Object.values(wordMap)) {
              insertProg.run(
                userId,
                p.wordId,
                p.status,
                p.correctCount,
                p.incorrectCount,
                p.attemptCount,
                p.consecutiveCorrect,
                p.averageResponseTimeMs,
                p.lastReviewedAt,
                p.nextReviewAt,
                p.easeFactor,
                p.intervalDays,
                p.isFavorite ? 1 : 0
              );
            }
          }
        }

        if (legacy.grammarProgress) {
          const insertGram = db.prepare(`
            INSERT OR IGNORE INTO grammar_progress
              (user_id, tense_id, completed, best_accuracy, attempts, last_practiced_at)
            VALUES (?, ?, ?, ?, ?, ?)
          `);
          for (const [userId, gMap] of Object.entries(legacy.grammarProgress)) {
            if (!studentIds.has(userId) || !gMap) continue;
            for (const g of Object.values(gMap)) {
              insertGram.run(
                userId,
                g.tenseId,
                g.completed ? 1 : 0,
                g.bestAccuracy,
                g.attempts,
                g.lastPracticedAt
              );
            }
          }
        }

        if (legacy.activities) {
          const insertAct = db.prepare(`
            INSERT OR IGNORE INTO activities
              (id, user_id, type, label_uz, label_en, xp_earned, accuracy, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `);
          for (const a of legacy.activities) {
            if (studentIds.has(a.userId)) {
              insertAct.run(
                a.id,
                a.userId,
                a.type,
                a.labelUz,
                a.labelEn,
                a.xpEarned,
                a.accuracy ?? null,
                a.createdAt
              );
            }
          }
        }
      }

      if (legacy?.assignments?.length) {
        const insertAsg = db.prepare(`
          INSERT OR IGNORE INTO assignments (id, title, type, target_id, description_uz, created_at)
          VALUES (?, ?, ?, ?, ?, ?)
        `);
        for (const a of legacy.assignments) {
          insertAsg.run(a.id, a.title, a.type, a.targetId, a.descriptionUz ?? '', a.createdAt);
        }
      }

      const challengesToSeed: ChallengeRecord[] = legacy?.challenges?.length
        ? legacy.challenges
        : [
            {
              id: 'chal_daily_default',
              title: 'Kunlik 15 so‘z maqsadi',
              descriptionUz:
                'Bugun kamida 15 ta lug‘at so‘zini takrorlang va seriyangizni saqlang.',
              targetType: 'words',
              targetValue: 15,
              xpReward: 40,
              period: 'daily',
              createdAt: new Date().toISOString(),
            },
          ];
      const insertChal = db.prepare(`
        INSERT OR IGNORE INTO challenges
          (id, title, description_uz, target_type, target_value, xp_reward, period, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const c of challengesToSeed) {
        insertChal.run(
          c.id,
          c.title,
          c.descriptionUz ?? '',
          c.targetType,
          c.targetValue,
          c.xpReward,
          c.period,
          c.createdAt
        );
      }
    });
  }

  // Ensure default admin account exists ONLY if no teacher/admin user exists yet.
  // Once created (or modified by the admin), it is NEVER overwritten or reset.
  const adminCount = Number(
    (db.prepare(`SELECT COUNT(*) AS cnt FROM users WHERE role = 'teacher'`).get() as { cnt: number })
      .cnt
  );
  if (adminCount === 0) {
    db.prepare(`
      INSERT INTO users
        (id, name, username, role, avatar_id, preferred_language, password_hash, xp, current_streak, longest_streak, last_active_date, daily_goal_words, daily_words_count, daily_words_date, achievements_json, created_at)
      VALUES (?, ?, ?, 'teacher', ?, 'uz', ?, 0, 0, 0, NULL, 20, 0, NULL, '[]', ?)
    `).run(
      'user_admin_default',
      'Admin',
      'admin',
      'owl',
      hashPassword('admin'),
      new Date().toISOString()
    );
  }
}

export function initDatabase(): DatabaseSync {
  if (sqlite) return sqlite;
  fs.mkdirSync(DB_DIR, { recursive: true });
  const db = new DatabaseSync(SQLITE_PATH);
  createSchema(db);
  seedOrMigrateIfEmpty(db);
  sqlite = db;
  return db;
}

// --- Row mappers ---

function mapUserRow(row: Record<string, unknown>): StoredUser {
  let achievements: string[] = [];
  try {
    achievements = JSON.parse(String(row.achievements_json ?? '[]'));
  } catch {
    achievements = [];
  }
  return {
    id: String(row.id),
    name: String(row.name),
    username: String(row.username),
    role: String(row.role) as UserRole,
    avatarId: String(row.avatar_id ?? 'fox'),
    preferredLanguage: (row.preferred_language === 'en' ? 'en' : 'uz') as LanguageCode,
    passwordHash: String(row.password_hash),
    xp: Number(row.xp ?? 0),
    currentStreak: Number(row.current_streak ?? 0),
    longestStreak: Number(row.longest_streak ?? 0),
    lastActiveDate: row.last_active_date ? String(row.last_active_date) : null,
    dailyGoalWords: Number(row.daily_goal_words ?? 20),
    dailyWordsCount: Number(row.daily_words_count ?? 0),
    dailyWordsDate: row.daily_words_date ? String(row.daily_words_date) : null,
    achievements,
    createdAt: String(row.created_at),
  };
}

function mapSetRow(row: Record<string, unknown>): VocabularySet {
  return {
    id: String(row.id),
    title: String(row.title),
    titleUz: String(row.title_uz),
    descriptionUz: row.description_uz ? String(row.description_uz) : undefined,
    sourceImageFilename: String(row.source_image_filename),
    sourceImageNumber: Number(row.source_image_number),
    wordCount: Number(row.word_count),
    difficulty: String(row.difficulty) as VocabularySet['difficulty'],
    createdAt: String(row.created_at),
  };
}

function mapWordRow(row: Record<string, unknown>): VocabularyEntry {
  return {
    id: String(row.id),
    setId: String(row.set_id),
    englishWord: String(row.english_word),
    pronunciation: row.pronunciation ? String(row.pronunciation) : null,
    uzbekTranslation: String(row.uzbek_translation),
    partOfSpeech: row.part_of_speech ? String(row.part_of_speech) : null,
    synonyms: row.synonyms_json ? JSON.parse(String(row.synonyms_json)) : undefined,
    antonyms: row.antonyms_json ? JSON.parse(String(row.antonyms_json)) : undefined,
    exampleSentence: row.example_sentence ? String(row.example_sentence) : null,
    exampleSentenceUz: row.example_sentence_uz ? String(row.example_sentence_uz) : null,
    difficulty: String(row.difficulty) as VocabularyEntry['difficulty'],
    verificationStatus: String(row.verification_status) as VocabularyEntry['verificationStatus'],
    source: JSON.parse(String(row.source_json)),
  };
}

function mapProgressRow(row: Record<string, unknown>): StudentWordProgress {
  return {
    userId: String(row.user_id),
    wordId: String(row.word_id),
    status: String(row.status) as StudentWordProgress['status'],
    correctCount: Number(row.correct_count),
    incorrectCount: Number(row.incorrect_count),
    attemptCount: Number(row.attempt_count),
    consecutiveCorrect: Number(row.consecutive_correct),
    averageResponseTimeMs: Number(row.average_response_time_ms),
    lastReviewedAt: row.last_reviewed_at ? String(row.last_reviewed_at) : null,
    nextReviewAt: row.next_review_at ? String(row.next_review_at) : null,
    easeFactor: Number(row.ease_factor),
    intervalDays: Number(row.interval_days),
    isFavorite: Boolean(row.is_favorite),
  };
}

function mapGrammarRow(row: Record<string, unknown>): GrammarProgressRecord {
  return {
    tenseId: String(row.tense_id) as GrammarTenseId,
    completed: Boolean(row.completed),
    bestAccuracy: Number(row.best_accuracy),
    attempts: Number(row.attempts),
    lastPracticedAt: String(row.last_practiced_at),
  };
}

function mapActivityRow(row: Record<string, unknown>): ActivityRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    type: String(row.type) as ActivityRecord['type'],
    labelUz: String(row.label_uz),
    labelEn: String(row.label_en),
    xpEarned: Number(row.xp_earned),
    accuracy: row.accuracy === null || row.accuracy === undefined ? undefined : Number(row.accuracy),
    createdAt: String(row.created_at),
  };
}

// --- Data access helpers (all parameterized) ---

export const repo = {
  getUserById(id: string): StoredUser | null {
    const row = getDb().prepare('SELECT * FROM users WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    return row ? mapUserRow(row) : null;
  },

  getUserByUsername(username: string): StoredUser | null {
    const row = getDb()
      .prepare('SELECT * FROM users WHERE LOWER(username) = LOWER(?)')
      .get(username) as Record<string, unknown> | undefined;
    return row ? mapUserRow(row) : null;
  },

  getStudents(): StoredUser[] {
    const rows = getDb()
      .prepare(`SELECT * FROM users WHERE role = 'student' ORDER BY xp DESC, created_at ASC`)
      .all() as Array<Record<string, unknown>>;
    return rows.map(mapUserRow);
  },

  createUser(user: StoredUser): void {
    getDb()
      .prepare(`
        INSERT INTO users
          (id, name, username, role, avatar_id, preferred_language, password_hash, xp, current_streak, longest_streak, last_active_date, daily_goal_words, daily_words_count, daily_words_date, achievements_json, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        user.id,
        user.name,
        user.username,
        user.role,
        user.avatarId,
        user.preferredLanguage,
        user.passwordHash,
        user.xp,
        user.currentStreak,
        user.longestStreak,
        user.lastActiveDate,
        user.dailyGoalWords,
        user.dailyWordsCount,
        user.dailyWordsDate,
        JSON.stringify(user.achievements),
        user.createdAt
      );
  },

  saveUser(user: StoredUser): void {
    getDb()
      .prepare(`
        UPDATE users SET
          name = ?,
          username = ?,
          avatar_id = ?,
          preferred_language = ?,
          password_hash = ?,
          xp = ?,
          current_streak = ?,
          longest_streak = ?,
          last_active_date = ?,
          daily_goal_words = ?,
          daily_words_count = ?,
          daily_words_date = ?,
          achievements_json = ?
        WHERE id = ?
      `)
      .run(
        user.name,
        user.username,
        user.avatarId,
        user.preferredLanguage,
        user.passwordHash,
        user.xp,
        user.currentStreak,
        user.longestStreak,
        user.lastActiveDate,
        user.dailyGoalWords,
        user.dailyWordsCount,
        user.dailyWordsDate,
        JSON.stringify(user.achievements),
        user.id
      );
  },

  createSession(token: string, userId: string): void {
    getDb()
      .prepare('INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)')
      .run(token, userId, new Date().toISOString());
  },

  getUserBySession(token: string): StoredUser | null {
    const row = getDb()
      .prepare(`
        SELECT u.* FROM sessions s
        JOIN users u ON u.id = s.user_id
        WHERE s.token = ?
      `)
      .get(token) as Record<string, unknown> | undefined;
    return row ? mapUserRow(row) : null;
  },

  deleteSession(token: string): void {
    getDb().prepare('DELETE FROM sessions WHERE token = ?').run(token);
  },

  getSets(): VocabularySet[] {
    const rows = getDb()
      .prepare('SELECT * FROM vocabulary_sets ORDER BY sort_order ASC, source_image_number ASC')
      .all() as Array<Record<string, unknown>>;
    return rows.map(mapSetRow);
  },

  getSetById(id: string): VocabularySet | null {
    const row = getDb().prepare('SELECT * FROM vocabulary_sets WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    return row ? mapSetRow(row) : null;
  },

  createSet(set: VocabularySet): void {
    const maxOrderRow = getDb()
      .prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM vocabulary_sets')
      .get() as { m: number };
    insertSet(getDb(), set, Number(maxOrderRow.m) + 1);
  },

  deleteSet(id: string): void {
    getDb().prepare('DELETE FROM vocabulary_sets WHERE id = ?').run(id);
  },

  recalcSetWordCount(setId: string): void {
    getDb()
      .prepare(
        `UPDATE vocabulary_sets SET word_count = (SELECT COUNT(*) FROM vocabulary_words WHERE set_id = ?) WHERE id = ?`
      )
      .run(setId, setId);
  },

  getWords(): VocabularyEntry[] {
    const rows = getDb()
      .prepare('SELECT * FROM vocabulary_words ORDER BY sort_order ASC, id ASC')
      .all() as Array<Record<string, unknown>>;
    return rows.map(mapWordRow);
  },

  getWordById(id: string): VocabularyEntry | null {
    const row = getDb().prepare('SELECT * FROM vocabulary_words WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    return row ? mapWordRow(row) : null;
  },

  getFlaggedWords(): VocabularyEntry[] {
    const rows = getDb()
      .prepare(`SELECT * FROM vocabulary_words WHERE verification_status = 'needs_review' ORDER BY sort_order ASC`)
      .all() as Array<Record<string, unknown>>;
    return rows.map(mapWordRow);
  },

  createWord(word: VocabularyEntry): void {
    const maxOrderRow = getDb()
      .prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM vocabulary_words')
      .get() as { m: number };
    insertWord(getDb(), word, Number(maxOrderRow.m) + 1);
    repo.recalcSetWordCount(word.setId);
  },

  updateWord(word: VocabularyEntry): void {
    getDb()
      .prepare(`
        UPDATE vocabulary_words SET
          english_word = ?,
          pronunciation = ?,
          uzbek_translation = ?,
          verification_status = ?,
          source_json = ?
        WHERE id = ?
      `)
      .run(
        word.englishWord,
        word.pronunciation ?? null,
        word.uzbekTranslation,
        word.verificationStatus,
        JSON.stringify(word.source),
        word.id
      );
  },

  deleteWord(id: string): void {
    const existing = repo.getWordById(id);
    if (!existing) return;
    getDb().prepare('DELETE FROM vocabulary_words WHERE id = ?').run(id);
    repo.recalcSetWordCount(existing.setId);
  },

  getWordProgressMap(userId: string): Record<string, StudentWordProgress> {
    const rows = getDb()
      .prepare('SELECT * FROM word_progress WHERE user_id = ?')
      .all(userId) as Array<Record<string, unknown>>;
    const out: Record<string, StudentWordProgress> = {};
    for (const r of rows) {
      const p = mapProgressRow(r);
      out[p.wordId] = p;
    }
    return out;
  },

  getWordProgress(userId: string, wordId: string): StudentWordProgress | null {
    const row = getDb()
      .prepare('SELECT * FROM word_progress WHERE user_id = ? AND word_id = ?')
      .get(userId, wordId) as Record<string, unknown> | undefined;
    return row ? mapProgressRow(row) : null;
  },

  upsertWordProgress(p: StudentWordProgress): void {
    getDb()
      .prepare(`
        INSERT INTO word_progress
          (user_id, word_id, status, correct_count, incorrect_count, attempt_count, consecutive_correct, average_response_time_ms, last_reviewed_at, next_review_at, ease_factor, interval_days, is_favorite)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, word_id) DO UPDATE SET
          status = excluded.status,
          correct_count = excluded.correct_count,
          incorrect_count = excluded.incorrect_count,
          attempt_count = excluded.attempt_count,
          consecutive_correct = excluded.consecutive_correct,
          average_response_time_ms = excluded.average_response_time_ms,
          last_reviewed_at = excluded.last_reviewed_at,
          next_review_at = excluded.next_review_at,
          ease_factor = excluded.ease_factor,
          interval_days = excluded.interval_days,
          is_favorite = excluded.is_favorite
      `)
      .run(
        p.userId,
        p.wordId,
        p.status,
        p.correctCount,
        p.incorrectCount,
        p.attemptCount,
        p.consecutiveCorrect,
        p.averageResponseTimeMs,
        p.lastReviewedAt,
        p.nextReviewAt,
        p.easeFactor,
        p.intervalDays,
        p.isFavorite ? 1 : 0
      );
  },

  getGrammarProgressMap(userId: string): Record<string, GrammarProgressRecord> {
    const rows = getDb()
      .prepare('SELECT * FROM grammar_progress WHERE user_id = ?')
      .all(userId) as Array<Record<string, unknown>>;
    const out: Record<string, GrammarProgressRecord> = {};
    for (const r of rows) {
      const g = mapGrammarRow(r);
      out[g.tenseId] = g;
    }
    return out;
  },

  upsertGrammarProgress(userId: string, g: GrammarProgressRecord): void {
    getDb()
      .prepare(`
        INSERT INTO grammar_progress (user_id, tense_id, completed, best_accuracy, attempts, last_practiced_at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, tense_id) DO UPDATE SET
          completed = excluded.completed,
          best_accuracy = excluded.best_accuracy,
          attempts = excluded.attempts,
          last_practiced_at = excluded.last_practiced_at
      `)
      .run(userId, g.tenseId, g.completed ? 1 : 0, g.bestAccuracy, g.attempts, g.lastPracticedAt);
  },

  addActivity(activity: ActivityRecord): void {
    getDb()
      .prepare(`
        INSERT INTO activities (id, user_id, type, label_uz, label_en, xp_earned, accuracy, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        activity.id,
        activity.userId,
        activity.type,
        activity.labelUz,
        activity.labelEn,
        activity.xpEarned,
        activity.accuracy ?? null,
        activity.createdAt
      );
  },

  getRecentActivities(userId: string, limit = 15): ActivityRecord[] {
    const rows = getDb()
      .prepare('SELECT * FROM activities WHERE user_id = ? ORDER BY created_at DESC LIMIT ?')
      .all(userId, limit) as Array<Record<string, unknown>>;
    return rows.map(mapActivityRow);
  },

  countActivitiesForDatePrefix(datePrefix: string): number {
    const row = getDb()
      .prepare('SELECT COUNT(*) AS cnt FROM activities WHERE created_at LIKE ?')
      .get(`${datePrefix}%`) as { cnt: number };
    return Number(row.cnt);
  },

  getAssignments(): AssignmentRecord[] {
    const rows = getDb()
      .prepare('SELECT * FROM assignments ORDER BY created_at DESC')
      .all() as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      title: String(r.title),
      type: String(r.type) as AssignmentRecord['type'],
      targetId: String(r.target_id),
      descriptionUz: String(r.description_uz ?? ''),
      createdAt: String(r.created_at),
    }));
  },

  createAssignment(a: AssignmentRecord): void {
    getDb()
      .prepare(`
        INSERT INTO assignments (id, title, type, target_id, description_uz, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `)
      .run(a.id, a.title, a.type, a.targetId, a.descriptionUz, a.createdAt);
  },

  deleteAssignment(id: string): void {
    getDb().prepare('DELETE FROM assignments WHERE id = ?').run(id);
  },

  getChallenges(): ChallengeRecord[] {
    const rows = getDb()
      .prepare('SELECT * FROM challenges ORDER BY created_at DESC')
      .all() as Array<Record<string, unknown>>;
    return rows.map((r) => ({
      id: String(r.id),
      title: String(r.title),
      descriptionUz: String(r.description_uz ?? ''),
      targetType: String(r.target_type) as ChallengeRecord['targetType'],
      targetValue: Number(r.target_value),
      xpReward: Number(r.xp_reward),
      period: String(r.period) as ChallengeRecord['period'],
      createdAt: String(r.created_at),
    }));
  },

  createChallenge(c: ChallengeRecord): void {
    getDb()
      .prepare(`
        INSERT INTO challenges (id, title, description_uz, target_type, target_value, xp_reward, period, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(c.id, c.title, c.descriptionUz, c.targetType, c.targetValue, c.xpReward, c.period, c.createdAt);
  },

  getLeaderboardEnabled(): boolean {
    const row = getDb()
      .prepare(`SELECT value FROM settings WHERE key = 'leaderboard_enabled'`)
      .get() as { value: string } | undefined;
    return row ? row.value === 'true' : true;
  },

  setLeaderboardEnabled(enabled: boolean): void {
    getDb()
      .prepare(`INSERT OR REPLACE INTO settings (key, value) VALUES ('leaderboard_enabled', ?)`)
      .run(enabled ? 'true' : 'false');
  },

  getSummaryCounts(): { totalSets: number; totalEntries: number; uniqueWords: number } {
    const totalSets = Number(
      (getDb().prepare('SELECT COUNT(*) AS cnt FROM vocabulary_sets').get() as { cnt: number }).cnt
    );
    const totalEntries = Number(
      (getDb().prepare('SELECT COUNT(*) AS cnt FROM vocabulary_words').get() as { cnt: number }).cnt
    );
    const uniqueWords = Number(
      (
        getDb()
          .prepare('SELECT COUNT(DISTINCT LOWER(TRIM(english_word))) AS cnt FROM vocabulary_words')
          .get() as { cnt: number }
      ).cnt
    );
    return { totalSets, totalEntries, uniqueWords };
  },
};
