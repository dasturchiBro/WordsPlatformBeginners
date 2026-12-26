import { useState, type FormEvent } from 'react';
import { api, setStoredToken, type ApiUser } from '../lib/api';

interface AuthViewProps {
  publicSummary: { totalSets: number; totalEntries: number; uniqueWords: number } | null;
  onAuthenticated: (user: ApiUser) => void;
}

export function AuthView({ publicSummary, onAuthenticated }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const cleanUser = username.trim().toLowerCase().replace(/\s+/g, '');
      if (mode === 'register') {
        const res = await api.register({
          name: name.trim(),
          username: cleanUser,
          password,
          avatarId: 'sakura',
        });
        setStoredToken(res.token);
        onAuthenticated(res.user);
      } else {
        const res = await api.login({ username: cleanUser, password });
        setStoredToken(res.token);
        onAuthenticated(res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik yuz berdi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="blossom-canvas relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden px-5 py-12 text-[#0F1B2E]">
      {/* Subtle floating cherry blossom petals */}
      <div aria-hidden="true" className="sakura-petal" style={{ left: '12%', animationDuration: '18s', animationDelay: '0s' }} />
      <div aria-hidden="true" className="sakura-petal" style={{ left: '34%', animationDuration: '23s', animationDelay: '-7s' }} />
      <div aria-hidden="true" className="sakura-petal" style={{ left: '68%', animationDuration: '20s', animationDelay: '-4s' }} />
      <div aria-hidden="true" className="sakura-petal" style={{ left: '84%', animationDuration: '25s', animationDelay: '-12s' }} />

      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center text-center">
        <p className="text-sm font-semibold tracking-wide text-[#0F1B2E]/75">
          VOCABVERSE
        </p>

        <h1 className="mt-5 text-4xl sm:text-6xl font-semibold tracking-[-0.03em] leading-[1.06] text-[#0F1B2E]">
          Learn <span className="text-[#0F1B2E]/42">English</span>{' '}
          <span className="text-[#0F1B2E]/42">with</span> Ease
        </h1>

        <p className="mt-4 max-w-lg text-sm sm:text-base leading-relaxed text-[#4C5D78]">
          {publicSummary
            ? `${publicSummary.totalSets} ta to‘plam, ${publicSummary.uniqueWords} ta asosiy so‘z va 12 ta grammatika zamoni — barchasi o‘yin orqali oson o‘rganiladi.`
            : '26 ta to‘plam, 831 ta asosiy so‘z va 12 ta grammatika zamoni — barchasi o‘yin orqali oson o‘rganiladi.'}
        </p>

        {/* Frosted glass simple auth card */}
        <section className="glass-panel mt-9 w-full max-w-md rounded-[28px] p-6 sm:p-8 text-left">
          <div className="grid grid-cols-2 gap-1 rounded-full bg-[#0F1B2E]/6 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`smooth-ease rounded-full py-2 text-xs sm:text-sm font-semibold whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-white text-[#0F1B2E] shadow-sm'
                  : 'text-[#4C5D78] hover:text-[#0F1B2E]'
              }`}
            >
              Ro‘yxatdan o‘tish
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`smooth-ease rounded-full py-2 text-xs sm:text-sm font-semibold whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-white text-[#0F1B2E] shadow-sm'
                  : 'text-[#4C5D78] hover:text-[#0F1B2E]'
              }`}
            >
              Kirish
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-3.5">
            {mode === 'register' && (
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ismingiz"
                className="w-full rounded-full border border-[#0F1B2E]/10 bg-white/85 px-5 py-3.5 text-sm text-[#0F1B2E] placeholder-[#7C8DA6] shadow-sm focus:border-[#0EA5E9] focus:outline-none"
              />
            )}

            <input
              type="text"
              required
              autoCapitalize="none"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Login (masalan: dilnoza)"
              className="w-full rounded-full border border-[#0F1B2E]/10 bg-white/85 px-5 py-3.5 text-sm text-[#0F1B2E] placeholder-[#7C8DA6] shadow-sm focus:border-[#0EA5E9] focus:outline-none"
            />

            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Parol"
              className="w-full rounded-full border border-[#0F1B2E]/10 bg-white/85 px-5 py-3.5 text-sm text-[#0F1B2E] placeholder-[#7C8DA6] shadow-sm focus:border-[#0EA5E9] focus:outline-none"
            />

            {error && (
              <p className="rounded-2xl border border-[#E14D6A]/25 bg-[#E14D6A]/10 px-4 py-2.5 text-xs font-medium text-[#B92B4A]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="smooth-ease mt-1 w-full rounded-full bg-[#0F1B2E] py-3.5 text-sm font-semibold text-white shadow-md hover:bg-[#1C2F4C] disabled:opacity-60"
            >
              {loading
                ? 'Kutilmoqda...'
                : mode === 'register'
                  ? 'Boshlash'
                  : 'Kirish'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
