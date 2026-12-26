import {
  ArrowRight,
  Award,
  BookOpen,
  Compass,
  Crown,
  Flame,
  Keyboard,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { ACHIEVEMENTS } from '../data/achievements';
import type {
  ActivityItem,
  ApiUser,
  AssignmentItem,
  ChallengeItem,
  LeaderboardEntry,
} from '../lib/api';
import type { LanguageCode } from '../types/vocabverse';

interface DashboardViewProps {
  user: ApiUser;
  language: LanguageCode;
  totalWords: number;
  grammarCompleted: number;
  dueForReviewCount: number;
  recentActivities: ActivityItem[];
  assignments: AssignmentItem[];
  challenges: ChallengeItem[];
  leaderboardEnabled: boolean;
  leaderboard: LeaderboardEntry[];
  onNavigate: (view: 'dashboard' | 'vocabulary' | 'grammar' | 'games' | 'teacher', payload?: string) => void;
  onUpdateDailyGoal: (goal: number) => void;
}

const ICON_MAP = {
  sparkles: Sparkles,
  book: BookOpen,
  target: Target,
  flame: Flame,
  keyboard: Keyboard,
  compass: Compass,
  crown: Crown,
};

export function DashboardView({
  user,
  language,
  totalWords,
  grammarCompleted,
  dueForReviewCount,
  recentActivities,
  assignments,
  challenges,
  leaderboardEnabled,
  leaderboard,
  onNavigate,
  onUpdateDailyGoal,
}: DashboardViewProps) {
  const uz = language === 'uz';
  const dailyPct = Math.min(
    100,
    Math.round((user.dailyWordsCount / Math.max(1, user.dailyGoalWords)) * 100)
  );
  const ringCircumference = 2 * Math.PI * 36;
  const ringOffset = ringCircumference * (1 - dailyPct / 100);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-5 pb-16 pt-8 sm:px-8">
      {/* Hero progress summary */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="glass-panel flex flex-col justify-between rounded-3xl p-7 sm:p-8 lg:col-span-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#0284C7]">
              {uz ? 'Shaxsiy kabinet' : 'Your learning cabinet'}
            </p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#0F1B2E] sm:text-4xl">
              {uz ? (
                <>
                  Salom, <span className="text-[#0F1B2E]/50">{user.name}!</span>
                </>
              ) : (
                <>
                  Welcome, <span className="text-[#0F1B2E]/50">{user.name}!</span>
                </>
              )}
            </h1>
            <p className="mt-2 text-sm text-[#4C5D78] tabular-nums">
              {uz
                ? `Daraja ${user.level} · ${user.levelTitleUz} · ${user.xp} XP`
                : `Level ${user.level} · ${user.levelTitleEn} · ${user.xp} XP`}
            </p>

            {/* Level progress bar */}
            <div className="mt-6">
              <div className="flex items-center justify-between text-xs font-medium text-[#6E809B] tabular-nums">
                <span>{uz ? 'Keyingi darajagacha' : 'Next level progress'}</span>
                <span>
                  {user.currentLevelXp} / {user.nextLevelXp} XP
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#0F1B2E]/8">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#E26D93] via-[#0EA5E9] to-[#10B981] transition-all duration-300"
                  style={{ width: `${user.levelProgressPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigate('games', dueForReviewCount > 0 ? 'word_quiz' : 'daily_boss')}
              className="smooth-ease flex items-center gap-2 whitespace-nowrap rounded-full bg-[#0F1B2E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1E2E4A]"
            >
              <span>
                {dueForReviewCount > 0
                  ? uz
                    ? `Takrorlash (${dueForReviewCount} so‘z)`
                    : `Review (${dueForReviewCount})`
                  : uz
                    ? 'Kunlik sinovni boshlash'
                    : 'Start Daily Challenge'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => onNavigate('games')}
              className="pill-action smooth-ease whitespace-nowrap rounded-full px-5 py-3 text-sm font-semibold"
            >
              {uz ? 'Barcha o‘yinlar' : 'All games'}
            </button>
          </div>
        </div>

        {/* Daily goal ring card */}
        <div className="glass-panel flex flex-col items-center justify-center rounded-3xl p-7 text-center lg:col-span-4">
          <div className="relative h-28 w-28">
            <svg className="h-28 w-28 -rotate-90" viewBox="0 0 88 88">
              <circle cx="44" cy="44" r="36" stroke="rgba(15,27,46,0.08)" strokeWidth="8" fill="none" />
              <circle
                cx="44"
                cy="44"
                r="36"
                stroke="#10B981"
                strokeWidth="8"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="transition-all duration-300"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center tabular-nums">
              <span className="text-xl font-extrabold text-[#0F1B2E]">{dailyPct}%</span>
              <span className="text-[11px] font-medium text-[#6E809B]">
                {user.dailyWordsCount}/{user.dailyGoalWords}
              </span>
            </div>
          </div>

          <h2 className="mt-4 text-base font-bold text-[#0F1B2E]">
            {uz ? 'Kunlik maqsad' : 'Daily goal'}
          </h2>
          <p className="mt-1 text-xs text-[#6E809B]">
            {uz
              ? `${user.dailyWordsCount} / ${user.dailyGoalWords} so‘z bajarildi`
              : `${user.dailyWordsCount} / ${user.dailyGoalWords} words practiced`}
          </p>

          <div className="mt-4 flex items-center gap-1 rounded-full border border-white/85 bg-white/70 p-1">
            {[10, 15, 20, 30].map((goal) => (
              <button
                key={goal}
                onClick={() => onUpdateDailyGoal(goal)}
                className={`rounded-full px-3 py-1 text-xs font-bold tabular-nums transition-colors ${
                  user.dailyGoalWords === goal
                    ? 'bg-[#0F1B2E] text-white'
                    : 'text-[#4C5D78] hover:text-[#0F1B2E]'
                }`}
              >
                {goal}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Core progress strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="glass-panel rounded-3xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#6E809B]">
            <span>{uz ? 'Kunlik seriya' : 'Current streak'}</span>
            <Flame className="h-4 w-4 text-[#F97316]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0F1B2E] tabular-nums">
            {user.currentStreak} {uz ? 'kun' : 'days'}
          </p>
        </div>
        <div className="glass-panel rounded-3xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#6E809B]">
            <span>{uz ? 'O‘rganilgan so‘zlar' : 'Words learned'}</span>
            <BookOpen className="h-4 w-4 text-[#0EA5E9]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0F1B2E] tabular-nums">
            {user.wordsLearned}{' '}
            <span className="text-sm font-medium text-[#6E809B]">/ {totalWords}</span>
          </p>
        </div>
        <div className="glass-panel rounded-3xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#6E809B]">
            <span>{uz ? 'O‘zlashtirilgan' : 'Words mastered'}</span>
            <Award className="h-4 w-4 text-[#10B981]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0F1B2E] tabular-nums">
            {user.wordsMastered}
          </p>
        </div>
        <div className="glass-panel rounded-3xl p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#6E809B]">
            <span>{uz ? 'Grammatika' : 'Grammar tenses'}</span>
            <Sparkles className="h-4 w-4 text-[#7C6CF0]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0F1B2E] tabular-nums">
            {grammarCompleted}{' '}
            <span className="text-sm font-medium text-[#6E809B]">/ 12</span>
          </p>
        </div>
      </section>

      {/* Missions, Achievements, Recent activity & Leaderboard */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="glass-panel rounded-3xl p-6">
            <h2 className="text-lg font-bold text-[#0F1B2E]">
              {uz ? 'Vazifalar va kunlik missiyalar' : 'Assignments & missions'}
            </h2>
            <div className="mt-4 space-y-3">
              {challenges.map((ch) => (
                <div
                  key={ch.id}
                  className="flex items-center justify-between gap-4 border-b border-[#0F1B2E]/8 pb-3 last:border-b-0 last:pb-0"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#0F1B2E]">{ch.title}</p>
                    <p className="mt-0.5 text-xs text-[#6E809B]">{ch.descriptionUz}</p>
                  </div>
                  <span className="shrink-0 whitespace-nowrap text-xs font-bold text-[#059669] tabular-nums">
                    +{ch.xpReward} XP
                  </span>
                </div>
              ))}
              {assignments.map((asg) => (
                <button
                  key={asg.id}
                  onClick={() =>
                    onNavigate(asg.type === 'grammar_tense' ? 'grammar' : 'vocabulary', asg.targetId)
                  }
                  className="smooth-ease flex w-full items-center justify-between gap-4 rounded-2xl border border-white/85 bg-white/70 p-3.5 text-left hover:bg-white"
                >
                  <div>
                    <p className="text-sm font-bold text-[#0F1B2E]">{asg.title}</p>
                    <p className="mt-0.5 text-xs text-[#6E809B]">
                      {asg.descriptionUz || (uz ? 'Ustoz Amina vazifasi' : 'Assigned by Amina')}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#0284C7]" />
                </button>
              ))}
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-6">
            <h2 className="text-lg font-bold text-[#0F1B2E]">
              {uz ? 'Yutuqlar va nishonlar' : 'Achievements'}
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {ACHIEVEMENTS.map((ach) => {
                const Icon = ICON_MAP[ach.icon];
                const unlocked = user.achievements.includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`flex items-start gap-3 rounded-2xl border p-4 ${
                      unlocked
                        ? 'border-[#10B981]/35 bg-[#10B981]/10'
                        : 'border-white/75 bg-white/50 opacity-75'
                    }`}
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        unlocked ? 'bg-[#10B981]/20 text-[#059669]' : 'bg-[#0F1B2E]/6 text-[#6E809B]'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#0F1B2E]">
                        {uz ? ach.titleUz : ach.titleEn}
                      </p>
                      <p className="mt-0.5 text-xs text-[#4C5D78]">
                        {uz ? ach.descUz : ach.descEn} · +{ach.xpBonus} XP
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <div className="glass-panel rounded-3xl p-6">
            <h2 className="text-lg font-bold text-[#0F1B2E]">
              {uz ? 'So‘nggi faoliyat' : 'Recent activity'}
            </h2>
            {recentActivities.length === 0 ? (
              <p className="mt-4 text-sm text-[#6E809B]">
                {uz
                  ? 'Hali mashqlar bajarilmagan. Birinchi o‘yin yoki grammatika darsini boshlang.'
                  : 'No activities yet. Start your first game or grammar lesson.'}
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {recentActivities.slice(0, 6).map((act) => (
                  <li
                    key={act.id}
                    className="flex items-center justify-between gap-3 border-b border-[#0F1B2E]/8 pb-3 last:border-b-0 last:pb-0"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#0F1B2E]">
                        {uz ? act.labelUz : act.labelEn}
                      </p>
                      <p className="text-xs text-[#6E809B]">
                        {new Date(act.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-bold text-[#0284C7] tabular-nums">
                      +{act.xpEarned} XP
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {leaderboardEnabled && (
            <div className="glass-panel rounded-3xl p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#0F1B2E]">
                  {uz ? 'Reyting jadvali' : 'Leaderboard'}
                </h2>
                <Trophy className="h-4 w-4 text-[#10B981]" />
              </div>
              {leaderboard.length === 0 ? (
                <p className="mt-4 text-sm text-[#6E809B]">
                  {uz
                    ? 'Hozircha o‘quvchilar reytingi shakllanmagan.'
                    : 'No student scores recorded yet.'}
                </p>
              ) : (
                <ol className="mt-4 space-y-2.5">
                  {leaderboard.slice(0, 8).map((entry, idx) => (
                    <li
                      key={entry.username}
                      className={`flex items-center justify-between rounded-2xl px-3.5 py-2.5 ${
                        entry.username === user.username
                          ? 'border border-[#0EA5E9]/35 bg-[#0EA5E9]/10'
                          : 'bg-white/60'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-5 text-xs font-bold text-[#6E809B] tabular-nums">
                          {idx + 1}.
                        </span>
                        <span className="text-sm font-semibold text-[#0F1B2E]">
                          @{entry.username}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-[#0284C7] tabular-nums">
                        {entry.xp} XP · Lv {entry.level}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
