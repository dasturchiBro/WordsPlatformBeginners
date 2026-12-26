/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Component, useCallback, useEffect, useState, type ReactNode } from 'react';
import { LogOut, Menu, User, Volume2, VolumeX, X } from 'lucide-react';
import { AuthView } from './components/AuthView';
import { DashboardView } from './components/DashboardView';
import { GamesHub } from './components/GamesHub';
import { GrammarView } from './components/GrammarView';
import { TeacherView } from './components/TeacherView';
import { VocabularyView } from './components/VocabularyView';
import { api, setStoredToken, type AppStatePayload } from './lib/api';
import { soundEngine } from './lib/audio';
import type { GameMode, GrammarTenseId, LanguageCode } from './types/vocabverse';

type AppView = 'games' | 'vocabulary' | 'grammar' | 'dashboard' | 'teacher';

const SAKURA_PETALS = [
  { left: '8%', delay: '0s', duration: '18s' },
  { left: '22%', delay: '-6s', duration: '22s' },
  { left: '39%', delay: '-11s', duration: '19s' },
  { left: '56%', delay: '-3s', duration: '24s' },
  { left: '71%', delay: '-14s', duration: '20s' },
  { left: '84%', delay: '-8s', duration: '23s' },
  { left: '93%', delay: '-16s', duration: '21s' },
];

class AppErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="blossom-canvas flex min-h-screen items-center justify-center p-6 text-center text-[#0F1B2E]">
          <div className="glass-panel max-w-md rounded-3xl p-8">
            <h1 className="text-xl font-bold">Xatolik yuz berdi</h1>
            <p className="mt-2 text-sm text-[#4C5D78]">
              Sahifani qayta yuklang. Muammo takrorlansa, qayta urinib ko‘ring.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 rounded-full bg-[#0F1B2E] px-6 py-2.5 text-sm font-semibold text-white"
            >
              Qayta yuklash
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [state, setState] = useState<AppStatePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [publicSummary, setPublicSummary] = useState<{
    totalSets: number;
    totalEntries: number;
    uniqueWords: number;
  } | null>(null);
  const [view, setView] = useState<AppView>('games');
  const [language, setLanguage] = useState<LanguageCode>('uz');
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [gameInitMode, setGameInitMode] = useState<GameMode | null>(null);
  const [vocabInitSetId, setVocabInitSetId] = useState<string | undefined>(undefined);
  const [grammarInitTenseId, setGrammarInitTenseId] = useState<string | undefined>(undefined);

  const loadState = useCallback(async () => {
    try {
      const payload = await api.getState();
      setState(payload);
      setLanguage(payload.user.preferredLanguage || 'uz');
    } catch {
      setState(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void api.getPublicSummary().then(setPublicSummary).catch(() => {});
    void loadState();
  }, [loadState]);

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    setStoredToken(null);
    setState(null);
    setView('games');
    setGameInitMode(null);
    setMobileMenuOpen(false);
  };

  const handleToggleLanguage = async () => {
    const next: LanguageCode = language === 'uz' ? 'en' : 'uz';
    setLanguage(next);
    if (state) {
      try {
        const res = await api.updatePreferences({ preferredLanguage: next });
        setState((prev) => (prev ? { ...prev, user: res.user } : prev));
      } catch {
        // ignore
      }
    }
  };

  const handleWordReviewed = async (wordId: string, isCorrect: boolean, responseTimeMs: number) => {
    try {
      const res = await api.reviewWord(wordId, isCorrect, responseTimeMs);
      setState((prev) =>
        prev
          ? {
              ...prev,
              user: res.user,
              wordProgress: { ...prev.wordProgress, [wordId]: res.progress },
            }
          : prev
      );
    } catch {
      // ignore transient network errors during play
    }
  };

  const handleToggleFavorite = async (wordId: string) => {
    try {
      const res = await api.toggleFavorite(wordId);
      setState((prev) =>
        prev
          ? {
              ...prev,
              wordProgress: { ...prev.wordProgress, [wordId]: res.progress },
            }
          : prev
      );
    } catch {
      // ignore
    }
  };

  const handleSessionComplete = async (
    mode: GameMode,
    total: number,
    correct: number,
    completedAllStages?: boolean
  ) => {
    try {
      const res = await api.submitGameSession({
        mode,
        totalQuestions: total,
        correctCount: correct,
        completedAllStages,
      });
      setState((prev) =>
        prev
          ? {
              ...prev,
              user: res.user,
              recentActivities: res.recentActivities,
            }
          : prev
      );
    } catch {
      // ignore
    }
  };

  const handleCompleteGrammar = async (tenseId: GrammarTenseId, accuracy: number) => {
    try {
      const res = await api.submitGrammar(tenseId, accuracy);
      setState((prev) =>
        prev
          ? {
              ...prev,
              user: res.user,
              grammarProgress: { ...prev.grammarProgress, [tenseId]: res.grammarProgress },
            }
          : prev
      );
    } catch {
      // ignore
    }
  };

  const handleUpdateDailyGoal = async (goal: number) => {
    try {
      const res = await api.updatePreferences({ dailyGoalWords: goal });
      setState((prev) => (prev ? { ...prev, user: res.user } : prev));
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="blossom-canvas flex min-h-screen items-center justify-center text-[#4C5D78]">
        <p className="text-sm font-semibold tracking-wider">VOCABVERSE</p>
      </div>
    );
  }

  if (!state) {
    return (
      <AppErrorBoundary>
        <AuthView
          publicSummary={publicSummary}
          onAuthenticated={async () => {
            setLoading(true);
            setView('games');
            await loadState();
          }}
        />
      </AppErrorBoundary>
    );
  }

  const uz = language === 'uz';
  const isTeacher = state.user.role === 'teacher';
  const grammarCompleted = Object.values(state.grammarProgress).filter((g) => g.completed).length;
  const dueForReviewCount = Object.values(state.wordProgress).filter(
    (p) => p.incorrectCount > 0 && p.status !== 'mastered'
  ).length;

  const centerNavItems: Array<{ id: AppView; label: string }> = [
    { id: 'games', label: uz ? 'O‘yinlar' : 'Games' },
    { id: 'vocabulary', label: uz ? 'Lug‘at' : 'Vocabulary' },
    { id: 'grammar', label: uz ? 'Grammatika' : 'Grammar' },
    ...(isTeacher ? [{ id: 'teacher' as AppView, label: uz ? 'Ustoz' : 'Teacher' }] : []),
  ];

  return (
    <AppErrorBoundary>
      <div className="blossom-canvas relative min-h-screen w-full text-[#0F1B2E]">
        {/* Subtle floating Japanese cherry blossom petals */}
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
          {SAKURA_PETALS.map((petal, idx) => (
            <span
              key={idx}
              className="sakura-petal"
              style={{
                left: petal.left,
                animationDelay: petal.delay,
                animationDuration: petal.duration,
              }}
            />
          ))}
        </div>

        {/* Floating Daylight Frosted Navigation Bar (matches reference UI layout) */}
        <header className="sticky top-0 z-30 px-4 pt-4 sm:px-8">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
            {/* Left: Single wordmark */}
            <button
              onClick={() => {
                soundEngine.playClick();
                setGameInitMode(null);
                setView('games');
              }}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-base font-extrabold tracking-tight text-[#0F1B2E] sm:text-lg"
            >
              <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-br from-[#F4A4C0] to-[#0EA5E9]" />
              <span>VOCABVERSE</span>
            </button>

            {/* Center: Translucent frosted floating navigation pill */}
            <nav
              aria-label="Primary navigation"
              className="glass-nav hidden items-center gap-1 rounded-full px-2 py-1.5 md:flex"
            >
              {centerNavItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    soundEngine.playClick();
                    if (item.id === 'games') setGameInitMode(null);
                    setView(item.id);
                  }}
                  className={`smooth-ease shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold ${
                    view === item.id
                      ? 'bg-white text-[#0F1B2E] shadow-sm'
                      : 'text-[#4C5D78] hover:bg-white/60 hover:text-[#0F1B2E]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            {/* Right: Kabinet pill CTA + compact controls */}
            <div className="flex shrink-0 items-center gap-2">
              <button
                onClick={handleToggleLanguage}
                className="smooth-ease hidden whitespace-nowrap rounded-full border border-white/80 bg-white/55 px-2.5 py-1.5 text-xs font-bold text-[#4C5D78] backdrop-blur-md hover:bg-white hover:text-[#0F1B2E] sm:inline-flex"
              >
                {language.toUpperCase()}
              </button>
              <button
                onClick={() => setMuted(soundEngine.toggleMute())}
                aria-label="Toggle sound"
                className="smooth-ease hidden rounded-full border border-white/80 bg-white/55 p-2 text-[#4C5D78] backdrop-blur-md hover:bg-white hover:text-[#0F1B2E] sm:inline-flex"
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>

              {/* Kabinet strictly on the RIGHT side */}
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setView('dashboard');
                }}
                className={`smooth-ease inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold sm:px-5 sm:text-sm ${
                  view === 'dashboard'
                    ? 'bg-[#0F1B2E] text-white shadow-md'
                    : 'pill-action'
                }`}
              >
                <User className="h-3.5 w-3.5" />
                <span>{uz ? 'Kabinet' : 'Dashboard'}</span>
              </button>

              <button
                onClick={handleLogout}
                title={uz ? 'Chiqish' : 'Sign out'}
                aria-label={uz ? 'Chiqish' : 'Sign out'}
                className="smooth-ease hidden rounded-full border border-white/80 bg-white/55 p-2 text-[#4C5D78] backdrop-blur-md hover:bg-white hover:text-[#E14D6A] md:inline-flex"
              >
                <LogOut className="h-4 w-4" />
              </button>

              <button
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Menu"
                className="glass-nav rounded-full p-2 text-[#0F1B2E] md:hidden"
              >
                {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <div className="glass-panel mt-3 flex flex-col gap-1 rounded-3xl p-3 md:hidden">
              {centerNavItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    if (item.id === 'games') setGameInitMode(null);
                    setView(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`rounded-2xl px-4 py-2.5 text-left text-sm font-semibold ${
                    view === item.id ? 'bg-white text-[#0F1B2E] shadow-sm' : 'text-[#4C5D78]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <button
                onClick={() => {
                  setView('dashboard');
                  setMobileMenuOpen(false);
                }}
                className={`rounded-2xl px-4 py-2.5 text-left text-sm font-semibold ${
                  view === 'dashboard' ? 'bg-white text-[#0F1B2E] shadow-sm' : 'text-[#4C5D78]'
                }`}
              >
                {uz ? 'Kabinet' : 'Dashboard'}
              </button>
              <div className="mt-1 flex items-center justify-between border-t border-[#0F1B2E]/10 px-2 pt-2">
                <button
                  onClick={handleToggleLanguage}
                  className="rounded-full bg-white/75 px-3 py-1.5 text-xs font-bold text-[#0F1B2E]"
                >
                  {language.toUpperCase()}
                </button>
                <button
                  onClick={() => setMuted(soundEngine.toggleMute())}
                  className="rounded-full bg-white/75 p-2 text-[#0F1B2E]"
                  aria-label="Toggle sound"
                >
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
                <button
                  onClick={handleLogout}
                  className="rounded-full bg-[#E14D6A]/12 px-3 py-1.5 text-xs font-bold text-[#C22F4D]"
                >
                  {uz ? 'Chiqish' : 'Sign out'}
                </button>
              </div>
            </div>
          )}
        </header>

        <main className="relative z-10">
          {view === 'games' && (
            <GamesHub
              language={language}
              sets={state.sets}
              words={state.words}
              wordProgress={state.wordProgress}
              initialMode={gameInitMode}
              initialSetId={vocabInitSetId}
              onWordReviewed={handleWordReviewed}
              onSessionComplete={handleSessionComplete}
            />
          )}
          {view === 'vocabulary' && (
            <VocabularyView
              language={language}
              sets={state.sets}
              words={state.words}
              wordProgress={state.wordProgress}
              initialSetId={vocabInitSetId}
              onToggleFavorite={handleToggleFavorite}
              onStartSetGame={(setId) => {
                setVocabInitSetId(setId);
                setGameInitMode('word_quiz');
                setView('games');
              }}
            />
          )}
          {view === 'grammar' && (
            <GrammarView
              language={language}
              grammarProgress={state.grammarProgress}
              initialTenseId={grammarInitTenseId}
              onCompleteGrammar={handleCompleteGrammar}
            />
          )}
          {view === 'dashboard' && (
            <DashboardView
              user={state.user}
              language={language}
              totalWords={state.words.length}
              grammarCompleted={grammarCompleted}
              dueForReviewCount={dueForReviewCount}
              recentActivities={state.recentActivities}
              assignments={state.assignments}
              challenges={state.challenges}
              leaderboardEnabled={state.leaderboardEnabled}
              leaderboard={state.leaderboard}
              onUpdateDailyGoal={handleUpdateDailyGoal}
              onNavigate={(target, payload) => {
                if (target === 'vocabulary') setVocabInitSetId(payload);
                if (target === 'grammar') setGrammarInitTenseId(payload);
                if (target === 'games') setGameInitMode((payload as GameMode) ?? null);
                setView(target);
              }}
            />
          )}
          {view === 'teacher' && isTeacher && (
            <TeacherView
              language={language}
              sets={state.sets}
              onRefreshState={loadState}
            />
          )}
        </main>
      </div>
    </AppErrorBoundary>
  );
}
