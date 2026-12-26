import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  RotateCcw,
  Shield,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { ALL_MIXED_GRAMMAR_EXERCISES } from '../../data/grammar';
import { SENTENCE_COMPLETIONS, VERIFIED_RELATIONS } from '../../data/verifiedRelations';
import { soundEngine, speakEnglish } from '../../lib/audio';
import { getSpellingHint } from '../../lib/srs';
import type {
  GameMode,
  LanguageCode,
  StudentWordProgress,
  VocabularyEntry,
} from '../../types/vocabverse';
import { pickBatchWords, shuffle, type SelectionMode } from './wordPicker';

interface GameProps {
  language: LanguageCode;
  words: VocabularyEntry[];
  progressMap: Record<string, StudentWordProgress>;
  setId?: string;
  selectionMode?: SelectionMode;
  batchIndex?: number;
  batchSize?: number;
  onAdvanceBatch?: () => void;
  onWordReviewed: (wordId: string, isCorrect: boolean, responseTimeMs: number) => void;
  onSessionComplete: (
    mode: GameMode,
    total: number,
    correct: number,
    completedAllStages?: boolean
  ) => void;
  onExit: () => void;
}

/* ---------------- GAME 6: WORD QUEST (5-Stage Adventure) ---------------- */
export function WordQuestGame({
  language,
  words,
  progressMap,
  setId,
  selectionMode = 'smart',
  batchIndex = 0,
  onAdvanceBatch,
  onWordReviewed,
  onSessionComplete,
  onExit,
}: GameProps) {
  const uz = language === 'uz';
  const [roundSeed, setRoundSeed] = useState(0);

  const stages = useMemo(() => {
    const qWords = pickBatchWords(words, progressMap, {
      setId,
      batchSize: 10,
      batchIndex: batchIndex + roundSeed,
      mode: selectionMode,
    });
    const fallbackPool = qWords.length >= 4 ? qWords : words.slice(0, 10);
    const w0 = fallbackPool[0];
    const w1 = fallbackPool[4] ?? fallbackPool[1] ?? w0;
    const w2 = fallbackPool[5] ?? fallbackPool[2] ?? w0;
    return [
      {
        id: 'gate',
        labelUz: 'Darvoza',
        labelEn: 'Gate',
        titleUz: '1-bosqich · Qulflangan darvoza',
        titleEn: 'Stage 1 · Locked Gate',
        promptUz: 'Darvozani ochish uchun to‘g‘ri o‘zbekcha tarjimani tanlang.',
        promptEn: 'Pick the correct Uzbek translation to unlock the gate.',
        type: 'mcq' as const,
        word: w0,
        options: shuffle(
          [w0, ...fallbackPool.filter((x) => x.id !== w0.id).slice(0, 3)].filter(Boolean)
        ),
      },
      {
        id: 'bridge',
        labelUz: 'Ko‘prik',
        labelEn: 'Bridge',
        titleUz: '2-bosqich · Shisha ko‘prik',
        titleEn: 'Stage 2 · Glass Bridge',
        promptUz: 'Ko‘prikdan o‘tish uchun inglizcha so‘zni to‘g‘ri yozing.',
        promptEn: 'Type the English spelling to cross the bridge.',
        type: 'type' as const,
        word: w1,
      },
      {
        id: 'market',
        labelUz: 'Bozor',
        labelEn: 'Market',
        titleUz: '3-bosqich · Sakura bozori',
        titleEn: 'Stage 3 · Sakura Market',
        promptUz: 'Bu ikki so‘z ma’no jihatidan o‘zaro qanday bog‘liq?',
        promptEn: 'How are these two words related?',
        type: 'relation' as const,
        rel: VERIFIED_RELATIONS[Math.floor(Math.random() * VERIFIED_RELATIONS.length)],
      },
      {
        id: 'door',
        labelUz: 'Eshik',
        labelEn: 'Door',
        titleUz: '4-bosqich · Bog‘ eshigi',
        titleEn: 'Stage 4 · Garden Door',
        promptUz: 'Gap mazmuniga mos keladigan so‘zni tanlang.',
        promptEn: 'Choose the word that completes the sentence.',
        type: 'sentence' as const,
        sent: SENTENCE_COMPLETIONS[Math.floor(Math.random() * SENTENCE_COMPLETIONS.length)],
      },
      {
        id: 'chest',
        labelUz: 'Xazina',
        labelEn: 'Chest',
        titleUz: '5-bosqich · Xazina sandig‘i',
        titleEn: 'Stage 5 · Treasure Chest',
        promptUz: 'Xazinani ochish uchun oxirgi so‘zning tarjimasini toping!',
        promptEn: 'Final recall to open the treasure chest!',
        type: 'mcq' as const,
        word: w2,
        options: shuffle(
          [w2, ...fallbackPool.filter((x) => x.id !== w2.id).slice(0, 3)].filter(Boolean)
        ),
      },
    ];
  }, [words, progressMap, setId, selectionMode, batchIndex, roundSeed]);

  const [stageIdx, setStageIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const stage = stages[stageIdx];

  const resolve = (ok: boolean, msg: string, wordId?: string) => {
    setFeedback({ ok, msg });
    if (ok) {
      soundEngine.playCorrect();
      setCorrectCount((c) => c + 1);
    } else {
      soundEngine.playWrong();
    }
    if (wordId) onWordReviewed(wordId, ok, 2500);
  };

  const next = () => {
    setFeedback(null);
    setTyped('');
    if (stageIdx + 1 < stages.length) {
      setStageIdx((s) => s + 1);
    } else {
      setFinished(true);
      soundEngine.playLevelUp();
      onSessionComplete('word_quest', stages.length, correctCount, correctCount >= 4);
    }
  };

  const replay = () => {
    setRoundSeed((r) => r + 1);
    onAdvanceBatch?.();
    setStageIdx(0);
    setTyped('');
    setFeedback(null);
    setCorrectCount(0);
    setFinished(false);
  };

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
        <span className="rounded-full bg-white/65 px-3.5 py-1.5 text-xs font-semibold text-[#0EA5E9] tabular-nums">
          {stageIdx + 1} / {stages.length}
        </span>
      </div>

      {/* Visual 5-node stepping path */}
      <div className="glass-soft flex items-center justify-between rounded-2xl px-4 py-3.5 sm:px-6">
        {stages.map((s, idx) => {
          const done = idx < stageIdx || finished;
          const active = idx === stageIdx && !finished;
          return (
            <div key={s.id} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center gap-1">
                <div
                  className={`smooth-ease flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                    done
                      ? 'bg-[#10B981] text-white'
                      : active
                        ? 'bg-[#0EA5E9] text-white shadow-md shadow-[#0EA5E9]/30'
                        : 'bg-white/75 text-[#6E809B]'
                  }`}
                >
                  {done ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                </div>
                <span
                  className={`hidden text-[11px] font-medium sm:block ${
                    active ? 'text-[#0F1B2E]' : 'text-[#6E809B]'
                  }`}
                >
                  {uz ? s.labelUz : s.labelEn}
                </span>
              </div>
              {idx < stages.length - 1 && (
                <div
                  className={`mx-2 h-0.5 flex-1 rounded-full transition-colors ${
                    done ? 'bg-[#10B981]' : 'bg-[#0F1B2E]/10'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      <div className="glass-panel rounded-3xl p-7 sm:p-9">
        {finished ? (
          <div className="py-4 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#10B981]/15 text-[#10B981]">
              <Sparkles className="h-8 w-8" />
            </div>
            <h2 className="mt-5 text-3xl font-bold text-[#0F1B2E]">
              {uz ? 'Sarguzasht yakunlandi!' : 'Quest complete!'}
            </h2>
            <p className="mt-2 text-sm text-[#4C5D78] tabular-nums">
              {uz
                ? `${correctCount} / ${stages.length} bosqich muvaffaqiyatli ochildi.`
                : `${correctCount} / ${stages.length} stages unlocked cleanly.`}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button
                onClick={replay}
                className="smooth-ease inline-flex items-center gap-2 rounded-full bg-[#0F1B2E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
              >
                <RotateCcw className="h-4 w-4" />
                {uz ? 'Keyingi yangi so‘zlar' : 'Play next words'}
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
          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold text-[#7C6CF0]">
                {uz ? stage.titleUz : stage.titleEn}
              </p>
              <p className="mt-1.5 text-sm text-[#4C5D78]">
                {uz ? stage.promptUz : stage.promptEn}
              </p>
            </div>

            {stage.type === 'mcq' && stage.word && (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-3xl font-bold tracking-tight text-[#0F1B2E]">
                    {stage.word.englishWord}
                  </h2>
                  <button
                    type="button"
                    onClick={() => speakEnglish(stage.word!.englishWord)}
                    className="smooth-ease rounded-full bg-[#0EA5E9]/12 p-2.5 text-[#0EA5E9] hover:bg-[#0EA5E9]/20"
                    aria-label="Listen"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
                {stage.word.pronunciation && (
                  <p className="font-mono text-xs text-[#6E809B]">{stage.word.pronunciation}</p>
                )}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {stage.options?.map((opt) => {
                    const isRight = opt.id === stage.word!.id;
                    let cls =
                      'border-white/90 bg-white/75 text-[#0F1B2E] hover:bg-white hover:border-[#0EA5E9]/45';
                    if (feedback) {
                      cls = isRight
                        ? 'border-[#10B981] bg-[#10B981]/12 text-[#047857]'
                        : 'border-white/60 bg-white/45 text-[#6E809B]';
                    }
                    return (
                      <button
                        key={opt.id}
                        disabled={Boolean(feedback)}
                        onClick={() => {
                          resolve(
                            isRight,
                            isRight
                              ? uz
                                ? 'Barakalla! Yo‘l ochildi.'
                                : 'Correct! Path unlocked.'
                              : uz
                                ? `To‘g‘ri tarjima: ${stage.word!.uzbekTranslation}`
                                : `Answer: ${stage.word!.uzbekTranslation}`,
                            stage.word!.id
                          );
                        }}
                        className={`smooth-ease rounded-2xl border p-4 text-left text-sm font-semibold shadow-sm ${cls}`}
                      >
                        {opt.uzbekTranslation}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {stage.type === 'type' && stage.word && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (feedback) return;
                  const ok =
                    typed.trim().toLowerCase() === stage.word!.englishWord.trim().toLowerCase();
                  resolve(
                    ok,
                    ok
                      ? uz
                        ? 'Ko‘prik tiklandi!'
                        : 'Bridge restored!'
                      : getSpellingHint(stage.word!.englishWord, typed),
                    stage.word!.id
                  );
                }}
                className="space-y-4"
              >
                <h2 className="text-2xl font-bold text-[#0F1B2E]">{stage.word.uzbekTranslation}</h2>
                {stage.word.pronunciation && !feedback && (
                  <p className="font-mono text-xs text-[#6E809B]">
                    {uz ? 'O‘qilishi:' : 'Pronunciation:'} {stage.word.pronunciation}
                  </p>
                )}
                <input
                  type="text"
                  autoFocus
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  disabled={Boolean(feedback)}
                  placeholder={uz ? 'Inglizcha so‘zni yozing...' : 'Type English word...'}
                  className="w-full rounded-2xl border border-white/90 bg-white/85 px-4 py-3.5 text-base text-[#0F1B2E] placeholder-[#8A9BB3] shadow-inner focus:border-[#0EA5E9] focus:outline-none"
                />
                {!feedback && (
                  <button
                    type="submit"
                    className="smooth-ease rounded-full bg-[#0F1B2E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
                  >
                    {uz ? 'Tekshirish' : 'Check'}
                  </button>
                )}
              </form>
            )}

            {stage.type === 'relation' && stage.rel && (
              <>
                <div className="flex flex-wrap items-center justify-center gap-4 rounded-2xl bg-white/60 py-6 text-2xl font-bold text-[#0F1B2E]">
                  <span>{stage.rel.wordA}</span>
                  <span className="text-[#E26D93]">↔</span>
                  <span>{stage.rel.wordB}</span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {(['synonym', 'antonym', 'neither'] as const).map((choice) => (
                    <button
                      key={choice}
                      disabled={Boolean(feedback)}
                      onClick={() => {
                        const ok = choice === stage.rel!.relation;
                        resolve(ok, uz ? stage.rel!.explanationUz : stage.rel!.explanationEn);
                      }}
                      className="smooth-ease rounded-2xl border border-white/90 bg-white/75 py-3.5 text-sm font-semibold text-[#0F1B2E] hover:bg-white hover:border-[#0EA5E9]/45"
                    >
                      {choice === 'synonym'
                        ? uz
                          ? 'Sinonim'
                          : 'Synonym'
                        : choice === 'antonym'
                          ? uz
                            ? 'Antonim'
                            : 'Antonym'
                          : uz
                            ? 'Hech biri'
                            : 'Neither'}
                    </button>
                  ))}
                </div>
              </>
            )}

            {stage.type === 'sentence' && stage.sent && (
              <>
                <p className="text-xl font-bold text-[#0F1B2E]">{stage.sent.sentence}</p>
                <div className="grid grid-cols-2 gap-3">
                  {stage.sent.options.map((opt) => (
                    <button
                      key={opt}
                      disabled={Boolean(feedback)}
                      onClick={() => {
                        const ok = opt === stage.sent!.correctAnswer;
                        resolve(ok, uz ? stage.sent!.explanationUz : stage.sent!.explanationEn);
                      }}
                      className="smooth-ease rounded-2xl border border-white/90 bg-white/75 p-4 text-sm font-semibold text-[#0F1B2E] hover:bg-white hover:border-[#0EA5E9]/45"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </>
            )}

            {feedback && (
              <div
                className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center ${
                  feedback.ok
                    ? 'border-[#10B981]/30 bg-[#10B981]/10 text-[#065F46]'
                    : 'border-[#E14D6A]/30 bg-[#E14D6A]/10 text-[#9F1239]'
                }`}
              >
                <p className="text-sm font-medium">{feedback.msg}</p>
                <button
                  onClick={next}
                  className="smooth-ease shrink-0 whitespace-nowrap rounded-full bg-[#0F1B2E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
                >
                  {stageIdx + 1 < stages.length
                    ? uz
                      ? 'Keyingi bosqich →'
                      : 'Next stage →'
                    : uz
                      ? 'Natijani ko‘rish'
                      : 'Finish'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- GAME 7: MEMORY CHALLENGE ---------------- */
export function MemoryChallengeGame({
  language,
  words,
  progressMap,
  setId,
  selectionMode = 'smart',
  batchIndex = 0,
  batchSize = 6,
  onAdvanceBatch,
  onWordReviewed,
  onSessionComplete,
  onExit,
}: GameProps) {
  const uz = language === 'uz';
  const [roundSeed, setRoundSeed] = useState(0);
  const [studySeconds, setStudySeconds] = useState(15);
  const cardCount = Math.min(8, Math.max(4, batchSize > 8 ? 6 : batchSize));

  const deck = useMemo(
    () =>
      pickBatchWords(words, progressMap, {
        setId,
        batchSize: cardCount,
        batchIndex: batchIndex + roundSeed,
        mode: selectionMode,
      }),
    [words, progressMap, setId, cardCount, batchIndex, roundSeed, selectionMode]
  );

  const [phase, setPhase] = useState<'memorize' | 'recall' | 'done'>('memorize');
  const [countdown, setCountdown] = useState(15);
  const [recallIdx, setRecallIdx] = useState(0);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [correct, setCorrect] = useState(0);

  useEffect(() => {
    if (phase !== 'memorize') return;
    if (countdown <= 0) {
      setPhase('recall');
      return;
    }
    const timer = window.setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [phase, countdown]);

  const currentWord = deck[recallIdx];

  const restartNext = () => {
    setRoundSeed((r) => r + 1);
    onAdvanceBatch?.();
    setPhase('memorize');
    setCountdown(studySeconds);
    setRecallIdx(0);
    setAnswer('');
    setFeedback(null);
    setCorrect(0);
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

        {phase === 'memorize' && (
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-full bg-white/65 p-1">
              {[10, 15, 25].map((sec) => (
                <button
                  key={sec}
                  onClick={() => {
                    setStudySeconds(sec);
                    setCountdown(sec);
                  }}
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${
                    studySeconds === sec
                      ? 'bg-[#0F1B2E] text-white'
                      : 'text-[#4C5D78] hover:text-[#0F1B2E]'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0EA5E9]/12 px-3 py-1.5 text-xs font-bold text-[#0284C7] tabular-nums">
              <Clock className="h-3.5 w-3.5" /> {countdown}s
            </span>
          </div>
        )}
      </div>

      <div className="glass-panel rounded-3xl p-7 sm:p-9">
        {phase === 'memorize' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-[#0F1B2E]">
                  {uz ? 'Kartalarni eslab qoling!' : 'Memorize these cards!'}
                </h2>
                <p className="mt-1 text-sm text-[#4C5D78]">
                  {uz
                    ? 'Vaqt tugagach, kartalar yashiriladi va siz ularni esdan yozasiz.'
                    : 'When the timer finishes, cards hide so you can recall them.'}
                </p>
              </div>
              <button
                onClick={() => setPhase('recall')}
                className="smooth-ease rounded-full bg-[#0F1B2E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1E2E4A]"
              >
                {uz ? 'Tayyorman, boshlash →' : 'I am ready →'}
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {deck.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => speakEnglish(w.englishWord)}
                  className="smooth-ease rounded-2xl border border-white/90 bg-white/80 p-5 text-left hover:-translate-y-0.5 hover:bg-white hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-lg font-bold text-[#0F1B2E]">{w.englishWord}</p>
                    <Volume2 className="h-4 w-4 shrink-0 text-[#0EA5E9]" />
                  </div>
                  <p className="mt-1.5 text-sm font-medium text-[#0284C7]">{w.uzbekTranslation}</p>
                  {w.pronunciation && (
                    <p className="mt-1 font-mono text-xs text-[#6E809B]">{w.pronunciation}</p>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {phase === 'recall' && currentWord && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (feedback) return;
              const ok =
                answer.trim().toLowerCase() === currentWord.englishWord.trim().toLowerCase();
              setFeedback({
                ok,
                msg: ok
                  ? uz
                    ? `Ajoyib xotira! ${currentWord.englishWord}`
                    : `Spot on! ${currentWord.englishWord}`
                  : getSpellingHint(currentWord.englishWord, answer),
              });
              if (ok) {
                soundEngine.playCorrect();
                speakEnglish(currentWord.englishWord);
                setCorrect((c) => c + 1);
              } else {
                soundEngine.playWrong();
              }
              onWordReviewed(currentWord.id, ok, 3500);
            }}
            className="space-y-5"
          >
            <p className="text-xs font-semibold text-[#7C6CF0] tabular-nums">
              {uz ? 'Savol' : 'Card'} {recallIdx + 1} / {deck.length}
            </p>
            <h2 className="text-3xl font-bold text-[#0F1B2E]">{currentWord.uzbekTranslation}</h2>
            <p className="text-sm text-[#4C5D78]">
              {uz
                ? 'Boyagi kartadagi inglizcha so‘zni yozing:'
                : 'Type the matching English word from memory:'}
            </p>
            <input
              type="text"
              autoFocus
              value={answer}
              disabled={Boolean(feedback)}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder={uz ? 'Inglizcha so‘z...' : 'English word...'}
              className="w-full rounded-2xl border border-white/90 bg-white/85 px-4 py-3.5 text-base text-[#0F1B2E] placeholder-[#8A9BB3] shadow-inner focus:border-[#0EA5E9] focus:outline-none"
            />
            {!feedback ? (
              <button
                type="submit"
                className="smooth-ease rounded-full bg-[#0F1B2E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
              >
                {uz ? 'Tekshirish' : 'Check'}
              </button>
            ) : (
              <div
                className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center ${
                  feedback.ok
                    ? 'border-[#10B981]/30 bg-[#10B981]/10 text-[#065F46]'
                    : 'border-[#E14D6A]/30 bg-[#E14D6A]/10 text-[#9F1239]'
                }`}
              >
                <p className="text-sm font-medium">{feedback.msg}</p>
                <button
                  type="button"
                  onClick={() => {
                    setFeedback(null);
                    setAnswer('');
                    if (recallIdx + 1 < deck.length) setRecallIdx((i) => i + 1);
                    else {
                      setPhase('done');
                      soundEngine.playLevelUp();
                      onSessionComplete('memory_challenge', deck.length, correct);
                    }
                  }}
                  className="smooth-ease shrink-0 rounded-full bg-[#0F1B2E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
                >
                  {recallIdx + 1 < deck.length
                    ? uz
                      ? 'Keyingisi →'
                      : 'Next →'
                    : uz
                      ? 'Natijani ko‘rish'
                      : 'Finish'}
                </button>
              </div>
            )}
          </form>
        )}

        {phase === 'done' && (
          <div className="py-5 text-center">
            <p className="text-5xl font-extrabold text-[#10B981] tabular-nums">
              {Math.round((correct / Math.max(1, deck.length)) * 100)}%
            </p>
            <p className="mt-2 text-sm text-[#4C5D78]">
              {uz
                ? `${correct} / ${deck.length} ta so‘zni xotiradan to‘g‘ri yozdingiz.`
                : `You recalled ${correct} out of ${deck.length} words.`}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button
                onClick={restartNext}
                className="smooth-ease inline-flex items-center gap-2 rounded-full bg-[#0F1B2E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
              >
                <RotateCcw className="h-4 w-4" />
                {uz ? 'Keyingi yangi kartalar' : 'Next cards'}
              </button>
              <button
                onClick={onExit}
                className="pill-action smooth-ease rounded-full px-6 py-3 text-sm font-semibold"
              >
                {uz ? 'O‘yinlarga qaytish' : 'Back to games'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- GAME 8: DAILY BOSS CHALLENGE ---------------- */
export function DailyBossGame({
  language,
  words,
  progressMap,
  setId,
  selectionMode = 'smart',
  batchIndex = 0,
  onAdvanceBatch,
  onWordReviewed,
  onSessionComplete,
  onExit,
}: GameProps) {
  const uz = language === 'uz';
  const [roundSeed, setRoundSeed] = useState(0);

  const questions = useMemo(() => {
    const pool = pickBatchWords(words, progressMap, {
      setId,
      batchSize: 8,
      batchIndex: batchIndex + roundSeed,
      mode: selectionMode,
    });
    const allChoices = words.length > 0 ? words : pool;
    const items = [
      ...pool.slice(0, 2).map((w) => ({
        category: uz ? 'Tarjima' : 'Translation',
        kind: 'mcq' as const,
        prompt: w.englishWord,
        correct: w.uzbekTranslation,
        wordId: w.id,
        options: shuffle([
          w.uzbekTranslation,
          ...shuffle(allChoices.filter((x) => x.id !== w.id && x.uzbekTranslation !== w.uzbekTranslation))
            .slice(0, 3)
            .map((x) => x.uzbekTranslation),
        ]),
        explanation: `${w.englishWord} = ${w.uzbekTranslation}`,
      })),
      ...pool.slice(2, 4).map((w) => ({
        category: uz ? 'Imlo' : 'Spelling',
        kind: 'type' as const,
        prompt: w.uzbekTranslation,
        correct: w.englishWord,
        wordId: w.id,
        options: [] as string[],
        explanation: `${w.uzbekTranslation} → ${w.englishWord}`,
      })),
      ...shuffle(VERIFIED_RELATIONS)
        .slice(0, 2)
        .map((r) => ({
          category: uz ? 'Sinonim / Antonim' : 'Relation',
          kind: 'mcq' as const,
          prompt: `${r.wordA} ↔ ${r.wordB}`,
          correct: r.relation,
          wordId: undefined,
          options: ['synonym', 'antonym', 'neither'],
          explanation: uz ? r.explanationUz : r.explanationEn,
        })),
      ...shuffle(SENTENCE_COMPLETIONS)
        .slice(0, 2)
        .map((s) => ({
          category: uz ? 'Gapni to‘ldirish' : 'Sentence',
          kind: 'mcq' as const,
          prompt: s.sentence,
          correct: s.correctAnswer,
          wordId: undefined,
          options: [...s.options],
          explanation: uz ? s.explanationUz : s.explanationEn,
        })),
      ...shuffle(ALL_MIXED_GRAMMAR_EXERCISES)
        .slice(0, 2)
        .map((g) => ({
          category: uz ? 'Grammatika' : 'Grammar',
          kind: 'mcq' as const,
          prompt: g.question,
          correct: g.correctAnswer,
          wordId: undefined,
          options: [...g.options],
          explanation: uz ? g.explanationUz : g.explanationEn,
        })),
    ];
    return items;
  }, [words, progressMap, setId, selectionMode, batchIndex, roundSeed, uz]);

  const [idx, setIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [results, setResults] = useState<Array<{ category: string; ok: boolean }>>([]);
  const [finished, setFinished] = useState(false);

  const q = questions[idx];

  const recordAnswer = (ok: boolean, chosen: string) => {
    setSelected(chosen);
    setResults((r) => [...r, { category: q.category, ok }]);
    if (ok) soundEngine.playCorrect();
    else soundEngine.playWrong();
    if (q.wordId) onWordReviewed(q.wordId, ok, 3000);
  };

  const next = () => {
    setSelected(null);
    setTyped('');
    if (idx + 1 < questions.length) {
      setIdx((i) => i + 1);
    } else {
      setFinished(true);
      soundEngine.playLevelUp();
      const totalCorrect = results.filter((r) => r.ok).length;
      onSessionComplete('daily_boss', questions.length, totalCorrect);
    }
  };

  const totalCorrect = results.filter((r) => r.ok).length;
  const pct = Math.round(((idx + (selected !== null ? 1 : 0)) / Math.max(1, questions.length)) * 100);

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
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E14D6A]/12 px-3.5 py-1.5 text-xs font-bold text-[#E14D6A] tabular-nums">
          <Shield className="h-3.5 w-3.5" /> {idx + 1} / {questions.length}
        </span>
      </div>

      {/* Smooth progress bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-white/65">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#E26D93] via-[#7C6CF0] to-[#0EA5E9] transition-all duration-300"
          style={{ width: `${finished ? 100 : pct}%` }}
        />
      </div>

      <div className="glass-panel rounded-3xl p-7 sm:p-9">
        {finished ? (
          <div className="space-y-6 text-center">
            <h2 className="text-3xl font-bold text-[#0F1B2E]">
              {uz ? 'Kunlik Boss natijasi' : 'Daily Boss Breakdown'}
            </h2>
            <p className="text-5xl font-extrabold text-[#10B981] tabular-nums">
              {Math.round((totalCorrect / Math.max(1, questions.length)) * 100)}%
            </p>
            <div className="grid grid-cols-2 gap-3 text-left sm:grid-cols-3">
              {Array.from(new Set(results.map((r) => r.category))).map((cat) => {
                const sub = results.filter((r) => r.category === cat);
                const ok = sub.filter((r) => r.ok).length;
                return (
                  <div key={cat} className="rounded-2xl border border-white/85 bg-white/75 p-4">
                    <p className="text-xs font-medium text-[#6E809B]">{cat}</p>
                    <p className="mt-1 text-lg font-bold text-[#0F1B2E] tabular-nums">
                      {ok} / {sub.length}
                    </p>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                onClick={() => {
                  setRoundSeed((r) => r + 1);
                  onAdvanceBatch?.();
                  setIdx(0);
                  setTyped('');
                  setSelected(null);
                  setResults([]);
                  setFinished(false);
                }}
                className="smooth-ease inline-flex items-center gap-2 rounded-full bg-[#0F1B2E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
              >
                <RotateCcw className="h-4 w-4" />
                {uz ? 'Yana o‘ynash' : 'Play again'}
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
          <div className="space-y-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#E26D93]">
                {q.category}
              </p>
              <h2 className="mt-2 text-2xl font-bold leading-snug text-[#0F1B2E] sm:text-3xl">
                {q.prompt}
              </h2>
            </div>

            {q.kind === 'type' ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (selected !== null) return;
                  const ok = typed.trim().toLowerCase() === q.correct.trim().toLowerCase();
                  recordAnswer(ok, typed);
                }}
                className="space-y-4"
              >
                <input
                  type="text"
                  autoFocus
                  value={typed}
                  disabled={selected !== null}
                  onChange={(e) => setTyped(e.target.value)}
                  placeholder={uz ? 'Javobni yozing...' : 'Type your answer...'}
                  className="w-full rounded-2xl border border-white/90 bg-white/85 px-4 py-3.5 text-base text-[#0F1B2E] placeholder-[#8A9BB3] shadow-inner focus:border-[#0EA5E9] focus:outline-none"
                />
                {selected === null && (
                  <button
                    type="submit"
                    className="smooth-ease rounded-full bg-[#0F1B2E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
                  >
                    {uz ? 'Tekshirish' : 'Check'}
                  </button>
                )}
              </form>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {q.options.map((opt) => {
                  const isRight = opt === q.correct;
                  const isChosen = selected === opt;
                  let cls =
                    'border-white/90 bg-white/75 text-[#0F1B2E] hover:bg-white hover:border-[#0EA5E9]/45';
                  if (selected !== null) {
                    if (isRight) cls = 'border-[#10B981] bg-[#10B981]/12 text-[#047857]';
                    else if (isChosen) cls = 'border-[#E14D6A] bg-[#E14D6A]/12 text-[#9F1239]';
                    else cls = 'border-white/60 bg-white/45 text-[#6E809B]';
                  }
                  const label =
                    opt === 'synonym'
                      ? uz
                        ? 'Sinonim'
                        : 'Synonym'
                      : opt === 'antonym'
                        ? uz
                          ? 'Antonim'
                          : 'Antonym'
                        : opt === 'neither'
                          ? uz
                            ? 'Hech biri'
                            : 'Neither'
                          : opt;
                  return (
                    <button
                      key={opt}
                      disabled={selected !== null}
                      onClick={() => recordAnswer(isRight, opt)}
                      className={`smooth-ease flex items-center justify-between rounded-2xl border p-4 text-left text-sm font-semibold ${cls}`}
                    >
                      <span>{label}</span>
                      {selected !== null && isRight && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                      {selected !== null && isChosen && !isRight && (
                        <XCircle className="h-4 w-4 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {selected !== null && (
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/85 bg-white/75 p-5 sm:flex-row sm:items-center">
                <p className="text-sm font-medium text-[#0F1B2E]">{q.explanation}</p>
                <button
                  onClick={next}
                  className="smooth-ease shrink-0 rounded-full bg-[#0F1B2E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
                >
                  {idx + 1 < questions.length
                    ? uz
                      ? 'Keyingisi →'
                      : 'Next →'
                    : uz
                      ? 'Natijani ko‘rish'
                      : 'See results'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
