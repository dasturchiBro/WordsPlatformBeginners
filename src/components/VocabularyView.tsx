import { useMemo, useState } from 'react';
import { Heart, Search, Volume2, X } from 'lucide-react';
import { VERIFIED_WORD_RELATIONS_MAP } from '../data/verifiedRelations';
import { speakEnglish } from '../lib/audio';
import type {
  LanguageCode,
  LearningStatus,
  StudentWordProgress,
  VocabularyEntry,
  VocabularySet,
} from '../types/vocabverse';

interface VocabularyViewProps {
  language: LanguageCode;
  sets: VocabularySet[];
  words: VocabularyEntry[];
  wordProgress: Record<string, StudentWordProgress>;
  initialSetId?: string;
  onToggleFavorite: (wordId: string) => void;
  onStartSetGame: (setId: string) => void;
}

type StatusFilter = 'all' | 'favorites' | 'revision' | LearningStatus;

const STATUS_LABELS: Record<LearningStatus, { uz: string; en: string; color: string }> = {
  new: { uz: 'Yangi', en: 'New', color: '#6E809B' },
  learning: { uz: 'O‘rganilmoqda', en: 'Learning', color: '#0284C7' },
  reviewing: { uz: 'Takrorlanmoqda', en: 'Reviewing', color: '#6252D6' },
  almost_mastered: { uz: 'Deyarli yodlangan', en: 'Almost mastered', color: '#2563EB' },
  mastered: { uz: 'O‘zlashtirilgan', en: 'Mastered', color: '#059669' },
};

export function VocabularyView({
  language,
  sets,
  words,
  wordProgress,
  initialSetId,
  onToggleFavorite,
  onStartSetGame,
}: VocabularyViewProps) {
  const uz = language === 'uz';
  const [selectedSetId, setSelectedSetId] = useState<string>(initialSetId || 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [activeWord, setActiveWord] = useState<VocabularyEntry | null>(null);

  const filteredWords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return words.filter((w) => {
      if (selectedSetId !== 'all' && w.setId !== selectedSetId) return false;
      if (q) {
        const hitEn = w.englishWord.toLowerCase().includes(q);
        const hitUz = w.uzbekTranslation.toLowerCase().includes(q);
        const hitPr = (w.pronunciation ?? '').toLowerCase().includes(q);
        if (!hitEn && !hitUz && !hitPr) return false;
      }
      const p = wordProgress[w.id];
      const status: LearningStatus = p?.status ?? 'new';
      if (statusFilter === 'favorites') return Boolean(p?.isFavorite);
      if (statusFilter === 'revision')
        return Boolean(p && p.incorrectCount > 0 && status !== 'mastered');
      if (statusFilter !== 'all' && status !== statusFilter) return false;
      return true;
    });
  }, [words, selectedSetId, searchQuery, statusFilter, wordProgress]);

  const activeSet = selectedSetId !== 'all' ? sets.find((s) => s.id === selectedSetId) : null;
  const activeRel = activeWord
    ? VERIFIED_WORD_RELATIONS_MAP[activeWord.englishWord.toUpperCase()]
    : undefined;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-5 pb-16 pt-8 sm:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#0F1B2E] sm:text-4xl">
            {uz ? (
              <>
                Lug‘at <span className="text-[#0F1B2E]/40">kutubxonasi</span>
              </>
            ) : (
              <>
                Vocabulary <span className="text-[#0F1B2E]/40">Library</span>
              </>
            )}
          </h1>
          <p className="mt-1.5 text-sm text-[#4C5D78] tabular-nums">
            {uz
              ? `${sets.length} ta to‘plam · ${filteredWords.length} / ${words.length} yozuv ko‘rsatilmoqda`
              : `${sets.length} sets · showing ${filteredWords.length} of ${words.length} entries`}
          </p>
        </div>

        {activeSet && (
          <button
            onClick={() => onStartSetGame(activeSet.id)}
            className="smooth-ease shrink-0 whitespace-nowrap rounded-full bg-[#0F1B2E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
          >
            {uz ? 'Shu to‘plamni o‘ynash →' : 'Practice this set →'}
          </button>
        )}
      </div>

      {/* Controls */}
      <div className="glass-panel grid grid-cols-1 gap-3 rounded-3xl p-4 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E809B]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              uz
                ? 'So‘z, talaffuz yoki tarjima qidiring...'
                : 'Search word, pronunciation, or translation...'
            }
            className="w-full rounded-2xl border border-white/85 bg-white/80 py-3 pl-10 pr-4 text-sm text-[#0F1B2E] placeholder-[#8A9BB3] focus:border-[#0EA5E9] focus:outline-none"
          />
        </div>

        <div className="md:col-span-4">
          <select
            value={selectedSetId}
            onChange={(e) => setSelectedSetId(e.target.value)}
            className="w-full rounded-2xl border border-white/85 bg-white/80 px-4 py-3 text-sm font-medium text-[#0F1B2E] focus:border-[#0EA5E9] focus:outline-none"
          >
            <option value="all">{uz ? 'Barcha 26 to‘plam' : 'All 26 sets'}</option>
            {sets.map((s) => (
              <option key={s.id} value={s.id}>
                {uz ? `${s.titleUz} (${s.wordCount} so‘z)` : `${s.title} (${s.wordCount} words)`}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="w-full rounded-2xl border border-white/85 bg-white/80 px-4 py-3 text-sm font-medium text-[#0F1B2E] focus:border-[#0EA5E9] focus:outline-none"
          >
            <option value="all">{uz ? 'Barcha holatlar' : 'All statuses'}</option>
            <option value="favorites">{uz ? 'Sevimlilar' : 'Favorites'}</option>
            <option value="revision">{uz ? 'Takrorlash kerak' : 'Needs revision'}</option>
            <option value="new">{uz ? 'Yangi' : 'New'}</option>
            <option value="learning">{uz ? 'O‘rganilmoqda' : 'Learning'}</option>
            <option value="reviewing">{uz ? 'Takrorlanmoqda' : 'Reviewing'}</option>
            <option value="almost_mastered">{uz ? 'Deyarli yodlangan' : 'Almost mastered'}</option>
            <option value="mastered">{uz ? 'O‘zlashtirilgan' : 'Mastered'}</option>
          </select>
        </div>
      </div>

      {/* Vocabulary Table */}
      <div className="glass-panel overflow-hidden rounded-3xl">
        {filteredWords.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm text-[#6E809B]">
              {uz ? 'Qidiruv bo‘yicha so‘z topilmadi.' : 'No vocabulary entries match your filter.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#0F1B2E]/8 text-xs font-bold text-[#6E809B]">
                  <th className="px-5 py-4">{uz ? 'Inglizcha so‘z' : 'English word'}</th>
                  <th className="px-5 py-4">{uz ? 'O‘qilishi' : 'Pronunciation'}</th>
                  <th className="px-5 py-4">{uz ? 'O‘zbekcha tarjima' : 'Uzbek translation'}</th>
                  <th className="px-5 py-4">{uz ? 'Holat' : 'Status'}</th>
                  <th className="px-5 py-4 text-right">{uz ? 'Amallar' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody>
                {filteredWords.slice(0, 150).map((word) => {
                  const p = wordProgress[word.id];
                  const status: LearningStatus = p?.status ?? 'new';
                  const st = STATUS_LABELS[status];
                  return (
                    <tr
                      key={word.id}
                      onClick={() => setActiveWord(word)}
                      className="smooth-ease cursor-pointer border-b border-[#0F1B2E]/6 last:border-b-0 hover:bg-white/65"
                    >
                      <td className="px-5 py-3.5">
                        <p className="text-sm font-bold text-[#0F1B2E]">{word.englishWord}</p>
                        <p className="text-[11px] text-[#6E809B] tabular-nums">
                          {word.source.sourceImageFilename} · #{word.source.sourceImageNumber}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-[#6E809B]">
                        {word.pronunciation || '—'}
                      </td>
                      <td className="px-5 py-3.5 text-sm font-medium text-[#0F1B2E]">
                        {word.uzbekTranslation}
                      </td>
                      <td className="px-5 py-3.5 text-xs font-bold" style={{ color: st.color }}>
                        {uz ? st.uz : st.en}
                      </td>
                      <td
                        className="px-5 py-3.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => speakEnglish(word.englishWord)}
                            aria-label="Pronounce"
                            className="smooth-ease rounded-full p-2 text-[#6E809B] hover:bg-[#0EA5E9]/14 hover:text-[#0284C7]"
                          >
                            <Volume2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => onToggleFavorite(word.id)}
                            aria-label="Favorite"
                            className={`smooth-ease rounded-full p-2 hover:bg-[#E26D93]/14 ${
                              p?.isFavorite ? 'text-[#E26D93]' : 'text-[#6E809B] hover:text-[#0F1B2E]'
                            }`}
                          >
                            <Heart className="h-4 w-4" fill={p?.isFavorite ? 'currentColor' : 'none'} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {filteredWords.length > 150 && (
          <p className="border-t border-[#0F1B2E]/8 px-5 py-3 text-xs text-[#6E809B]">
            {uz
              ? `Dastlabki 150 ta natija ko‘rsatilmoqda. Aniqroq topish uchun to‘plam tanlang yoki qidiruvdan foydalaning.`
              : `Showing first 150 matches. Narrow by set or search query to view specific words.`}
          </p>
        )}
      </div>

      {/* Word Details Modal */}
      {activeWord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1B2E]/35 p-4 backdrop-blur-sm"
          onClick={() => setActiveWord(null)}
        >
          <div
            className="glass-panel w-full max-w-lg rounded-3xl p-7 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#6E809B] tabular-nums">
                  {activeWord.source.sourceImageFilename} · Set {activeWord.source.sourceImageNumber}
                </p>
                <h2 className="mt-1 text-3xl font-extrabold text-[#0F1B2E]">
                  {activeWord.englishWord}
                </h2>
                <p className="mt-1 font-mono text-sm font-semibold text-[#0284C7]">
                  {activeWord.pronunciation ||
                    (uz ? 'Talaffuz ko‘rsatilmagan' : 'Pronunciation unavailable')}
                </p>
              </div>
              <button
                onClick={() => setActiveWord(null)}
                className="rounded-full bg-white/75 p-2 text-[#6E809B] hover:bg-white hover:text-[#0F1B2E]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4 border-t border-[#0F1B2E]/10 pt-5">
              <div>
                <p className="text-xs font-semibold text-[#6E809B]">
                  {uz ? 'O‘zbekcha tarjima' : 'Uzbek translation'}
                </p>
                <p className="mt-1 text-lg font-bold text-[#0F1B2E]">
                  {activeWord.uzbekTranslation}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl bg-white/65 p-3.5">
                  <p className="text-xs font-semibold text-[#6E809B]">
                    {uz ? 'Sinonimlar' : 'Synonyms'}
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#0F1B2E]">
                    {activeRel && activeRel.synonyms.length > 0
                      ? activeRel.synonyms.join(', ')
                      : uz
                        ? 'Mavjud emas'
                        : 'Unavailable'}
                  </p>
                </div>
                <div className="rounded-2xl bg-white/65 p-3.5">
                  <p className="text-xs font-semibold text-[#6E809B]">
                    {uz ? 'Antonimlar' : 'Antonyms'}
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#0F1B2E]">
                    {activeRel && activeRel.antonyms.length > 0
                      ? activeRel.antonyms.join(', ')
                      : uz
                        ? 'Mavjud emas'
                        : 'Unavailable'}
                  </p>
                </div>
              </div>

              {wordProgress[activeWord.id] && (
                <div className="rounded-2xl bg-white/70 p-4 text-xs font-medium text-[#4C5D78] tabular-nums">
                  {uz
                    ? `Urinishlar: ${wordProgress[activeWord.id].attemptCount} · To‘g‘ri: ${wordProgress[activeWord.id].correctCount} · Xato: ${wordProgress[activeWord.id].incorrectCount} · Ketma-ket: ${wordProgress[activeWord.id].consecutiveCorrect}`
                    : `Attempts: ${wordProgress[activeWord.id].attemptCount} · Correct: ${wordProgress[activeWord.id].correctCount} · Wrong: ${wordProgress[activeWord.id].incorrectCount} · Streak: ${wordProgress[activeWord.id].consecutiveCorrect}`}
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => speakEnglish(activeWord.englishWord)}
                  className="smooth-ease flex flex-1 items-center justify-center gap-2 rounded-full bg-[#0F1B2E] py-3 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
                >
                  <Volume2 className="h-4 w-4" />
                  {uz ? 'Tinglash' : 'Listen'}
                </button>
                <button
                  onClick={() => onToggleFavorite(activeWord.id)}
                  className="pill-action smooth-ease flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold"
                >
                  <Heart
                    className="h-4 w-4"
                    fill={wordProgress[activeWord.id]?.isFavorite ? '#E26D93' : 'none'}
                    color={wordProgress[activeWord.id]?.isFavorite ? '#E26D93' : 'currentColor'}
                  />
                  {wordProgress[activeWord.id]?.isFavorite
                    ? uz
                      ? 'Saqlangan'
                      : 'Saved'
                    : uz
                      ? 'Saqlash'
                      : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
