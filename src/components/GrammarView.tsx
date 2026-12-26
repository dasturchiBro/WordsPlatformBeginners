import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Lightbulb,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  ALL_MIXED_GRAMMAR_EXERCISES,
  GRAMMAR_TENSES,
  type GrammarTenseLesson,
  type TimelineSpec,
} from '../data/grammar';
import { soundEngine, speakEnglish } from '../lib/audio';
import type { GrammarProgressItem } from '../lib/api';
import type { GrammarTenseId, LanguageCode } from '../types/vocabverse';

interface GrammarViewProps {
  language: LanguageCode;
  grammarProgress: Record<string, GrammarProgressItem>;
  initialTenseId?: string;
  onCompleteGrammar: (tenseId: GrammarTenseId, accuracy: number) => void;
}

function TenseTimeline({ timeline, uz }: { timeline: TimelineSpec; uz: boolean }) {
  const xStart = 40 + (timeline.startPct / 100) * 520;
  const xEnd = 40 + (timeline.endPct / 100) * 520;
  const xNow = 300;
  const xMarker =
    timeline.markerPct !== undefined ? 40 + (timeline.markerPct / 100) * 520 : xNow;

  return (
    <div className="rounded-2xl border border-white/85 bg-white/65 p-5">
      <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#6E809B]">
        <span>{uz ? 'O‘tgan (Past)' : 'Past'}</span>
        <span className="text-[#E26D93]">{uz ? 'Hozir (Now)' : 'Now'}</span>
        <span>{uz ? 'Kelasi (Future)' : 'Future'}</span>
      </div>
      <svg viewBox="0 0 600 84" className="h-20 w-full" role="img" aria-label={uz ? timeline.labelUz : timeline.labelEn}>
        {/* Main horizontal axis */}
        <line x1="28" y1="42" x2="572" y2="42" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
        {/* Now vertical divider */}
        <line x1={xNow} y1="14" x2={xNow} y2="70" stroke="#E26D93" strokeWidth="2" strokeDasharray="4 4" />
        <circle cx={xNow} cy="42" r="5" fill="#E26D93" />

        {timeline.style === 'dots' && (
          <>
            {[110, 175, 240, 360, 425, 490].map((cx) => (
              <circle key={cx} cx={cx} cy="42" r="6" fill="#0EA5E9" />
            ))}
          </>
        )}

        {timeline.style === 'point' && (
          <>
            <circle cx={xMarker} cy="42" r="10" fill="#0EA5E9" fillOpacity="0.22" />
            <circle cx={xMarker} cy="42" r="6" fill="#0EA5E9" />
          </>
        )}

        {timeline.style === 'wave' && (
          <>
            <rect
              x={xStart}
              y="31"
              width={Math.max(16, xEnd - xStart)}
              height="22"
              rx="11"
              fill="#7C6CF0"
              fillOpacity="0.22"
              stroke="#7C6CF0"
              strokeWidth="2.5"
            />
            <circle cx={xMarker} cy="42" r="5.5" fill="#0F1B2E" />
          </>
        )}

        {timeline.style === 'span' && (
          <>
            <line
              x1={xStart}
              y1="42"
              x2={xEnd}
              y2="42"
              stroke="#10B981"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <circle cx={xStart} cy="42" r="5" fill="#ffffff" stroke="#10B981" strokeWidth="2.5" />
            <circle cx={xEnd} cy="42" r="6" fill="#10B981" />
          </>
        )}

        {timeline.style === 'before_point' && (
          <>
            <circle cx={xStart} cy="42" r="8" fill="#0EA5E9" />
            <text x={xStart} y="24" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0284C7">
              1
            </text>
            <circle cx={xEnd} cy="42" r="7" fill="#64748B" />
            <text x={xEnd} y="24" textAnchor="middle" fontSize="11" fontWeight="700" fill="#475569">
              2
            </text>
            <line x1={xStart + 10} y1="42" x2={xEnd - 10} y2="42" stroke="#0EA5E9" strokeWidth="2.5" strokeDasharray="4 3" />
          </>
        )}
      </svg>
      <p className="mt-1 text-center text-xs font-medium text-[#4C5D78]">
        {uz ? timeline.labelUz : timeline.labelEn}
      </p>
    </div>
  );
}

export function GrammarView({
  language,
  grammarProgress,
  initialTenseId,
  onCompleteGrammar,
}: GrammarViewProps) {
  const uz = language === 'uz';
  const [selectedTense, setSelectedTense] = useState<GrammarTenseLesson | null>(() =>
    initialTenseId ? GRAMMAR_TENSES.find((t) => t.id === initialTenseId) ?? null : null
  );
  const [mixedMode, setMixedMode] = useState(false);

  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  const resetQuiz = () => {
    setQuizIndex(0);
    setSelectedOpt(null);
    setCorrectCount(0);
    setQuizFinished(false);
  };

  const activeExercises = mixedMode
    ? ALL_MIXED_GRAMMAR_EXERCISES.slice(0, 10)
    : selectedTense?.exercises ?? [];

  const currentEx = activeExercises[quizIndex];

  const handleChoose = (opt: string) => {
    if (selectedOpt || !currentEx) return;
    setSelectedOpt(opt);
    const isCorrect = opt === currentEx.correctAnswer;
    if (isCorrect) {
      soundEngine.playCorrect();
      setCorrectCount((c) => c + 1);
    } else {
      soundEngine.playWrong();
    }
  };

  const handleNext = () => {
    if (quizIndex + 1 < activeExercises.length) {
      setQuizIndex((i) => i + 1);
      setSelectedOpt(null);
    } else {
      setQuizFinished(true);
      const acc = Math.round((correctCount / Math.max(1, activeExercises.length)) * 100);
      soundEngine.playLevelUp();
      if (selectedTense) {
        onCompleteGrammar(selectedTense.id, acc);
      } else if (mixedMode) {
        onCompleteGrammar('present_simple', acc);
      }
    }
  };

  // Detailed Lesson View
  if (selectedTense || mixedMode) {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-6 px-5 py-8 sm:px-8">
        <button
          onClick={() => {
            setSelectedTense(null);
            setMixedMode(false);
            resetQuiz();
          }}
          className="smooth-ease inline-flex items-center gap-2 rounded-full bg-white/65 px-4 py-2 text-sm font-medium text-[#4C5D78] hover:bg-white hover:text-[#0F1B2E]"
        >
          <ArrowLeft className="h-4 w-4" />
          {uz ? 'Grammatika qirolligiga qaytish' : 'Back to Grammar Kingdom'}
        </button>

        {selectedTense && (
          <div className="space-y-6">
            <article className="glass-panel space-y-6 rounded-3xl p-7 sm:p-9">
              {/* Header */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#7C6CF0]">
                  {uz ? selectedTense.tierLabelUz : selectedTense.tierLabelEn}
                </p>
                <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0F1B2E] sm:text-4xl">
                  {selectedTense.order}. {selectedTense.name}
                </h1>
                <p className="mt-1 text-base font-semibold text-[#0284C7]">
                  {selectedTense.nameUz}
                </p>
                <p className="mt-4 text-sm leading-relaxed text-[#4C5D78]">
                  {uz ? selectedTense.meaningUz : selectedTense.meaningEn}
                </p>
              </div>

              {/* Simple Analogy Box */}
              <div className="flex items-start gap-3.5 rounded-2xl border border-[#E26D93]/25 bg-[#FDF2F6]/85 p-5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E26D93]/18 text-[#C84673]">
                  <Lightbulb className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#C84673]">
                    {uz ? 'Oddiy qilib tushunganda' : 'Simple way to remember'}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-[#0F1B2E]">
                    {uz ? selectedTense.simpleAnalogyUz : selectedTense.simpleAnalogyEn}
                  </p>
                </div>
              </div>

              {/* Visual Past / Now / Future Timeline */}
              <TenseTimeline timeline={selectedTense.timeline} uz={uz} />

              {/* Structure Cards (+ / - / ?) */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="rounded-2xl border border-[#10B981]/30 bg-[#10B981]/8 p-4">
                  <p className="text-xs font-bold text-[#059669]">
                    {uz ? 'Darak gap (+)' : 'Affirmative (+)'}
                  </p>
                  <p className="mt-2 font-mono text-xs font-semibold leading-relaxed text-[#0F1B2E]">
                    {selectedTense.structure.affirmative}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E14D6A]/30 bg-[#E14D6A]/8 p-4">
                  <p className="text-xs font-bold text-[#C22F4D]">
                    {uz ? 'Inkor gap (-)' : 'Negative (-)'}
                  </p>
                  <p className="mt-2 font-mono text-xs font-semibold leading-relaxed text-[#0F1B2E]">
                    {selectedTense.structure.negative}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#0EA5E9]/30 bg-[#0EA5E9]/8 p-4">
                  <p className="text-xs font-bold text-[#0284C7]">
                    {uz ? 'So‘roq gap (?)' : 'Interrogative (?)'}
                  </p>
                  <p className="mt-2 font-mono text-xs font-semibold leading-relaxed text-[#0F1B2E]">
                    {selectedTense.structure.interrogative}
                  </p>
                </div>
              </div>

              {/* Pronoun Conjugation Table */}
              <div className="space-y-3">
                <h2 className="text-base font-bold text-[#0F1B2E]">
                  {uz ? 'Olmoshlar bilan tuslanishi' : 'Pronoun conjugation table'}
                </h2>
                <div className="overflow-x-auto rounded-2xl border border-white/85 bg-white/70">
                  <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#0F1B2E]/8 text-xs font-bold text-[#6E809B]">
                        <th className="px-4 py-3">{uz ? 'Ega' : 'Subject'}</th>
                        <th className="px-4 py-3 text-[#059669]">{uz ? 'Darak (+)' : 'Affirmative'}</th>
                        <th className="px-4 py-3 text-[#C22F4D]">{uz ? 'Inkor (-)' : 'Negative'}</th>
                        <th className="px-4 py-3 text-[#0284C7]">{uz ? 'So‘roq (?)' : 'Question'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedTense.conjugationTable.map((row) => (
                        <tr key={row.pronoun} className="border-b border-[#0F1B2E]/6 last:border-b-0">
                          <td className="px-4 py-3 font-bold text-[#0F1B2E]">{row.pronoun}</td>
                          <td className="px-4 py-3 font-mono text-xs text-[#0F1B2E]">{row.affirmative}</td>
                          <td className="px-4 py-3 font-mono text-xs text-[#0F1B2E]">{row.negative}</td>
                          <td className="px-4 py-3 font-mono text-xs text-[#0F1B2E]">{row.question}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* When used + Signal words */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-white/85 bg-white/65 p-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#6E809B]">
                    {uz ? 'Qachon ishlatiladi?' : 'When to use'}
                  </h3>
                  <ul className="mt-3 space-y-2 text-sm text-[#0F1B2E]">
                    {(uz ? selectedTense.whenUsedUz : selectedTense.whenUsedEn).map((line) => (
                      <li key={line} className="flex gap-2">
                        <span className="text-[#0EA5E9]">•</span>
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-4 rounded-2xl border border-white/85 bg-white/65 p-5">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#6E809B]">
                      {uz ? 'Signal (kalit) so‘zlar' : 'Signal words'}
                    </h3>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {selectedTense.signalWords.map((sw) => (
                        <span
                          key={sw}
                          className="rounded-lg bg-[#0EA5E9]/12 px-2.5 py-1 font-mono text-xs font-semibold text-[#0284C7]"
                        >
                          {sw}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#6E809B]">
                      {uz ? 'Yozilish qoidalari' : 'Spelling & form rules'}
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#4C5D78]">
                      {(uz ? selectedTense.spellingRulesUz : selectedTense.spellingRulesEn).map(
                        (r) => (
                          <li key={r}>— {r}</li>
                        )
                      )}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Examples with audio */}
              <div className="space-y-3">
                <h2 className="text-base font-bold text-[#0F1B2E]">
                  {uz ? 'Tushunarli misollar' : 'Examples'}
                </h2>
                {selectedTense.examples.map((ex) => (
                  <div
                    key={ex.en}
                    className="flex items-start justify-between gap-4 rounded-2xl border border-white/85 bg-white/75 p-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#0F1B2E]">{ex.en}</p>
                      <p className="mt-1 text-sm font-medium text-[#0284C7]">{ex.uz}</p>
                      <p className="mt-1 text-xs text-[#6E809B]">{ex.breakdownUz}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakEnglish(ex.en)}
                      className="smooth-ease shrink-0 rounded-full bg-[#0EA5E9]/12 p-2 text-[#0284C7] hover:bg-[#0EA5E9]/20"
                      aria-label="Listen example"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Common Mistakes */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-[#D97706]" />
                  <h2 className="text-base font-bold text-[#0F1B2E]">
                    {uz ? 'Ko‘p uchraydigan xatolar' : 'Common mistakes to avoid'}
                  </h2>
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {selectedTense.commonMistakes.map((m) => (
                    <div key={m.wrong} className="rounded-2xl border border-[#F59E0B]/25 bg-[#FFFBEB]/85 p-4">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-[#C22F4D] line-through">
                        <XCircle className="h-3.5 w-3.5 shrink-0" />
                        {m.wrong}
                      </p>
                      <p className="mt-1.5 flex items-center gap-1.5 text-sm font-bold text-[#047857]">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        {m.right}
                      </p>
                      <p className="mt-2 text-xs text-[#4C5D78]">{uz ? m.noteUz : m.noteEn}</p>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          </div>
        )}

        {/* Practice Quiz */}
        <section className="glass-panel rounded-3xl p-7 sm:p-9">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl font-bold text-[#0F1B2E]">
              {mixedMode
                ? uz
                  ? 'Aralash Grammatika Sinovi'
                  : 'Mixed Grammar Challenge'
                : uz
                  ? 'Amaliy mashqlar'
                  : 'Practice exercises'}
            </h2>
            {!quizFinished && (
              <span className="rounded-full bg-white/75 px-3 py-1 text-xs font-semibold text-[#4C5D78] tabular-nums">
                {quizIndex + 1} / {activeExercises.length}
              </span>
            )}
          </div>

          {quizFinished ? (
            <div className="mt-6 text-center">
              <p className="text-5xl font-extrabold text-[#10B981] tabular-nums">
                {Math.round((correctCount / Math.max(1, activeExercises.length)) * 100)}%
              </p>
              <p className="mt-2 text-sm text-[#4C5D78]">
                {uz
                  ? `${correctCount} / ${activeExercises.length} ta to‘g‘ri javob berdingiz.`
                  : `You answered ${correctCount} of ${activeExercises.length} correctly.`}
              </p>
              <button
                onClick={resetQuiz}
                className="smooth-ease mt-6 rounded-full bg-[#0F1B2E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
              >
                {uz ? 'Qayta mashq qilish' : 'Retry quiz'}
              </button>
            </div>
          ) : currentEx ? (
            <div className="mt-6 space-y-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#7C6CF0]">
                  {uz ? currentEx.promptUz : currentEx.promptEn}
                </p>
                <p className="mt-2 text-xl font-bold text-[#0F1B2E]">{currentEx.question}</p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {currentEx.options.map((opt) => {
                  const chosen = selectedOpt === opt;
                  const isRight = opt === currentEx.correctAnswer;
                  let style =
                    'border-white/90 bg-white/75 text-[#0F1B2E] hover:bg-white hover:border-[#0EA5E9]/50';
                  if (selectedOpt) {
                    if (isRight) style = 'border-[#10B981] bg-[#10B981]/14 text-[#047857]';
                    else if (chosen) style = 'border-[#E14D6A] bg-[#E14D6A]/12 text-[#9F1239]';
                    else style = 'border-white/60 bg-white/45 text-[#6E809B]';
                  }
                  return (
                    <button
                      key={opt}
                      onClick={() => handleChoose(opt)}
                      disabled={Boolean(selectedOpt)}
                      className={`smooth-ease flex items-center justify-between rounded-2xl border px-4 py-3.5 text-left text-sm font-semibold ${style}`}
                    >
                      <span>{opt}</span>
                      {selectedOpt && isRight && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                      {selectedOpt && chosen && !isRight && <XCircle className="h-4 w-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {selectedOpt && (
                <div className="flex flex-col justify-between gap-4 rounded-2xl border border-white/85 bg-white/80 p-5 sm:flex-row sm:items-center">
                  <p className="text-sm font-medium text-[#0F1B2E]">
                    {uz ? currentEx.explanationUz : currentEx.explanationEn}
                  </p>
                  <button
                    onClick={handleNext}
                    className="smooth-ease shrink-0 whitespace-nowrap rounded-full bg-[#0F1B2E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
                  >
                    {quizIndex + 1 < activeExercises.length
                      ? uz
                        ? 'Keyingi savol →'
                        : 'Next question →'
                      : uz
                        ? 'Natijani ko‘rish'
                        : 'Finish'}
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </section>
      </div>
    );
  }

  const tiers: Array<{ id: GrammarTenseLesson['tier']; titleUz: string; titleEn: string }> = [
    { id: 'foundation', titleUz: '1-bosqich: Asosiy zamonlar', titleEn: 'Tier 1: Foundation Tenses' },
    { id: 'intermediate', titleUz: '2-bosqich: O‘rta daraja', titleEn: 'Tier 2: Intermediate Tenses' },
    { id: 'mastery', titleUz: '3-bosqich: Yuqori daraja', titleEn: 'Tier 3: Mastery Tenses' },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-10 px-5 pb-16 pt-8 sm:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#0F1B2E] sm:text-4xl">
            {uz ? (
              <>
                Grammatika <span className="text-[#0F1B2E]/40">qirolligi</span>
              </>
            ) : (
              <>
                Grammar <span className="text-[#0F1B2E]/40">Kingdom</span>
              </>
            )}
          </h1>
          <p className="mt-1.5 text-sm text-[#4C5D78]">
            {uz
              ? '12 ta zamon — sodda analogy, vaqt chizig‘i, tuslanish jadvali, ko‘p uchraydigan xatolar va amaliy mashqlar.'
              : 'All 12 English tenses with visual timelines, conjugation tables, common mistakes, and guided quizzes.'}
          </p>
        </div>

        <button
          onClick={() => {
            resetQuiz();
            setMixedMode(true);
          }}
          className="pill-action smooth-ease inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-bold"
        >
          <Sparkles className="h-4 w-4 text-[#7C6CF0]" />
          {uz ? 'Aralash Grammatika Sinovi' : 'Mixed Grammar Challenge'}
        </button>
      </div>

      {tiers.map((tier) => {
        const items = GRAMMAR_TENSES.filter((t) => t.tier === tier.id);
        return (
          <section key={tier.id} className="space-y-4">
            <h2 className="text-lg font-bold text-[#0F1B2E]">
              {uz ? tier.titleUz : tier.titleEn}
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {items.map((tense) => {
                const prog = grammarProgress[tense.id];
                return (
                  <button
                    key={tense.id}
                    onClick={() => {
                      resetQuiz();
                      setSelectedTense(tense);
                    }}
                    className="glass-panel smooth-ease flex flex-col justify-between rounded-3xl p-5 text-left hover:-translate-y-1 hover:bg-white/90 hover:shadow-xl"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#6E809B] tabular-nums">
                          {tense.order}.
                        </span>
                        {prog?.completed && (
                          <span className="rounded-full bg-[#10B981]/14 px-2 py-0.5 text-[11px] font-bold text-[#059669]">
                            {prog.bestAccuracy}%
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2.5 text-base font-bold text-[#0F1B2E]">{tense.name}</h3>
                      <p className="mt-0.5 text-xs font-semibold text-[#0284C7]">{tense.nameUz}</p>
                      <p className="mt-3 text-xs leading-relaxed text-[#4C5D78]">
                        {uz ? tense.shortDescUz : tense.shortDescEn}
                      </p>
                    </div>
                    <p className="mt-5 text-xs font-bold text-[#7C6CF0]">
                      {uz ? 'Darsni ochish →' : 'Open lesson →'}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
