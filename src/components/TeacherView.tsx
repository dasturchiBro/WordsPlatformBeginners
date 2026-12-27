import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Download, Plus, Trash2 } from 'lucide-react';
import { api, getStoredToken, type TeacherAnalyticsPayload } from '../lib/api';
import { GRAMMAR_TENSES } from '../data/grammar';
import type { LanguageCode, VocabularySet } from '../types/vocabverse';

interface TeacherViewProps {
  language: LanguageCode;
  sets: VocabularySet[];
  onRefreshState: () => Promise<void>;
}

type TabId = 'overview' | 'content' | 'import' | 'assignments' | 'account';

export function TeacherView({ language, sets, onRefreshState }: TeacherViewProps) {
  const uz = language === 'uz';
  const [tab, setTab] = useState<TabId>('overview');
  const [data, setData] = useState<TeacherAnalyticsPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [newSetTitle, setNewSetTitle] = useState('');
  const [newWordSetId, setNewWordSetId] = useState(sets[0]?.id || '');
  const [newWordEn, setNewWordEn] = useState('');
  const [newWordPron, setNewWordPron] = useState('');
  const [newWordUz, setNewWordUz] = useState('');

  const [asgTitle, setAsgTitle] = useState('');
  const [asgType, setAsgType] = useState<'vocab_set' | 'grammar_tense'>('vocab_set');
  const [asgTargetId, setAsgTargetId] = useState(sets[0]?.id || 'set_01');
  const [asgDesc, setAsgDesc] = useState('');

  const [chalTitle, setChalTitle] = useState('');
  const [chalDesc, setChalDesc] = useState('');
  const [chalPeriod, setChalPeriod] = useState<'daily' | 'weekly'>('daily');
  const [chalTarget, setChalTarget] = useState(20);
  const [chalXp, setChalXp] = useState(60);

  // Admin credential change form (optional)
  const [currentPassword, setCurrentPassword] = useState('');
  const [newAdminUsername, setNewAdminUsername] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [accountSaving, setAccountSaving] = useState(false);

  const loadAnalytics = async () => {
    try {
      const res = await api.teacher.analytics();
      setData(res);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ma’lumotlarni yuklab bo‘lmadi.');
    }
  };

  useEffect(() => {
    void loadAnalytics();
  }, []);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3000);
  };

  const handleDownloadCsv = async () => {
    const token = getStoredToken();
    const res = await fetch(api.teacher.downloadCsvUrl, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vocabverse-students.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleCreateSet = async (e: FormEvent) => {
    e.preventDefault();
    if (!newSetTitle.trim()) return;
    await api.teacher.createSet({
      title: newSetTitle.trim(),
      titleUz: newSetTitle.trim(),
      difficulty: 'beginner',
    });
    setNewSetTitle('');
    await onRefreshState();
    await loadAnalytics();
    flashNotice(uz ? 'Yangi to‘plam yaratildi.' : 'New vocabulary set created.');
  };

  const handleCreateWord = async (e: FormEvent) => {
    e.preventDefault();
    if (!newWordSetId || !newWordEn.trim() || !newWordUz.trim()) return;
    await api.teacher.createWord({
      setId: newWordSetId,
      englishWord: newWordEn.trim().toUpperCase(),
      pronunciation: newWordPron.trim().toUpperCase(),
      uzbekTranslation: newWordUz.trim().toUpperCase(),
    });
    setNewWordEn('');
    setNewWordPron('');
    setNewWordUz('');
    await onRefreshState();
    await loadAnalytics();
    flashNotice(uz ? 'So‘z muvaffaqiyatli qo‘shildi.' : 'Word added successfully.');
  };

  const handleVerifyWord = async (id: string) => {
    await api.teacher.verifyWord(id);
    await onRefreshState();
    await loadAnalytics();
    flashNotice(uz ? 'Yozuv tasdiqlandi.' : 'Entry marked verified.');
  };

  const handleCreateAssignment = async (e: FormEvent) => {
    e.preventDefault();
    if (!asgTitle.trim()) return;
    await api.teacher.createAssignment({
      title: asgTitle.trim(),
      type: asgType,
      targetId: asgTargetId,
      descriptionUz: asgDesc.trim(),
    });
    setAsgTitle('');
    setAsgDesc('');
    await onRefreshState();
    await loadAnalytics();
    flashNotice(uz ? 'Vazifa yuborildi.' : 'Assignment created.');
  };

  const handleCreateChallenge = async (e: FormEvent) => {
    e.preventDefault();
    if (!chalTitle.trim()) return;
    await api.teacher.createChallenge({
      title: chalTitle.trim(),
      descriptionUz: chalDesc.trim(),
      targetValue: chalTarget,
      xpReward: chalXp,
      period: chalPeriod,
    });
    setChalTitle('');
    setChalDesc('');
    await onRefreshState();
    await loadAnalytics();
    flashNotice(uz ? 'Sinov yaratildi.' : 'Challenge created.');
  };

  const handleUpdateAdminAccount = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!currentPassword) {
      setError(uz ? 'Joriy parolni kiriting.' : 'Enter your current password.');
      return;
    }
    if (!newAdminUsername.trim() && !newAdminPassword && !newAdminName.trim()) {
      setError(
        uz
          ? 'Yangi login, ism yoki paroldan kamida bittasini kiriting.'
          : 'Enter a new username, name, or password.'
      );
      return;
    }
    setAccountSaving(true);
    try {
      await api.teacher.updateAccount({
        currentPassword,
        newUsername: newAdminUsername.trim() || undefined,
        newPassword: newAdminPassword || undefined,
        newName: newAdminName.trim() || undefined,
      });
      setCurrentPassword('');
      setNewAdminUsername('');
      setNewAdminPassword('');
      setNewAdminName('');
      await onRefreshState();
      flashNotice(
        uz
          ? 'Admin ma’lumotlari SQLite bazasida saqlandi.'
          : 'Admin credentials saved to SQLite database.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : uz ? 'Saqlab bo‘lmadi.' : 'Failed to update.');
    } finally {
      setAccountSaving(false);
    }
  };

  const maxActivity = Math.max(1, ...(data?.activityByDay.map((d) => d.count) ?? [1]));

  const inputCls =
    'w-full rounded-2xl border border-white/85 bg-white/80 px-4 py-3 text-sm text-[#0F1B2E] placeholder-[#8A9BB3] focus:border-[#0EA5E9] focus:outline-none';

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-5 pb-16 pt-8 sm:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#059669]">
            {uz ? 'Admin boshqaruv paneli' : 'Admin Dashboard'}
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#0F1B2E] sm:text-4xl">
            {uz ? (
              <>
                Sinf <span className="text-[#0F1B2E]/40">tahlili</span>
              </>
            ) : (
              <>
                Class <span className="text-[#0F1B2E]/40">Insights</span>
              </>
            )}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {data && (
            <button
              onClick={async () => {
                await api.teacher.updateSettings({ leaderboardEnabled: !data.leaderboardEnabled });
                await onRefreshState();
                await loadAnalytics();
              }}
              className="pill-action smooth-ease whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold"
            >
              {data.leaderboardEnabled
                ? uz
                  ? 'Reyting: Yoniq'
                  : 'Leaderboard: On'
                : uz
                  ? 'Reyting: O‘chiq'
                  : 'Leaderboard: Off'}
            </button>
          )}
          <button
            onClick={handleDownloadCsv}
            className="smooth-ease inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#0F1B2E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1E2E4A]"
          >
            <Download className="h-3.5 w-3.5" />
            CSV eksport
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-2xl border border-[#10B981]/30 bg-[#10B981]/12 px-4 py-3 text-sm font-medium text-[#065F46]">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-2xl border border-[#E14D6A]/30 bg-[#E14D6A]/12 px-4 py-3 text-sm font-medium text-[#9F1239]">
          {error}
        </div>
      )}

      {/* Navigation tabs */}
      <div className="glass-nav inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full p-1.5">
        {(
          [
            { id: 'overview', labelUz: 'Statistika', labelEn: 'Analytics' },
            { id: 'content', labelUz: 'Lug‘at boshqaruvi', labelEn: 'Vocabulary' },
            { id: 'import', labelUz: '26 rasm hisoboti', labelEn: 'Import Report' },
            { id: 'assignments', labelUz: 'Vazifa va sinovlar', labelEn: 'Assignments' },
            { id: 'account', labelUz: 'Admin login/parol', labelEn: 'Admin Account' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`smooth-ease shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold sm:text-sm ${
              tab === t.id
                ? 'bg-[#0F1B2E] text-white'
                : 'text-[#4C5D78] hover:text-[#0F1B2E]'
            }`}
          >
            {uz ? t.labelUz : t.labelEn}
          </button>
        ))}
      </div>

      {!data ? (
        <div className="glass-panel rounded-3xl p-10 text-center text-sm text-[#6E809B]">
          {uz ? 'Yuklanmoqda...' : 'Loading analytics...'}
        </div>
      ) : tab === 'overview' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="glass-panel rounded-3xl p-5">
              <p className="text-xs font-semibold text-[#6E809B]">
                {uz ? 'O‘quvchilar' : 'Students'}
              </p>
              <p className="mt-2 text-2xl font-extrabold text-[#0F1B2E] tabular-nums">
                {data.studentCount}
              </p>
            </div>
            <div className="glass-panel rounded-3xl p-5">
              <p className="text-xs font-semibold text-[#6E809B]">
                {uz ? 'O‘rtacha aniqlik' : 'Average accuracy'}
              </p>
              <p className="mt-2 text-2xl font-extrabold text-[#059669] tabular-nums">
                {data.averageAccuracy}%
              </p>
            </div>
            <div className="glass-panel rounded-3xl p-5">
              <p className="text-xs font-semibold text-[#6E809B]">
                {uz ? 'Jami javoblar' : 'Total attempts'}
              </p>
              <p className="mt-2 text-2xl font-extrabold text-[#0284C7] tabular-nums">
                {data.totalAttempts}
              </p>
            </div>
            <div className="glass-panel rounded-3xl p-5">
              <p className="text-xs font-semibold text-[#6E809B]">
                {uz ? 'Faol bo‘lmaganlar' : 'Inactive (3+ days)'}
              </p>
              <p className="mt-2 text-2xl font-extrabold text-[#E14D6A] tabular-nums">
                {data.inactiveCount}
              </p>
            </div>
          </div>

          {/* 7-day activity chart */}
          <div className="glass-panel rounded-3xl p-6">
            <h2 className="text-base font-bold text-[#0F1B2E]">
              {uz ? 'So‘nggi 7 kunlik faollik' : 'Activity over the last 7 days'}
            </h2>
            <div className="mt-6 flex h-36 items-end gap-3">
              {data.activityByDay.map((day) => {
                const heightPct = Math.max(8, Math.round((day.count / maxActivity) * 100));
                return (
                  <div key={day.date} className="flex flex-1 flex-col items-center gap-2">
                    <span className="text-xs font-semibold text-[#6E809B] tabular-nums">
                      {day.count}
                    </span>
                    <div
                      className="w-full max-w-[44px] rounded-t-xl bg-gradient-to-t from-[#0EA5E9] to-[#E26D93] transition-all"
                      style={{ height: `${heightPct}%` }}
                    />
                    <span className="text-[11px] font-medium text-[#6E809B] tabular-nums">
                      {day.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Students roster table */}
          <div className="glass-panel overflow-hidden rounded-3xl">
            <div className="border-b border-[#0F1B2E]/8 px-6 py-4">
              <h2 className="text-base font-bold text-[#0F1B2E]">
                {uz ? 'Ro‘yxatdan o‘tgan o‘quvchilar' : 'Registered students'}
              </h2>
            </div>
            {data.students.length === 0 ? (
              <p className="p-8 text-sm text-[#6E809B]">
                {uz
                  ? 'Hozircha o‘quvchilar ro‘yxatdan o‘tmagan. Ular ro‘yxatdan o‘tishi bilanoq shu yerda ko‘rinadi.'
                  : 'No students have registered yet. Their progress will appear here automatically.'}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#0F1B2E]/8 text-xs font-bold text-[#6E809B]">
                      <th className="px-6 py-3">{uz ? 'O‘quvchi' : 'Student'}</th>
                      <th className="px-6 py-3">XP / Lv</th>
                      <th className="px-6 py-3">{uz ? 'Aniqlik' : 'Accuracy'}</th>
                      <th className="px-6 py-3">{uz ? 'O‘zlashtirilgan' : 'Mastered'}</th>
                      <th className="px-6 py-3">{uz ? 'Holat' : 'Status'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.students.map((st) => (
                      <tr key={st.id} className="border-b border-[#0F1B2E]/6 last:border-b-0">
                        <td className="px-6 py-3.5">
                          <p className="font-bold text-[#0F1B2E]">{st.name}</p>
                          <p className="text-xs text-[#6E809B]">@{st.username}</p>
                        </td>
                        <td className="px-6 py-3.5 font-medium text-[#0F1B2E] tabular-nums">
                          {st.xp} XP · Lv {st.level}
                        </td>
                        <td className="px-6 py-3.5 font-medium text-[#0F1B2E] tabular-nums">
                          {st.accuracy}%
                        </td>
                        <td className="px-6 py-3.5 font-medium text-[#0F1B2E] tabular-nums">
                          {st.wordsMastered} / {st.wordsLearned}
                        </td>
                        <td className="px-6 py-3.5 text-xs font-bold">
                          {st.needsAttention ? (
                            <span className="text-[#E14D6A]">
                              {uz ? 'Yordam kerak' : 'Needs attention'}
                            </span>
                          ) : st.isInactive ? (
                            <span className="text-[#D97706]">
                              {uz ? 'Faol emas' : 'Inactive'}
                            </span>
                          ) : (
                            <span className="text-[#059669]">{uz ? 'Faol' : 'Active'}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="glass-panel rounded-3xl p-6">
              <h2 className="text-base font-bold text-[#0F1B2E]">
                {uz ? 'Eng ko‘p xato qilingan so‘zlar' : 'Most difficult words'}
              </h2>
              {data.difficultWords.length === 0 ? (
                <p className="mt-4 text-sm text-[#6E809B]">
                  {uz ? 'Hali xato qayd etilmagan.' : 'No mistakes recorded yet.'}
                </p>
              ) : (
                <ul className="mt-4 space-y-2.5 text-sm">
                  {data.difficultWords.map((w) => (
                    <li
                      key={w.wordId}
                      className="flex items-center justify-between border-b border-[#0F1B2E]/8 pb-2.5 last:border-b-0"
                    >
                      <div>
                        <span className="font-bold text-[#0F1B2E]">{w.englishWord}</span>
                        <span className="ml-2 text-xs text-[#6E809B]">{w.uzbekTranslation}</span>
                      </div>
                      <span className="text-xs font-bold text-[#E14D6A] tabular-nums">
                        {w.accuracy}% · {w.incorrect} xato
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="glass-panel rounded-3xl p-6">
              <h2 className="text-base font-bold text-[#0F1B2E]">
                {uz ? 'Grammatika mavzulari aniqligi' : 'Grammar topic accuracy'}
              </h2>
              {data.grammarAccuracy.length === 0 ? (
                <p className="mt-4 text-sm text-[#6E809B]">
                  {uz
                    ? 'Hali grammatika mashqlari bajarilmagan.'
                    : 'No grammar attempts recorded yet.'}
                </p>
              ) : (
                <ul className="mt-4 space-y-2.5 text-sm">
                  {data.grammarAccuracy.map((g) => (
                    <li
                      key={g.tenseId}
                      className="flex items-center justify-between border-b border-[#0F1B2E]/8 pb-2.5 last:border-b-0"
                    >
                      <span className="font-semibold capitalize text-[#0F1B2E]">
                        {g.tenseId.replace(/_/g, ' ')}
                      </span>
                      <span className="text-xs font-bold text-[#0284C7] tabular-nums">
                        {g.averageAccuracy}%
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      ) : tab === 'content' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <form onSubmit={handleCreateSet} className="glass-panel space-y-4 rounded-3xl p-6">
            <h2 className="text-base font-bold text-[#0F1B2E]">
              {uz ? 'Yangi lug‘at to‘plami yaratish' : 'Create vocabulary set'}
            </h2>
            <input
              type="text"
              required
              value={newSetTitle}
              onChange={(e) => setNewSetTitle(e.target.value)}
              placeholder={uz ? 'Masalan: Travel Vocabulary' : 'e.g., Travel Vocabulary'}
              className={inputCls}
            />
            <button
              type="submit"
              className="smooth-ease inline-flex items-center gap-2 rounded-full bg-[#0F1B2E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
            >
              <Plus className="h-4 w-4" /> {uz ? 'To‘plam qo‘shish' : 'Create set'}
            </button>
          </form>

          <form onSubmit={handleCreateWord} className="glass-panel space-y-3 rounded-3xl p-6">
            <h2 className="text-base font-bold text-[#0F1B2E]">
              {uz ? 'Yangi so‘z qo‘shish' : 'Add vocabulary word'}
            </h2>
            <select
              value={newWordSetId}
              onChange={(e) => setNewWordSetId(e.target.value)}
              className={inputCls}
            >
              {sets.map((s) => (
                <option key={s.id} value={s.id}>
                  {uz ? s.titleUz : s.title}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={newWordEn}
              onChange={(e) => setNewWordEn(e.target.value)}
              placeholder="English word"
              className={inputCls}
            />
            <input
              type="text"
              value={newWordPron}
              onChange={(e) => setNewWordPron(e.target.value)}
              placeholder={uz ? 'O‘qilishi (ixtiyoriy)' : 'Pronunciation (optional)'}
              className={inputCls}
            />
            <input
              type="text"
              required
              value={newWordUz}
              onChange={(e) => setNewWordUz(e.target.value)}
              placeholder={uz ? 'O‘zbekcha tarjima' : 'Uzbek translation'}
              className={inputCls}
            />
            <button
              type="submit"
              className="smooth-ease inline-flex items-center gap-2 rounded-full bg-[#10B981] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#059669]"
            >
              <Plus className="h-4 w-4" /> {uz ? 'So‘z qo‘shish' : 'Add word'}
            </button>
          </form>
        </div>
      ) : tab === 'import' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <div className="glass-panel rounded-3xl p-5">
              <p className="text-xs font-semibold text-[#6E809B]">
                {uz ? 'Qayta ishlangan rasm' : 'Images processed'}
              </p>
              <p className="mt-2 text-2xl font-extrabold text-[#0F1B2E] tabular-nums">
                {data.importSummary.imagesProcessed}
              </p>
            </div>
            <div className="glass-panel rounded-3xl p-5">
              <p className="text-xs font-semibold text-[#6E809B]">
                {uz ? 'Ajratilgan yozuvlar' : 'Entries extracted'}
              </p>
              <p className="mt-2 text-2xl font-extrabold text-[#0284C7] tabular-nums">
                {data.importSummary.totalEntriesExtracted}
              </p>
            </div>
            <div className="glass-panel rounded-3xl p-5">
              <p className="text-xs font-semibold text-[#6E809B]">
                {uz ? 'Takrorlanmas so‘zlar' : 'Unique words'}
              </p>
              <p className="mt-2 text-2xl font-extrabold text-[#059669] tabular-nums">
                {data.importSummary.uniqueEnglishWords}
              </p>
            </div>
            <div className="glass-panel rounded-3xl p-5">
              <p className="text-xs font-semibold text-[#6E809B]">
                {uz ? 'Dublikat guruhlar' : 'Duplicate groups'}
              </p>
              <p className="mt-2 text-2xl font-extrabold text-[#7C6CF0] tabular-nums">
                {data.importSummary.duplicateWordGroups}
              </p>
            </div>
            <div className="glass-panel rounded-3xl p-5">
              <p className="text-xs font-semibold text-[#6E809B]">
                {uz ? 'Tekshiruv talab' : 'Needs review'}
              </p>
              <p className="mt-2 text-2xl font-extrabold text-[#D97706] tabular-nums">
                {data.flaggedWords.length}
              </p>
            </div>
          </div>

          {data.duplicateImageGroups.length > 0 && (
            <div className="rounded-2xl border border-[#F59E0B]/35 bg-[#FFFBEB]/85 p-5 text-sm font-medium text-[#92400E]">
              {uz
                ? `Bir xil rasm fayllari aniqlandi: ${data.duplicateImageGroups.map((g) => g.join(' = ')).join(', ')}. Hech bir yozuv yashirincha o‘chirilmadi.`
                : `Identical source images detected: ${data.duplicateImageGroups.map((g) => g.join(' = ')).join(', ')}. All source traces preserved for review.`}
            </div>
          )}

          <div className="glass-panel rounded-3xl p-6">
            <h2 className="text-base font-bold text-[#0F1B2E]">
              {uz
                ? 'Qo‘lda tekshirish uchun belgilangan yozuvlar'
                : 'Flagged entries for verification'}
            </h2>
            {data.flaggedWords.length === 0 ? (
              <p className="mt-4 text-sm font-semibold text-[#059669]">
                {uz ? 'Barcha yozuvlar tasdiqlangan!' : 'All entries are verified!'}
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {data.flaggedWords.map((w) => (
                  <li
                    key={w.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/85 bg-white/70 p-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#0F1B2E]">
                        {w.englishWord}{' '}
                        <span className="font-mono text-xs text-[#6E809B]">({w.pronunciation})</span>
                      </p>
                      <p className="text-xs font-medium text-[#B45309]">
                        {w.uzbekTranslation} · {w.source.sourceImageFilename}
                      </p>
                    </div>
                    <button
                      onClick={() => handleVerifyWord(w.id)}
                      className="smooth-ease inline-flex items-center gap-1.5 rounded-full bg-[#10B981] px-4 py-2 text-xs font-bold text-white hover:bg-[#059669]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {uz ? 'Tasdiqlash' : 'Mark verified'}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : tab === 'assignments' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <form onSubmit={handleCreateAssignment} className="glass-panel space-y-3 rounded-3xl p-6">
            <h2 className="text-base font-bold text-[#0F1B2E]">
              {uz ? 'Sinfga vazifa biriktirish' : 'Assign lesson to class'}
            </h2>
            <input
              type="text"
              required
              value={asgTitle}
              onChange={(e) => setAsgTitle(e.target.value)}
              placeholder={uz ? 'Vazifa nomi' : 'Assignment title'}
              className={inputCls}
            />
            <select
              value={asgType}
              onChange={(e) => setAsgType(e.target.value as 'vocab_set' | 'grammar_tense')}
              className={inputCls}
            >
              <option value="vocab_set">{uz ? 'Lug‘at to‘plami' : 'Vocabulary set'}</option>
              <option value="grammar_tense">{uz ? 'Grammatika zamoni' : 'Grammar tense'}</option>
            </select>
            <select
              value={asgTargetId}
              onChange={(e) => setAsgTargetId(e.target.value)}
              className={inputCls}
            >
              {asgType === 'vocab_set'
                ? sets.map((s) => (
                    <option key={s.id} value={s.id}>
                      {uz ? s.titleUz : s.title}
                    </option>
                  ))
                : GRAMMAR_TENSES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
            </select>
            <input
              type="text"
              value={asgDesc}
              onChange={(e) => setAsgDesc(e.target.value)}
              placeholder={uz ? 'Qisqa izoh (ixtiyoriy)' : 'Short note (optional)'}
              className={inputCls}
            />
            <button
              type="submit"
              className="smooth-ease rounded-full bg-[#0F1B2E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
            >
              {uz ? 'Vazifa qo‘shish' : 'Create assignment'}
            </button>

            <div className="space-y-2 border-t border-[#0F1B2E]/10 pt-4">
              {data.assignments.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between text-sm font-medium text-[#0F1B2E]"
                >
                  <span>{a.title}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.teacher.deleteAssignment(a.id);
                      await onRefreshState();
                      await loadAnalytics();
                    }}
                    className="rounded-full p-1.5 text-[#6E809B] hover:bg-[#E14D6A]/10 hover:text-[#E14D6A]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </form>

          <form onSubmit={handleCreateChallenge} className="glass-panel space-y-3 rounded-3xl p-6">
            <h2 className="text-base font-bold text-[#0F1B2E]">
              {uz ? 'Kunlik yoki haftalik sinov yaratish' : 'Create daily / weekly challenge'}
            </h2>
            <input
              type="text"
              required
              value={chalTitle}
              onChange={(e) => setChalTitle(e.target.value)}
              placeholder={uz ? 'Sinov nomi' : 'Challenge title'}
              className={inputCls}
            />
            <input
              type="text"
              value={chalDesc}
              onChange={(e) => setChalDesc(e.target.value)}
              placeholder={uz ? 'Tavsif' : 'Description'}
              className={inputCls}
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={chalPeriod}
                onChange={(e) => setChalPeriod(e.target.value as 'daily' | 'weekly')}
                className={inputCls}
              >
                <option value="daily">{uz ? 'Kunlik' : 'Daily'}</option>
                <option value="weekly">{uz ? 'Haftalik' : 'Weekly'}</option>
              </select>
              <input
                type="number"
                value={chalTarget}
                onChange={(e) => setChalTarget(Number(e.target.value))}
                className={inputCls}
                placeholder="Target"
              />
              <input
                type="number"
                value={chalXp}
                onChange={(e) => setChalXp(Number(e.target.value))}
                className={inputCls}
                placeholder="XP"
              />
            </div>
            <button
              type="submit"
              className="smooth-ease rounded-full bg-[#7C6CF0] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#6252D6]"
            >
              {uz ? 'Sinov yaratish' : 'Create challenge'}
            </button>
          </form>
        </div>
      ) : (
        <form
          onSubmit={handleUpdateAdminAccount}
          className="glass-panel max-w-xl space-y-4 rounded-3xl p-6 sm:p-8"
        >
          <div>
            <h2 className="text-lg font-bold text-[#0F1B2E]">
              {uz ? 'Admin login va parolini o‘zgartirish' : 'Update admin login & password'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#6E809B]">
              {uz
                ? 'Ixtiyoriy. O‘zgarishlar mahalliy SQLite bazasida doimiy saqlanadi va server qayta ishga tushganda o‘chib ketmaydi.'
                : 'Optional. Changes persist permanently in the local SQLite database across server restarts.'}
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4C5D78]">
                {uz ? 'Joriy parol *' : 'Current password *'}
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder={uz ? 'Joriy parolni kiriting' : 'Enter current password'}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4C5D78]">
                {uz ? 'Yangi login (ixtiyoriy)' : 'New login (optional)'}
              </label>
              <input
                type="text"
                value={newAdminUsername}
                onChange={(e) => setNewAdminUsername(e.target.value)}
                placeholder={uz ? 'Masalan: admin2' : 'e.g., admin2'}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4C5D78]">
                {uz ? 'Yangi parol (ixtiyoriy)' : 'New password (optional)'}
              </label>
              <input
                type="password"
                value={newAdminPassword}
                onChange={(e) => setNewAdminPassword(e.target.value)}
                placeholder={uz ? 'Yangi parol kiriting' : 'Enter new password'}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4C5D78]">
                {uz ? 'Ko‘rinadigan ism (ixtiyoriy)' : 'Display name (optional)'}
              </label>
              <input
                type="text"
                value={newAdminName}
                onChange={(e) => setNewAdminName(e.target.value)}
                placeholder={uz ? 'Masalan: Admin' : 'e.g., Admin'}
                className={inputCls}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={accountSaving}
            className="smooth-ease rounded-full bg-[#0F1B2E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1E2E4A] disabled:opacity-60"
          >
            {accountSaving
              ? uz
                ? 'Saqlanmoqda...'
                : 'Saving...'
              : uz
                ? 'O‘zgarishlarni saqlash'
                : 'Save changes'}
          </button>
        </form>
      )}
    </div>
  );
}
