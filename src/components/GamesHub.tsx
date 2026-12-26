import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Clock,
  Flame,
  Keyboard,
  Layers,
  Link2,
  ListChecks,
  Map,
  RotateCcw,
  Shield,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { SENTENCE_COMPLETIONS, VERIFIED_RELATIONS } from '../data/verifiedRelations';
import { soundEngine, speakEnglish } from '../lib/audio';
import { getSpellingHint } from '../lib/srs';
import type {
  GameMode,
  LanguageCode,
  StudentWordProgress,
  VocabularyEntry,
  VocabularySet,
} from '../types/vocabverse';
import { DailyBossGame, MemoryChallengeGame, WordQuestGame } from './games/AdventureGames';
import {
  computeWordCoverage,
  getBatchCount,
  getUniqueVocabulary,
  pickBatchWords,
  shuffle,
  type SelectionMode,
} from './games/wordPicker';

interface GamesHubProps {
  language: LanguageCode;
  sets: VocabularySet[];
  words: VocabularyEntry[];
  wordProgress: Record<string, StudentWordProgress>;
  initialMode?: GameMode | null;
  initialSetId?: string;
  onWordReviewed: (wordId: string, isCorrect: boolean, responseTimeMs: number) => void;
  onSessionComplete: (
    mode: GameMode,
    total: number,
    correct: number,
    completedAllStages?: boolean
  ) => void;
}

const GAME_CARDS: Array<{
  id: GameMode;
  titleUz: string;
  titleEn: string;
  howUz: string;
  howEn: string;
  badgeUz: string;
  badgeEn: string;
  accentBg: string;
  accentText: string;
  icon: typeof Link2;
  featured?: boolean;
}> = [
  {
    id: 'word_quiz',
    titleUz: 'So‘z testi',
    titleEn: 'Word Quiz',
    howUz: '4 ta variantdan to‘g‘ri tarjimani tanlang. EN→UZ yoki UZ→EN rejimida.',
    howEn: 'Pick the right translation from 4 options in EN→UZ or UZ→EN mode.',
    badgeUz: 'Barcha so‘zlar',
    badgeEn: 'All words',
    accentBg: 'bg-[#0EA5E9]/14',
    accentText: 'text-[#0284C7]',
    icon: ListChecks,
    featured: true,
  },
  {
    id: 'word_match',
    titleUz: 'Juftlash o‘yini',
    titleEn: 'Word Match',
    howUz: 'Inglizcha so‘zga mos o‘zbekcha tarjimani bosing va juftlang.',
    howEn: 'Pair each English word with its Uzbek translation.',
    badgeUz: 'Tezkor yodlash',
    badgeEn: 'Fast pairing',
    accentBg: 'bg-[#E26D93]/15',
    accentText: 'text-[#C84673]',
    icon: Link2,
    featured: true,
  },
  {
    id: 'active_recall',
    titleUz: 'Imlo va yozish',
    titleEn: 'Active Recall',
    howUz: 'O‘zbekcha so‘zni ko‘rib, inglizcha imlosini o‘zingiz yozing.',
    howEn: 'Type the exact English spelling from the Uzbek meaning.',
    badgeUz: 'Faol xotira',
    badgeEn: 'Spelling',
    accentBg: 'bg-[#10B981]/14',
    accentText: 'text-[#059669]',
    icon: Keyboard,
  },
  {
    id: 'memory_challenge',
    titleUz: 'Xotira sinovi',
    titleEn: 'Memory Cards',
    howUz: 'Kartalarni bir necha soniya eslab qoling, so‘ng yashirilganda yozing.',
    howEn: 'Memorize cards briefly, then recall each word from memory.',
    badgeUz: 'Diqqat',
    badgeEn: 'Recall',
    accentBg: 'bg-[#7C6CF0]/14',
    accentText: 'text-[#6252D6]',
    icon: Brain,
  },
  {
    id: 'word_quest',
    titleUz: 'So‘z sarguzashti',
    titleEn: 'Word Quest',
    howUz: '5 bosqichli yo‘ldan o‘ting: tarjima, imlo, sinonim, gap va xazina.',
    howEn: 'Unlock 5 fun stages to open the final treasure chest.',
    badgeUz: '5 bosqich',
    badgeEn: '5 stages',
    accentBg: 'bg-[#F59E0B]/15',
    accentText: 'text-[#D97706]',
    icon: Map,
  },
  {
    id: 'synonym_antonym',
    titleUz: 'Sinonim · Antonim',
    titleEn: 'Synonyms & Antonyms',
    howUz: 'Ikki so‘z ma’nodoshmi, zid ma’nolimi yoki bog‘liq emasmi — toping.',
    howEn: 'Identify synonym, antonym, or unrelated word pairs.',
    badgeUz: 'Ma’no',
    badgeEn: 'Meaning',
    accentBg: 'bg-[#EC4899]/14',
    accentText: 'text-[#BE185D]',
    icon: Sparkles,
  },
  {
    id: 'sentence_completion',
    titleUz: 'Gapni to‘ldirish',
    titleEn: 'Sentence Builder',
    howUz: 'Bo‘sh qoldirilgan joyga gap mazmuniga mos so‘zni tanlang.',
    howEn: 'Choose the right word to complete natural sentences.',
    badgeUz: 'Kontekst',
    badgeEn: 'Context',
    accentBg: 'bg-[#3B82F6]/14',
    accentText: 'text-[#2563EB]',
    icon: BookOpen,
  },
  {
    id: 'daily_boss',
    titleUz: 'Kunlik sinov',
    titleEn: 'Daily Challenge',
    howUz: 'Tarjima, imlo, sinonim, gap va grammatikadan 10 talik aralash test.',
    howEn: '10-question mixed challenge combining vocabulary and grammar.',
    badgeUz: 'Aralash test',
    badgeEn: 'Mixed',
    accentBg: 'bg-[#E14D6A]/14',
    accentText: 'text-[#C22F4D]',
    icon: Shield,
  },
];

/* ---------------- GAME 1: WORD QUIZ (Covers ALL 831+ words) ---------------- */
function WordQuizGame({
  language,
  words,
  progressMap,
  setId,
  selectionMode,
  batchIndex,
  batchSize,
  onAdvanceBatch,
  onWordReviewed,
  onSessionComplete,
  onExit,
}: {
  language: LanguageCode;
  words: VocabularyEntry[];
  progressMap: Record<string, StudentWordProgress>;
  setId: string;
  selectionMode: SelectionMode;
  batchIndex: number;
  batchSize: number;
  onAdvanceBatch: () => void;
  onWordReviewed: (wordId: string, isCorrect: boolean, ms: number) => void;
  onSessionComplete: (mode: GameMode, total: number, correct: number) => void;
  onExit: () => void;
}) {
  const uz = language === 'uz';
  const [direction, setDirection] = useState<'en_to_uz' | 'uz_to_en'>('en_to_uz');
  const [roundSeed, setRoundSeed] = useState(0);

  const deck = useMemo(
    () =>
      pickBatchWords(words, progressMap, {
        setId,
        batchSize,
        batchIndex: batchIndex + roundSeed,
        mode: selectionMode,
      }),
    [words, progressMap, setId, batchSize, batchIndex, roundSeed, selectionMode]
  );

  const allUnique = useMemo(() => getUniqueVocabulary(words), [words]);

  const questions = useMemo(
    () =>
      deck.map((target) => {
        const distractors = shuffle(
          allUnique.filter(
            (w) =>
              w.id !== target.id &&
              w.uzbekTranslation.toLowerCase() !== target.uzbekTranslation.toLowerCase()
          )
        ).slice(0, 3);
        return {
          word: target,
          options: shuffle([target, ...distractors]),
        };
      }),
    [deck, allUnique]
  );

  const [idx, setIdx] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const [combo, setCombo] = useState(0);
  const [done, setDone] = useState(false);

  const cur = questions[idx];

  useEffect(() => {
    if (!cur || done || direction !== 'en_to_uz') return;
    speakEnglish(cur.word.englishWord);
  }, [cur, done, direction]);

  const handleChoose = (optId: string) => {
    if (selectedId || !cur) return;
    setSelectedId(optId);
    const ok = optId === cur.word.id;
    if (ok) {
      soundEngine.playCorrect();
      setCorrect((c) => c + 1);
      setCombo((c) => c + 1);
      if (direction === 'uz_to_en') speakEnglish(cur.word.englishWord);
    } else {
      soundEngine.playWrong();
      setCombo(0);
    }
    onWordReviewed(cur.word.id, ok, 1800);
  };

  const handleNext = () => {
    setSelectedId(null);
    if (idx + 1 < questions.length) {
      setIdx((i) => i + 1);
    } else {
      setDone(true);
      soundEngine.playLevelUp();
      onSessionComplete('word_quiz', questions.length, correct);
    }
  };

  const playNextBatch = () => {
    onAdvanceBatch();
    setRoundSeed((s) => s + 1);
    setIdx(0);
    setSelectedId(null);
    setCorrect(0);
    setCombo(0);
    setDone(false);
  };

  const pct = Math.round(((idx + (selectedId ? 1 : 0)) / Math.max(1, questions.length)) * 100);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onExit}
          className="smooth-ease inline-flex items-center gap-2 rounded-full bg-white/60 px-4 py-2 text-sm font-medium text-[#4C5D78] hover:bg-white hover:text-[#0F1B2E]"
        >
          <ArrowLeft className="h-4 w-4" />
          {uz ? 'O‘yinlarga qaytish' : 'Back to games'}
        </button>

        <div className="flex items-center gap-2">
          <div className="flex rounded-full bg-white/65 p-1">
            {(
              [
                { id: 'en_to_uz', label: 'EN → UZ' },
                { id: 'uz_to_en', label: 'UZ → EN' },
              ] as const
            ).map((d) => (
              <button
                key={d.id}
                onClick={() => {
                  setDirection(d.id);
                  setSelectedId(null);
                }}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  direction === d.id
                    ? 'bg-[#0F1B2E] text-white'
                    : 'text-[#4C5D78] hover:text-[#0F1B2E]'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
          {combo >= 2 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F59E0B]/15 px-3 py-1.5 text-xs font-bold text-[#B45309] tabular-nums">
              <Flame className="h-3.5 w-3.5" /> {combo}x
            </span>
          )}
          <span className="rounded-full bg-white/65 px-3 py-1.5 text-xs font-semibold text-[#4C5D78] tabular-nums">
            {idx + 1} / {questions.length}
          </span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-white/65">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#0EA5E9] to-[#E26D93] transition-all duration-300"
          style={{ width: `${done ? 100 : pct}%` }}
        />
      </div>

      <div className="glass-panel rounded-3xl p-7 sm:p-9">
        {done ? (
          <div className="py-5 text-center">
            <p className="text-5xl font-extrabold text-[#10B981] tabular-nums">
              {Math.round((correct / Math.max(1, questions.length)) * 100)}%
            </p>
            <p className="mt-2 text-sm text-[#4C5D78] tabular-nums">
              {uz
                ? `${correct} / ${questions.length} ta so‘zni to‘g‘ri topdingiz.`
                : `You answered ${correct} of ${questions.length} correctly.`}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button
                onClick={playNextBatch}
                className="smooth-ease inline-flex items-center gap-2 rounded-full bg-[#0F1B2E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
              >
                <RotateCcw className="h-4 w-4" />
                {selectionMode === 'sequential'
                  ? uz
                    ? 'Keyingi qismni boshlash →'
                    : 'Next batch →'
                  : uz
                    ? 'Keyingi yangi so‘zlar →'
                    : 'Next new words →'}
              </button>
              <button
                onClick={onExit}
                className="pill-action smooth-ease rounded-full px-6 py-3 text-sm font-semibold"
              >
                {uz ? 'O‘yinlar ro‘yxati' : 'All games'}
              </button>
            </div>
          </div>
        ) : cur ? (
          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold text-[#0284C7]">
                {direction === 'en_to_uz'
                  ? uz
                    ? 'To‘g‘ri o‘zbekcha tarjimani tanlang'
                    : 'Select the Uzbek translation'
                  : uz
                    ? 'To‘g‘ri inglizcha so‘zni tanlang'
                    : 'Select the English word'}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <h2 className="text-3xl font-bold tracking-tight text-[#0F1B2E] sm:text-4xl">
                  {direction === 'en_to_uz' ? cur.word.englishWord : cur.word.uzbekTranslation}
                </h2>
                {direction === 'en_to_uz' && (
                  <button
                    type="button"
                    onClick={() => speakEnglish(cur.word.englishWord)}
                    className="smooth-ease rounded-full bg-[#0EA5E9]/14 p-2.5 text-[#0284C7] hover:bg-[#0EA5E9]/22"
                    aria-label="Listen"
                  >
                    <Volume2 className="h-5 w-5" />
                  </button>
                )}
              </div>

              {direction === 'en_to_uz' && cur.word.pronunciation && (
                <p className="mt-1.5 font-mono text-xs text-[#6E809B]">
                  {cur.word.pronunciation}
                </p>
              )}
              <p className="mt-1 text-[11px] text-[#6E809B]">
                {cur.word.source.sourceImageFilename}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {cur.options.map((opt) => {
                const isRight = opt.id === cur.word.id;
                const isChosen = selectedId === opt.id;
                let cls =
                  'border-white/90 bg-white/75 text-[#0F1B2E] hover:bg-white hover:border-[#0EA5E9]/50 hover:-translate-y-0.5';
                if (selectedId) {
                  if (isRight) cls = 'border-[#10B981] bg-[#10B981]/14 text-[#047857]';
                  else if (isChosen) cls = 'border-[#E14D6A] bg-[#E14D6A]/12 text-[#9F1239]';
                  else cls = 'border-white/60 bg-white/45 text-[#6E809B]';
                }
                return (
                  <button
                    key={opt.id}
                    disabled={Boolean(selectedId)}
                    onClick={() => handleChoose(opt.id)}
                    className={`smooth-ease flex items-center justify-between gap-2 rounded-2xl border p-4 text-left text-sm font-semibold shadow-sm ${cls}`}
                  >
                    <span>{direction === 'en_to_uz' ? opt.uzbekTranslation : opt.englishWord}</span>
                    {selectedId && isRight && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                    {selectedId && isChosen && !isRight && <XCircle className="h-4 w-4 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {selectedId && (
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/85 bg-white/80 p-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => speakEnglish(cur.word.englishWord)}
                    className="rounded-full bg-[#0EA5E9]/14 p-2 text-[#0284C7]"
                    aria-label="Pronounce"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                  <p className="text-sm font-medium text-[#0F1B2E]">
                    <strong>{cur.word.englishWord}</strong> = {cur.word.uzbekTranslation}
                    {cur.word.pronunciation ? (
                      <span className="ml-2 font-mono text-xs text-[#6E809B]">
                        ({cur.word.pronunciation})
                      </span>
                    ) : null}
                  </p>
                </div>
                <button
                  onClick={handleNext}
                  className="smooth-ease shrink-0 whitespace-nowrap rounded-full bg-[#0F1B2E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
                >
                  {idx + 1 < questions.length
                    ? uz
                      ? 'Keyingisi →'
                      : 'Next →'
                    : uz
                      ? 'Natija'
                      : 'Finish'}
                </button>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ---------------- GAME 2: WORD MATCH ---------------- */
function WordMatchGame({
  language,
  words,
  progressMap,
  setId,
  selectionMode,
  batchIndex,
  onAdvanceBatch,
  onWordReviewed,
  onSessionComplete,
  onExit,
}: {
  language: LanguageCode;
  words: VocabularyEntry[];
  progressMap: Record<string, StudentWordProgress>;
  setId: string;
  selectionMode: SelectionMode;
  batchIndex: number;
  onAdvanceBatch: () => void;
  onWordReviewed: (wordId: string, isCorrect: boolean, ms: number) => void;
  onSessionComplete: (mode: GameMode, total: number, correct: number) => void;
  onExit: () => void;
}) {
  const uz = language === 'uz';
  const [timedMode, setTimedMode] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [round, setRound] = useState(0);

  const pairs = useMemo(
    () =>
      pickBatchWords(words, progressMap, {
        setId,
        batchSize: 6,
        batchIndex: batchIndex + round,
        mode: selectionMode,
      }),
    [words, progressMap, setId, batchIndex, round, selectionMode]
  );
  const shuffledUz = useMemo(() => shuffle(pairs), [pairs]);

  const [selectedEn, setSelectedEn] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [flashWrong, setFlashWrong] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!timedMode || done) return;
    if (timeLeft <= 0) {
      setDone(true);
      onSessionComplete('word_match', pairs.length, matchedIds.length);
      return;
    }
    const t = window.setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [timedMode, timeLeft, done, pairs.length, matchedIds.length, onSessionComplete]);

  const handleMatchAttempt = (uzWordId: string) => {
    if (!selectedEn || matchedIds.includes(uzWordId)) return;
    if (selectedEn === uzWordId) {
      soundEngine.playCorrect();
      const next = [...matchedIds, uzWordId];
      setMatchedIds(next);
      setSelectedEn(null);
      onWordReviewed(uzWordId, true, 1800);
      if (next.length === pairs.length) {
        soundEngine.playLevelUp();
        setDone(true);
        const score = Math.max(0, pairs.length - Math.min(mistakes, pairs.length - 1));
        onSessionComplete('word_match', pairs.length, mistakes === 0 ? pairs.length : score);
      }
    } else {
      soundEngine.playWrong();
      setMistakes((m) => m + 1);
      setFlashWrong(uzWordId);
      onWordReviewed(selectedEn, false, 2400);
      window.setTimeout(() => setFlashWrong(null), 400);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onExit}
          className="smooth-ease inline-flex items-center gap-2 rounded-full bg-white/60 px-4 py-2 text-sm font-medium text-[#4C5D78] hover:bg-white hover:text-[#0F1B2E]"
        >
          <ArrowLeft className="h-4 w-4" />
          {uz ? 'O‘yinlarga qaytish' : 'Back to games'}
        </button>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              setTimedMode((m) => !m);
              setTimeLeft(60);
            }}
            className={`smooth-ease inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
              timedMode
                ? 'border-[#0EA5E9] bg-[#0EA5E9]/14 text-[#0284C7]'
                : 'border-white/80 bg-white/60 text-[#4C5D78]'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            {timedMode ? `${timeLeft}s` : uz ? 'Vaqt rejimi' : 'Timed mode'}
          </button>
          <span className="rounded-full bg-white/65 px-3 py-1.5 text-xs font-semibold text-[#4C5D78] tabular-nums">
            {matchedIds.length} / {pairs.length}
          </span>
        </div>
      </div>

      <div className="glass-panel rounded-3xl p-6 sm:p-8">
        {done ? (
          <div className="py-6 text-center">
            <p className="text-5xl font-extrabold text-[#10B981] tabular-nums">
              {matchedIds.length} / {pairs.length}
            </p>
            <p className="mt-2 text-sm text-[#4C5D78]">
              {mistakes === 0
                ? uz
                  ? 'Mukammal natija! Birorta ham xato qilmadingiz.'
                  : 'Perfect match! Zero mistakes.'
                : uz
                  ? `Xatolar soni: ${mistakes}. Yaxshi mashq!`
                  : `Mistakes: ${mistakes}. Great practice!`}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button
                onClick={() => {
                  onAdvanceBatch();
                  setRound((r) => r + 1);
                  setMatchedIds([]);
                  setMistakes(0);
                  setSelectedEn(null);
                  setTimeLeft(60);
                  setDone(false);
                }}
                className="smooth-ease rounded-full bg-[#0F1B2E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
              >
                {uz ? 'Keyingi juftliklar →' : 'Next pairs →'}
              </button>
              <button
                onClick={onExit}
                className="pill-action smooth-ease rounded-full px-6 py-3 text-sm font-semibold"
              >
                {uz ? 'O‘yinlar ro‘yxati' : 'All games'}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs font-medium text-[#6E809B]">
              {uz
                ? 'Chapdan inglizcha so‘zni bosing, so‘ng o‘ngdan mos tarjimani tanlang.'
                : 'Tap an English word on the left, then its Uzbek match on the right.'}
            </p>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#6E809B]">
                  {uz ? 'Inglizcha' : 'English'}
                </p>
                {pairs.map((w) => {
                  const matched = matchedIds.includes(w.id);
                  const selected = selectedEn === w.id;
                  return (
                    <button
                      key={w.id}
                      disabled={matched}
                      onClick={() => {
                        setSelectedEn(w.id);
                        speakEnglish(w.englishWord);
                      }}
                      className={`smooth-ease flex w-full items-center justify-between rounded-2xl border px-4 py-3.5 text-left text-sm font-semibold ${
                        matched
                          ? 'border-[#10B981]/35 bg-[#10B981]/12 text-[#059669] opacity-70'
                          : selected
                            ? 'border-[#0EA5E9] bg-[#0EA5E9]/14 text-[#0F1B2E] shadow-sm'
                            : 'border-white/90 bg-white/80 text-[#0F1B2E] hover:bg-white hover:border-[#0EA5E9]/40'
                      }`}
                    >
                      <span>{w.englishWord}</span>
                      {matched && <CheckCircle2 className="h-4 w-4" />}
                    </button>
                  );
                })}
              </div>
              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#6E809B]">
                  {uz ? 'O‘zbekcha tarjima' : 'Uzbek'}
                </p>
                {shuffledUz.map((w) => {
                  const matched = matchedIds.includes(w.id);
                  const wrong = flashWrong === w.id;
                  return (
                    <button
                      key={w.id}
                      disabled={matched}
                      onClick={() => handleMatchAttempt(w.id)}
                      className={`smooth-ease flex w-full items-center justify-between rounded-2xl border px-4 py-3.5 text-left text-sm font-medium ${
                        matched
                          ? 'border-[#10B981]/35 bg-[#10B981]/12 text-[#059669] opacity-70'
                          : wrong
                            ? 'border-[#E14D6A] bg-[#E14D6A]/14 text-[#9F1239]'
                            : 'border-white/90 bg-white/80 text-[#0F1B2E] hover:bg-white hover:border-[#E26D93]/50'
                      }`}
                    >
                      <span>{w.uzbekTranslation}</span>
                      {wrong && <XCircle className="h-4 w-4" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- GAME 3: SYNONYM OR ANTONYM ---------------- */
function SynonymAntonymGame({
  language,
  onSessionComplete,
  onExit,
}: {
  language: LanguageCode;
  onSessionComplete: (mode: GameMode, total: number, correct: number) => void;
  onExit: () => void;
}) {
  const uz = language === 'uz';
  const [round, setRound] = useState(0);
  const items = useMemo(() => shuffle(VERIFIED_RELATIONS).slice(0, 8), [round]);
  const [idx, setIdx] = useState(0);
  const [choice, setChoice] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);

  const cur = items[idx];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={onExit}
          className="smooth-ease inline-flex items-center gap-2 rounded-full bg-white/60 px-4 py-2 text-sm font-medium text-[#4C5D78] hover:bg-white hover:text-[#0F1B2E]"
        >
          <ArrowLeft className="h-4 w-4" />
          {uz ? 'O‘yinlarga qaytish' : 'Back to games'}
        </button>
        <span className="rounded-full bg-white/65 px-3 py-1.5 text-xs font-semibold text-[#4C5D78] tabular-nums">
          {idx + 1} / {items.length}
        </span>
      </div>

      <div className="glass-panel rounded-3xl p-7 sm:p-9">
        {done ? (
          <div className="py-6 text-center">
            <p className="text-5xl font-extrabold text-[#10B981] tabular-nums">
              {Math.round((correct / items.length) * 100)}%
            </p>
            <p className="mt-2 text-sm text-[#4C5D78]">
              {correct} / {items.length} {uz ? 'to‘g‘ri javob' : 'correct'}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button
                onClick={() => {
                  setRound((r) => r + 1);
                  setIdx(0);
                  setChoice(null);
                  setCorrect(0);
                  setDone(false);
                }}
                className="smooth-ease rounded-full bg-[#0F1B2E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
              >
                {uz ? 'Yana o‘ynash' : 'Play again'}
              </button>
              <button
                onClick={onExit}
                className="pill-action smooth-ease rounded-full px-6 py-3 text-sm font-semibold"
              >
                {uz ? 'Yakunlash' : 'Done'}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <p className="text-sm text-[#4C5D78]">
              {uz
                ? 'Ushbu ikki so‘z o‘zaro qanday munosabatda?'
                : 'How are these two verified words related?'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-6 rounded-2xl border border-white/85 bg-white/65 py-9 text-2xl font-bold text-[#0F1B2E] sm:text-3xl">
              <span>{cur.wordA}</span>
              <span className="text-[#E26D93]">↔</span>
              <span>{cur.wordB}</span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {(['synonym', 'antonym', 'neither'] as const).map((opt) => {
                const isRight = opt === cur.relation;
                const isChosen = choice === opt;
                let cls =
                  'border-white/90 bg-white/75 text-[#0F1B2E] hover:bg-white hover:border-[#E26D93]/50';
                if (choice) {
                  if (isRight) cls = 'border-[#10B981] bg-[#10B981]/14 text-[#047857]';
                  else if (isChosen) cls = 'border-[#E14D6A] bg-[#E14D6A]/12 text-[#9F1239]';
                  else cls = 'border-white/60 bg-white/45 text-[#6E809B]';
                }
                return (
                  <button
                    key={opt}
                    disabled={Boolean(choice)}
                    onClick={() => {
                      setChoice(opt);
                      if (isRight) {
                        soundEngine.playCorrect();
                        setCorrect((c) => c + 1);
                      } else {
                        soundEngine.playWrong();
                      }
                    }}
                    className={`smooth-ease rounded-2xl border py-4 text-sm font-semibold ${cls}`}
                  >
                    {opt === 'synonym'
                      ? uz
                        ? 'Sinonim'
                        : 'Synonym'
                      : opt === 'antonym'
                        ? uz
                          ? 'Antonim'
                          : 'Antonym'
                        : uz
                          ? 'Hech biri'
                          : 'Neither'}
                  </button>
                );
              })}
            </div>

            {choice && (
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/85 bg-white/80 p-5 sm:flex-row sm:items-center">
                <p className="text-sm font-medium text-[#0F1B2E]">
                  {uz ? cur.explanationUz : cur.explanationEn}
                </p>
                <button
                  onClick={() => {
                    setChoice(null);
                    if (idx + 1 < items.length) setIdx((i) => i + 1);
                    else {
                      soundEngine.playLevelUp();
                      setDone(true);
                      onSessionComplete('synonym_antonym', items.length, correct);
                    }
                  }}
                  className="smooth-ease shrink-0 rounded-full bg-[#0F1B2E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
                >
                  {idx + 1 < items.length ? (uz ? 'Keyingisi →' : 'Next →') : uz ? 'Natija' : 'Finish'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- GAME 4: ACTIVE RECALL (Spelling) ---------------- */
function ActiveRecallGame({
  language,
  words,
  progressMap,
  setId,
  selectionMode,
  batchIndex,
  batchSize,
  onAdvanceBatch,
  onWordReviewed,
  onSessionComplete,
  onExit,
}: {
  language: LanguageCode;
  words: VocabularyEntry[];
  progressMap: Record<string, StudentWordProgress>;
  setId: string;
  selectionMode: SelectionMode;
  batchIndex: number;
  batchSize: number;
  onAdvanceBatch: () => void;
  onWordReviewed: (wordId: string, isCorrect: boolean, ms: number) => void;
  onSessionComplete: (mode: GameMode, total: number, correct: number) => void;
  onExit: () => void;
}) {
  const uz = language === 'uz';
  const [round, setRound] = useState(0);
  const deck = useMemo(
    () =>
      pickBatchWords(words, progressMap, {
        setId,
        batchSize,
        batchIndex: batchIndex + round,
        mode: selectionMode,
      }),
    [words, progressMap, setId, batchSize, batchIndex, round, selectionMode]
  );
  const [idx, setIdx] = useState(0);
  const [input, setInput] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);

  const cur = deck[idx];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={onExit}
          className="smooth-ease inline-flex items-center gap-2 rounded-full bg-white/60 px-4 py-2 text-sm font-medium text-[#4C5D78] hover:bg-white hover:text-[#0F1B2E]"
        >
          <ArrowLeft className="h-4 w-4" />
          {uz ? 'O‘yinlarga qaytish' : 'Back to games'}
        </button>
        <span className="rounded-full bg-white/65 px-3 py-1.5 text-xs font-semibold text-[#4C5D78] tabular-nums">
          {idx + 1} / {deck.length}
        </span>
      </div>

      <div className="glass-panel rounded-3xl p-7 sm:p-9">
        {done ? (
          <div className="py-6 text-center">
            <p className="text-5xl font-extrabold text-[#10B981] tabular-nums">
              {Math.round((correct / Math.max(1, deck.length)) * 100)}%
            </p>
            <p className="mt-2 text-sm text-[#4C5D78]">
              {correct} / {deck.length} {uz ? 'so‘z to‘g‘ri yozildi' : 'spelled accurately'}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button
                onClick={() => {
                  onAdvanceBatch();
                  setRound((r) => r + 1);
                  setIdx(0);
                  setInput('');
                  setFeedback(null);
                  setCorrect(0);
                  setDone(false);
                }}
                className="smooth-ease rounded-full bg-[#0F1B2E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
              >
                {uz ? 'Keyingi yangi so‘zlar →' : 'Next words →'}
              </button>
              <button
                onClick={onExit}
                className="pill-action smooth-ease rounded-full px-6 py-3 text-sm font-semibold"
              >
                {uz ? 'Yakunlash' : 'Done'}
              </button>
            </div>
          </div>
        ) : cur ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (feedback) return;
              const normalizedUser = input.trim().toLowerCase().replace(/\s+/g, ' ');
              const normalizedTarget = cur.englishWord.trim().toLowerCase().replace(/\s+/g, ' ');
              const ok = normalizedUser === normalizedTarget;
              setFeedback({
                ok,
                msg: ok
                  ? uz
                    ? `To‘g‘ri! ${cur.englishWord}`
                    : `Correct! ${cur.englishWord}`
                  : getSpellingHint(cur.englishWord, input),
              });
              if (ok) {
                soundEngine.playCorrect();
                setCorrect((c) => c + 1);
                speakEnglish(cur.englishWord);
              } else {
                soundEngine.playWrong();
              }
              onWordReviewed(cur.id, ok, 3200);
            }}
            className="space-y-5"
          >
            <p className="text-xs font-semibold text-[#059669]">
              {uz ? 'Inglizcha so‘zni yozing' : 'Type the English word'}
            </p>
            <h2 className="text-3xl font-bold text-[#0F1B2E]">{cur.uzbekTranslation}</h2>
            {cur.pronunciation && !feedback && (
              <p className="font-mono text-xs text-[#6E809B]">
                {uz ? 'Yordam (o‘qilishi):' : 'Pronunciation hint:'} {cur.pronunciation}
              </p>
            )}

            <input
              type="text"
              autoFocus
              value={input}
              disabled={Boolean(feedback)}
              onChange={(e) => setInput(e.target.value)}
              placeholder={uz ? 'Javobni shu yerga yozing...' : 'Type your answer...'}
              className="w-full rounded-2xl border border-white/90 bg-white/85 px-4 py-3.5 text-base text-[#0F1B2E] placeholder-[#8A9BB3] shadow-inner focus:border-[#0EA5E9] focus:outline-none"
            />

            {!feedback ? (
              <button
                type="submit"
                className="smooth-ease rounded-full bg-[#0F1B2E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
              >
                {uz ? 'Tekshirish' : 'Check spelling'}
              </button>
            ) : (
              <div
                className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center ${
                  feedback.ok
                    ? 'border-[#10B981]/30 bg-[#10B981]/10 text-[#065F46]'
                    : 'border-[#E14D6A]/30 bg-[#E14D6A]/10 text-[#9F1239]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => speakEnglish(cur.englishWord)}
                    className="rounded-full bg-white/75 p-2 text-[#0284C7]"
                    aria-label="Listen"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                  <p className="text-sm font-medium">{feedback.msg}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFeedback(null);
                    setInput('');
                    if (idx + 1 < deck.length) setIdx((i) => i + 1);
                    else {
                      soundEngine.playLevelUp();
                      setDone(true);
                      onSessionComplete('active_recall', deck.length, correct);
                    }
                  }}
                  className="smooth-ease shrink-0 rounded-full bg-[#0F1B2E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
                >
                  {idx + 1 < deck.length ? (uz ? 'Keyingisi →' : 'Next →') : uz ? 'Natija' : 'Finish'}
                </button>
              </div>
            )}
          </form>
        ) : null}
      </div>
    </div>
  );
}

/* ---------------- GAME 5: SENTENCE COMPLETION ---------------- */
function SentenceCompletionGame({
  language,
  onSessionComplete,
  onExit,
}: {
  language: LanguageCode;
  onSessionComplete: (mode: GameMode, total: number, correct: number) => void;
  onExit: () => void;
}) {
  const uz = language === 'uz';
  const [round, setRound] = useState(0);
  const items = useMemo(() => shuffle(SENTENCE_COMPLETIONS).slice(0, 8), [round]);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);
  const cur = items[idx];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={onExit}
          className="smooth-ease inline-flex items-center gap-2 rounded-full bg-white/60 px-4 py-2 text-sm font-medium text-[#4C5D78] hover:bg-white hover:text-[#0F1B2E]"
        >
          <ArrowLeft className="h-4 w-4" />
          {uz ? 'O‘yinlarga qaytish' : 'Back to games'}
        </button>
        <span className="rounded-full bg-white/65 px-3 py-1.5 text-xs font-semibold text-[#4C5D78] tabular-nums">
          {idx + 1} / {items.length}
        </span>
      </div>

      <div className="glass-panel rounded-3xl p-7 sm:p-9">
        {done ? (
          <div className="py-6 text-center">
            <p className="text-5xl font-extrabold text-[#10B981] tabular-nums">
              {Math.round((correct / items.length) * 100)}%
            </p>
            <p className="mt-2 text-sm text-[#4C5D78]">
              {correct} / {items.length} {uz ? 'to‘g‘ri tanlandi' : 'correct'}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button
                onClick={() => {
                  setRound((r) => r + 1);
                  setIdx(0);
                  setSelected(null);
                  setCorrect(0);
                  setDone(false);
                }}
                className="smooth-ease rounded-full bg-[#0F1B2E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
              >
                {uz ? 'Yana o‘ynash' : 'Play again'}
              </button>
              <button
                onClick={onExit}
                className="pill-action smooth-ease rounded-full px-6 py-3 text-sm font-semibold"
              >
                {uz ? 'Yakunlash' : 'Done'}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <p className="text-xs font-semibold text-[#2563EB]">
              {uz ? 'Bo‘sh joyga mos so‘zni tanlang' : 'Select the missing word'}
            </p>
            <h2 className="text-2xl font-bold leading-snug text-[#0F1B2E]">{cur.sentence}</h2>
            <div className="grid grid-cols-2 gap-3">
              {cur.options.map((opt) => {
                const isRight = opt === cur.correctAnswer;
                const isChosen = selected === opt;
                let cls =
                  'border-white/90 bg-white/75 text-[#0F1B2E] hover:bg-white hover:border-[#0EA5E9]/50';
                if (selected) {
                  if (isRight) cls = 'border-[#10B981] bg-[#10B981]/14 text-[#047857]';
                  else if (isChosen) cls = 'border-[#E14D6A] bg-[#E14D6A]/12 text-[#9F1239]';
                  else cls = 'border-white/60 bg-white/45 text-[#6E809B]';
                }
                return (
                  <button
                    key={opt}
                    disabled={Boolean(selected)}
                    onClick={() => {
                      setSelected(opt);
                      if (isRight) {
                        soundEngine.playCorrect();
                        setCorrect((c) => c + 1);
                      } else {
                        soundEngine.playWrong();
                      }
                    }}
                    className={`smooth-ease rounded-2xl border p-4 text-sm font-semibold ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {selected && (
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/85 bg-white/80 p-5 sm:flex-row sm:items-center">
                <p className="text-sm font-medium text-[#0F1B2E]">
                  {uz ? cur.explanationUz : cur.explanationEn}
                </p>
                <button
                  onClick={() => {
                    setSelected(null);
                    if (idx + 1 < items.length) setIdx((i) => i + 1);
                    else {
                      soundEngine.playLevelUp();
                      setDone(true);
                      onSessionComplete('sentence_completion', items.length, correct);
                    }
                  }}
                  className="smooth-ease shrink-0 rounded-full bg-[#0F1B2E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
                >
                  {idx + 1 < items.length ? (uz ? 'Keyingisi →' : 'Next →') : uz ? 'Natija' : 'Finish'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- MAIN GAMES HUB (DEFAULT HOME SCREEN) ---------------- */
export function GamesHub({
  language,
  sets,
  words,
  wordProgress,
  initialMode,
  initialSetId,
  onWordReviewed,
  onSessionComplete,
}: GamesHubProps) {
  const uz = language === 'uz';
  const [activeMode, setActiveMode] = useState<GameMode | null>(initialMode ?? null);
  const [selectedSetId, setSelectedSetId] = useState<string>(initialSetId || 'all');
  const [selectionMode, setSelectionMode] = useState<SelectionMode>('smart');
  const [batchSize, setBatchSize] = useState<number>(10);
  const [batchIndex, setBatchIndex] = useState<number>(0);

  useEffect(() => {
    setActiveMode(initialMode ?? null);
  }, [initialMode]);

  useEffect(() => {
    if (initialSetId) setSelectedSetId(initialSetId);
  }, [initialSetId]);

  const coverage = useMemo(
    () => computeWordCoverage(words, wordProgress, selectedSetId),
    [words, wordProgress, selectedSetId]
  );

  const globalCoverage = useMemo(
    () => computeWordCoverage(words, wordProgress, 'all'),
    [words, wordProgress]
  );

  const totalBatches = getBatchCount(coverage.totalUnique, batchSize);
  const safeBatchIndex = Math.min(batchIndex, Math.max(0, totalBatches - 1));

  const handleAdvanceBatch = () => {
    setBatchIndex((b) => (b + 1) % totalBatches);
  };

  if (activeMode) {
    return (
      <div className="px-5 py-8 sm:px-8">
        {activeMode === 'word_quiz' && (
          <WordQuizGame
            language={language}
            words={words}
            progressMap={wordProgress}
            setId={selectedSetId}
            selectionMode={selectionMode}
            batchIndex={safeBatchIndex}
            batchSize={batchSize}
            onAdvanceBatch={handleAdvanceBatch}
            onWordReviewed={onWordReviewed}
            onSessionComplete={onSessionComplete}
            onExit={() => setActiveMode(null)}
          />
        )}
        {activeMode === 'word_match' && (
          <WordMatchGame
            language={language}
            words={words}
            progressMap={wordProgress}
            setId={selectedSetId}
            selectionMode={selectionMode}
            batchIndex={safeBatchIndex}
            onAdvanceBatch={handleAdvanceBatch}
            onWordReviewed={onWordReviewed}
            onSessionComplete={onSessionComplete}
            onExit={() => setActiveMode(null)}
          />
        )}
        {activeMode === 'synonym_antonym' && (
          <SynonymAntonymGame
            language={language}
            onSessionComplete={onSessionComplete}
            onExit={() => setActiveMode(null)}
          />
        )}
        {activeMode === 'active_recall' && (
          <ActiveRecallGame
            language={language}
            words={words}
            progressMap={wordProgress}
            setId={selectedSetId}
            selectionMode={selectionMode}
            batchIndex={safeBatchIndex}
            batchSize={batchSize}
            onAdvanceBatch={handleAdvanceBatch}
            onWordReviewed={onWordReviewed}
            onSessionComplete={onSessionComplete}
            onExit={() => setActiveMode(null)}
          />
        )}
        {activeMode === 'sentence_completion' && (
          <SentenceCompletionGame
            language={language}
            onSessionComplete={onSessionComplete}
            onExit={() => setActiveMode(null)}
          />
        )}
        {activeMode === 'word_quest' && (
          <WordQuestGame
            language={language}
            words={words}
            progressMap={wordProgress}
            setId={selectedSetId}
            selectionMode={selectionMode}
            batchIndex={safeBatchIndex}
            onAdvanceBatch={handleAdvanceBatch}
            onWordReviewed={onWordReviewed}
            onSessionComplete={onSessionComplete}
            onExit={() => setActiveMode(null)}
          />
        )}
        {activeMode === 'memory_challenge' && (
          <MemoryChallengeGame
            language={language}
            words={words}
            progressMap={wordProgress}
            setId={selectedSetId}
            selectionMode={selectionMode}
            batchIndex={safeBatchIndex}
            batchSize={batchSize}
            onAdvanceBatch={handleAdvanceBatch}
            onWordReviewed={onWordReviewed}
            onSessionComplete={onSessionComplete}
            onExit={() => setActiveMode(null)}
          />
        )}
        {activeMode === 'daily_boss' && (
          <DailyBossGame
            language={language}
            words={words}
            progressMap={wordProgress}
            setId={selectedSetId}
            selectionMode={selectionMode}
            batchIndex={safeBatchIndex}
            onAdvanceBatch={handleAdvanceBatch}
            onWordReviewed={onWordReviewed}
            onSessionComplete={onSessionComplete}
            onExit={() => setActiveMode(null)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-10 px-5 pb-16 pt-8 sm:px-8 sm:pt-12">
      {/* Airy frosted hero inspired by sunlit daylight reference style */}
      <section className="mx-auto max-w-3xl space-y-5 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/85 bg-white/60 px-4 py-1.5 text-xs font-semibold text-[#4C5D78] shadow-sm backdrop-blur-md">
          <Layers className="h-3.5 w-3.5 text-[#E26D93]" />
          <span className="tabular-nums">
            {uz
              ? `${sets.length} ta to‘plam · ${globalCoverage.totalUnique} ta noyob so‘z · ${globalCoverage.practiced} tasi boshlangan`
              : `${sets.length} sets · ${globalCoverage.totalUnique} unique words · ${globalCoverage.practiced} practiced`}
          </span>
        </div>

        <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-[#0F1B2E] sm:text-6xl">
          {uz ? (
            <>
              O‘yin <span className="text-[#0F1B2E]/40">orqali</span>
              <br />
              barcha so‘zlarni{' '}
              <span className="text-[#0F1B2E]/40">yodlang</span>
            </>
          ) : (
            <>
              Learn <span className="text-[#0F1B2E]/40">every word</span>
              <br />
              through <span className="text-[#0F1B2E]/40">calm play</span>
            </>
          )}
        </h1>

        <p className="mx-auto max-w-xl text-sm leading-relaxed text-[#4C5D78] sm:text-base">
          {uz
            ? 'Avtomatik tizim hali o‘ynalmagan so‘zlarni birinchi chiqaradi — yoki qismlarga bo‘lib, barcha 831 ta so‘zni ketma-ket o‘rganing.'
            : 'Play unpracticed words automatically or step through every single vocabulary batch sequentially.'}
        </p>

        {/* Primary frosted quick-launch bar (mirrors reference aesthetic) */}
        <div className="glass-nav mx-auto flex max-w-2xl flex-col items-stretch gap-2 rounded-3xl p-2 sm:flex-row sm:items-center sm:rounded-full">
          <select
            value={selectedSetId}
            onChange={(e) => {
              setSelectedSetId(e.target.value);
              setBatchIndex(0);
            }}
            className="flex-1 rounded-full bg-transparent px-4 py-2.5 text-sm font-medium text-[#0F1B2E] focus:outline-none"
          >
            <option value="all">
              {uz
                ? `Barcha 26 to‘plam (${globalCoverage.totalUnique} so‘z)`
                : `All 26 sets (${globalCoverage.totalUnique} words)`}
            </option>
            {sets.map((s) => (
              <option key={s.id} value={s.id}>
                {uz ? `${s.titleUz} (${s.wordCount})` : `${s.title} (${s.wordCount})`}
              </option>
            ))}
          </select>

          <button
            onClick={() => {
              soundEngine.playClick();
              setActiveMode('word_quiz');
            }}
            className="pill-action smooth-ease inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 py-2.5 text-sm font-bold"
          >
            <span>{uz ? 'Hozir boshlash' : 'Start playing'}</span>
            <ArrowRight className="h-4 w-4 text-[#0EA5E9]" />
          </button>
        </div>
      </section>

      {/* All-Words Coverage & Batch Selector Panel */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
              <span className="text-[#0F1B2E]">
                {selectedSetId === 'all'
                  ? uz
                    ? 'Umumiy so‘zlar qamrovi'
                    : 'All-words coverage'
                  : uz
                    ? 'Tanlangan to‘plam qamrovi'
                    : 'Selected set coverage'}
              </span>
              <span className="text-[#0284C7] tabular-nums">
                {coverage.practiced} / {coverage.totalUnique} ({coverage.coveragePct}%) ·{' '}
                {uz ? `Qolgani: ${coverage.remaining}` : `Left: ${coverage.remaining}`}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#0F1B2E]/8">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#E26D93] via-[#0EA5E9] to-[#10B981] transition-all duration-500"
                style={{ width: `${Math.max(coverage.practiced > 0 ? 3 : 0, coverage.coveragePct)}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex rounded-full border border-white/85 bg-white/65 p-1">
              <button
                onClick={() => setSelectionMode('smart')}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  selectionMode === 'smart'
                    ? 'bg-[#0F1B2E] text-white'
                    : 'text-[#4C5D78] hover:text-[#0F1B2E]'
                }`}
              >
                {uz ? 'Avto: yangi' : 'Smart new'}
              </button>
              <button
                onClick={() => setSelectionMode('sequential')}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  selectionMode === 'sequential'
                    ? 'bg-[#0F1B2E] text-white'
                    : 'text-[#4C5D78] hover:text-[#0F1B2E]'
                }`}
              >
                {uz ? 'Ketma-ket' : 'In order'}
              </button>
            </div>

            <select
              value={batchSize}
              onChange={(e) => {
                setBatchSize(Number(e.target.value));
                setBatchIndex(0);
              }}
              aria-label="Words per game"
              className="rounded-full border border-white/85 bg-white/75 px-3.5 py-2 text-xs font-semibold text-[#0F1B2E] focus:outline-none"
            >
              <option value={8}>{uz ? '8 so‘z' : '8 words'}</option>
              <option value={10}>{uz ? '10 so‘z' : '10 words'}</option>
              <option value={15}>{uz ? '15 so‘z' : '15 words'}</option>
              <option value={20}>{uz ? '20 so‘z' : '20 words'}</option>
            </select>

            {selectionMode === 'sequential' && (
              <select
                value={safeBatchIndex}
                onChange={(e) => setBatchIndex(Number(e.target.value))}
                aria-label="Select batch"
                className="rounded-full border border-white/85 bg-white/75 px-3.5 py-2 text-xs font-semibold text-[#0284C7] focus:outline-none"
              >
                {Array.from({ length: totalBatches }, (_, i) => {
                  const start = i * batchSize + 1;
                  const end = Math.min(coverage.totalUnique, (i + 1) * batchSize);
                  return (
                    <option key={i} value={i}>
                      {uz
                        ? `${i + 1}-qism (${start}–${end})`
                        : `Part ${i + 1} (${start}–${end})`}
                    </option>
                  );
                })}
              </select>
            )}
          </div>
        </div>
      </section>

      {/* 8 Crystal-Clear Game Cards */}
      <section className="space-y-4">
        <div className="flex items-end justify-between px-1">
          <div>
            <h2 className="text-xl font-bold text-[#0F1B2E]">
              {uz ? 'O‘yinni tanlang' : 'Choose a game'}
            </h2>
            <p className="text-xs text-[#6E809B]">
              {uz
                ? 'Har bir o‘yin tushunarli va barcha so‘zlaringiz bilan ishlaydi.'
                : 'Every game is beginner-friendly and linked to your full vocabulary.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {GAME_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                onClick={() => {
                  soundEngine.playClick();
                  setActiveMode(card.id);
                }}
                className={`glass-panel smooth-ease group flex flex-col items-start justify-between rounded-3xl p-6 text-left hover:-translate-y-1 hover:bg-white/90 hover:shadow-xl ${
                  card.featured ? 'ring-1 ring-[#0EA5E9]/20' : ''
                }`}
              >
                <div className="w-full">
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl ${card.accentBg} ${card.accentText}`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="rounded-full bg-white/75 px-2.5 py-1 text-[11px] font-semibold text-[#4C5D78]">
                      {uz ? card.badgeUz : card.badgeEn}
                    </span>
                  </div>

                  <h3 className="mt-5 text-lg font-bold text-[#0F1B2E]">
                    {uz ? card.titleUz : card.titleEn}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#4C5D78]">
                    {uz ? card.howUz : card.howEn}
                  </p>
                </div>

                <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-[#0284C7] transition-transform group-hover:translate-x-0.5">
                  {uz ? 'O‘ynash' : 'Play'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
