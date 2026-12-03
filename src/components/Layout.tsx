import React, { useEffect, useState } from 'react';
import {
  RotateCcw,
  Radio,
  Route,
  Briefcase,
  Trophy,
  Menu,
  X,
  Search,
  Sun,
  Moon,
  FileSignature,
  LogOut,
  UserCog,
  ChevronDown,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { StudentProfile, logout } from '../auth/authStore';
import { UserAvatar } from './auth/UserAvatar';
import { ComputedMetrics, NavView, SimulationState } from '../types/simulation';
import { OfflineIndicator } from './PWAInstallButton';
import { EPoligonLogo } from './EPoligonLogo';

interface LayoutProps {
  state: SimulationState;
  user: StudentProfile;
  metrics: ComputedMetrics;
  onNavigate: (view: NavView) => void;
  onResetDemo: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: NavView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Bosh sahifa', icon: Radio },
  { id: 'route', label: 'Ish yo‘li', icon: Route },
  { id: 'practice', label: 'Virtual amaliyot', icon: FileSignature },
  { id: 'investigation', label: 'Tergov ishi', icon: Briefcase },
  { id: 'leaderboard', label: 'Reyting', icon: Trophy },
];

// Qidiruvda bo'limlardan tashqari topiladigan narsalar
const SEARCH_EXTRA: Array<{ key: string; label: string; hint: string; view: NavView }> = [
  { key: 's-102', label: '102 xabari va guruhni yig‘ish', hint: 'Ish yo‘li · 1-bosqich', view: 'route' },
  { key: 's-joy', label: 'Voqea joyini ko‘zdan kechirish', hint: 'Ish yo‘li · 2-bosqich', view: 'route' },
  { key: 's-hujjat', label: '16 ta tergov harakati hujjatlari', hint: 'Virtual amaliyot', view: 'practice' },
  { key: 's-profil', label: 'Profil sozlamalari', hint: 'Hisob · parol · avatar', view: 'profile' },
  { key: 's-3d', label: '3D xona (eski)', hint: 'Voqea joyi', view: 'crime_scene_3d' },
];

// Dizayn tizimi (Virtual Investigator): har ekran o'z mavzusida.
// Dark — boshqaruv/obzor ekranlari; Light — protsessual hujjatlar. Hujjat varaqlari
// (protokol, rasmiy hujjat oynalari) dark ekran ichida ham data-theme="light" bilan oq varaq bo'lib chiqadi.
const VIEW_THEME: Record<NavView, 'dark' | 'light'> = {
  dashboard: 'dark',
  route: 'dark',
  profile: 'dark',
  investigation: 'dark',
  crime_scene_3d: 'dark',
  leaderboard: 'dark',
  analytics: 'dark',
  presentation: 'dark',
  practice: 'light',
};

export const Layout: React.FC<LayoutProps> = ({
  state,
  user,
  metrics,
  onNavigate,
  onResetDemo,
  children,
}) => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  // Mavzu: yorug' (standart) yoki qorong'i. Tanlov brauzerda eslab qolinadi.
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('epoligon-theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('epoligon-theme', theme);
    } catch {
      /* e'tiborsiz */
    }
    document.documentElement.dataset.theme = theme;
    // Brauzer paneli rangi sahifa foniga mos
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#090E18' : '#F5F7FA');
  }, [theme]);
  // Profil sahifasidan mavzuni almashtirish
  useEffect(() => {
    const on = (e: Event) => setTheme((e as CustomEvent<'light' | 'dark'>).detail);
    window.addEventListener('epoligon-set-theme', on);
    return () => window.removeEventListener('epoligon-set-theme', on);
  }, []);

  const handleSelectNav = (view: NavView) => {
    onNavigate(view);
    setMobileNavOpen(false);
  };
  // Menyu bandlari — haqiqiy havolalar: Ctrl/Cmd+bosish yoki o'rta tugma yangi tabda ochadi
  const navClick = (view: NavView) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    handleSelectNav(view);
  };

  const activeLabel = state.activeView === 'profile' ? 'Profil' : NAV_ITEMS.find((n) => n.id === state.activeView)?.label ?? 'E-Poligon';
  const q = query.trim().toLowerCase();
  const results = q
    ? [
        ...NAV_ITEMS.map((n) => ({ key: n.id, label: n.label, hint: 'Bo‘lim', view: n.id })),
        ...SEARCH_EXTRA,
      ].filter((r) => r.label.toLowerCase().includes(q) || r.hint.toLowerCase().includes(q))
    : [];

  return (
    <div data-theme={theme} className="simple-ui min-h-screen flex text-ds-fg overflow-x-hidden bg-ds-bg">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-ds-primary focus:text-white focus:font-semibold"
      >
        Asosiy kontentga o‘tish
      </a>
      {/* Ikonkali tor menyu (desktop) */}
      <aside className="no-print hidden lg:flex w-[88px] shrink-0 flex-col items-center gap-2 py-5 bg-ds-sidebar border-r border-ds-border sticky top-0 h-screen">
        <button type="button" onClick={() => handleSelectNav('dashboard')} className="mb-4 cursor-pointer" aria-label="Bosh sahifa">
          <EPoligonLogo size="md" />
        </button>
        <nav className="flex-1 flex flex-col items-center gap-1.5 w-full px-2" aria-label="Asosiy menyu">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = state.activeView === item.id;
            return (
              <a
                key={item.id}
                href={`?view=${item.id}`}
                onClick={navClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`group relative w-full flex flex-col items-center gap-1 py-2.5 rounded-2xl transition-colors cursor-pointer ${
                  isActive ? 'text-ds-fg' : 'text-ds-muted hover:text-ds-fg hover:bg-ds-surface-2'
                }`}
              >
                {isActive && <span className="absolute -left-2 top-1/2 -translate-y-1/2 w-1 h-8 rounded-r-full bg-ds-accent" />}
                <span
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-[background-color,box-shadow,color] ${
                    isActive ? 'bg-gradient-to-br from-ds-primary to-[#3B82F6] text-white shadow-[0_8px_24px_-8px_rgba(37,99,235,0.9)]' : ''
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <span className="text-[10.5px] font-medium leading-tight text-center px-1">{item.label}</span>
              </a>
            );
          })}
        </nav>
        <button
          type="button"
          onClick={() => setConfirmResetOpen(true)}
          title="Qayta boshlash"
          aria-label="Qayta boshlash"
          className="w-11 h-11 rounded-2xl flex items-center justify-center text-ds-muted hover:text-ds-fg hover:bg-ds-surface-2 cursor-pointer"
        >
          <RotateCcw className="w-4.5 h-4.5" />
        </button>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Yuqori qator: sarlavha, qidiruv, kursant */}
        <header className="no-print sticky top-0 z-30 bg-ds-bg/80 backdrop-blur-md">
          <div className="h-[72px] px-4 sm:px-6 lg:px-8 flex items-center gap-4">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-xl text-ds-muted hover:bg-ds-surface-2 hover:text-ds-fg cursor-pointer"
              aria-label="Menyuni ochish"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="lg:hidden"><EPoligonLogo size="sm" /></div>
            <div className="min-w-0 hidden sm:block">
              <div className="text-[11px] text-ds-muted">E-Poligon · HMQA</div>
              <div className="text-lg font-bold text-ds-fg leading-tight truncate">{activeLabel}</div>
            </div>

            <div className="relative flex-1 max-w-md mx-auto">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-ds-muted pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && results[0]) {
                    handleSelectNav(results[0].view);
                    setQuery('');
                  }
                  if (e.key === 'Escape') setQuery('');
                }}
                placeholder="Bo‘lim yoki bosqichni qidiring…"
                aria-label="Qidiruv"
                name="search"
                autoComplete="off"
                spellCheck={false}
                className="w-full h-11 pl-11 pr-4 rounded-full bg-ds-surface border border-ds-border text-sm text-ds-fg placeholder:text-ds-muted focus:outline-none focus:border-ds-accent/60 focus:ring-4 focus:ring-ds-accent/10"
              />
              {results.length > 0 && (
                <ul className="absolute left-0 right-0 top-[calc(100%+6px)] rounded-2xl bg-ds-surface border border-ds-border shadow-2xl overflow-hidden z-40">
                  {results.slice(0, 6).map((r) => (
                    <li key={r.key}>
                      <button
                        type="button"
                        onClick={() => {
                          handleSelectNav(r.view);
                          setQuery('');
                        }}
                        className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left text-sm hover:bg-ds-surface-2 cursor-pointer"
                      >
                        <span className="text-ds-fg">{r.label}</span>
                        <span className="text-[11px] text-ds-muted">{r.hint}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                aria-label={theme === 'dark' ? 'Yorug‘ mavzuga o‘tish' : 'Qorong‘i mavzuga o‘tish'}
                title={theme === 'dark' ? 'Yorug‘ mavzu' : 'Qorong‘i mavzu'}
                className="relative w-11 h-11 rounded-full bg-ds-surface border border-ds-border flex items-center justify-center text-ds-fg hover:border-ds-accent/60 transition-colors cursor-pointer overflow-hidden"
              >
                <Sun className={`absolute w-5 h-5 text-amber-500 transition-[color,background-color,border-color,box-shadow,transform,opacity] duration-500 ${theme === 'light' ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0'}`} />
                <Moon className={`absolute w-5 h-5 text-blue-300 transition-[color,background-color,border-color,box-shadow,transform,opacity] duration-500 ${theme === 'dark' ? 'rotate-0 scale-100 opacity-100' : 'rotate-90 scale-0 opacity-0'}`} />
              </button>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  className="flex items-center gap-3 rounded-full pl-1 pr-2 py-1 hover:bg-ds-surface-2 cursor-pointer"
                >
                  <div className="text-right leading-tight hidden md:block">
                    <div className="text-sm font-semibold text-ds-fg">{state.studentName}</div>
                    <div className="text-[11px] text-ds-muted font-mono">{state.studentGroup}</div>
                  </div>
                  <UserAvatar user={user} />
                  <ChevronDown className={`w-4 h-4 text-ds-muted transition-transform hidden sm:block ${menuOpen ? 'rotate-180' : ''}`} />
                </button>
                <AnimatePresence>
                  {menuOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                      <motion.div
                        role="menu"
                        initial={{ opacity: 0, y: -8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.96 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 top-[calc(100%+8px)] z-50 w-64 origin-top-right rounded-2xl bg-ds-surface border border-ds-border shadow-2xl p-2"
                      >
                        <div className="flex items-center gap-3 px-2 py-2.5">
                          <UserAvatar user={user} />
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-ds-fg truncate">{state.studentName}</div>
                            <div className="text-[11px] text-ds-muted truncate">{user.login}</div>
                          </div>
                        </div>
                        <div className="h-px bg-ds-border my-1" />
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            handleSelectNav('profile');
                            setMenuOpen(false);
                          }}
                          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-ds-fg hover:bg-ds-surface-2 cursor-pointer"
                        >
                          <UserCog className="w-4 h-4 text-ds-accent" /> Profil sozlamalari
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenuOpen(false);
                            logout();
                          }}
                          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-ds-danger hover:bg-ds-danger/10 cursor-pointer"
                        >
                          <LogOut className="w-4 h-4" /> Chiqish
                        </button>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </header>

        {/* Mobil menyu */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setMobileNavOpen(false)} />
            <aside className="relative z-50 w-72 max-w-[85vw] bg-ds-sidebar text-ds-fg flex flex-col h-full border-r border-ds-border overscroll-contain pt-[env(safe-area-inset-top)]" aria-label="Mobil menyu">
              <div className="p-4 flex items-center justify-between">
                <EPoligonLogo size="sm" />
                <button type="button" onClick={() => setMobileNavOpen(false)} className="p-2 rounded-xl text-ds-muted hover:bg-ds-surface-2 cursor-pointer" aria-label="Yopish">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = state.activeView === item.id;
                  return (
                    <a
                      key={item.id}
                      href={`?view=${item.id}`}
                      onClick={navClick(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full flex items-center gap-3 px-3 py-3 rounded-2xl text-left cursor-pointer transition-colors ${isActive ? 'bg-ds-primary text-white' : 'text-ds-muted hover:bg-ds-surface-2 hover:text-ds-fg'}`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="text-sm font-medium">{item.label}</span>
                    </a>
                  );
                })}
              </nav>
              <div className="p-4 border-t border-ds-border space-y-2">
                <button type="button" onClick={() => handleSelectNav('profile')} className="w-full flex items-center gap-3 px-3 py-3 rounded-2xl text-left text-sm font-medium text-ds-fg hover:bg-ds-surface-2 cursor-pointer">
                  <UserAvatar user={user} /> Profil sozlamalari
                </button>
                <button type="button" onClick={() => setConfirmResetOpen(true)} className="inline-flex items-center gap-1.5 text-xs font-medium text-ds-muted hover:text-ds-fg cursor-pointer">
                  <RotateCcw className="w-3.5 h-3.5" /> Qayta boshlash
                </button>
                <p className="text-[11px] text-ds-muted leading-snug">O‘quv trenajyori: barcha ishlar o‘ylab topilgan, real tizimlarga ulanmagan.</p>
              </div>
            </aside>
          </div>
        )}

        {/* Asosiy maydon */}
        <div data-theme={theme === 'dark' ? VIEW_THEME[state.activeView] : 'light'} className="flex-1 min-w-0 flex bg-ds-bg text-ds-fg transition-colors duration-300">
          <main
            id="main-content"
            tabIndex={-1}
            data-view={state.activeView}
            className={
              state.activeView === 'crime_scene_3d'
                ? 'flex-1 min-w-0 px-3 sm:px-4 lg:px-8 pb-8 pt-2 w-full'
                : state.activeView === 'presentation'
                  ? 'flex-1 min-w-0 px-3 sm:px-5 lg:px-8 pb-8 pt-2 max-w-[1440px] mx-auto w-full'
                  : 'flex-1 min-w-0 px-4 sm:px-6 lg:px-8 pb-10 pt-2 max-w-[1360px] mx-auto w-full'
            }
          >
            {children}
          </main>
        </div>
        <p className="no-print px-8 pb-4 text-[11px] text-ds-muted hidden lg:block">
          O‘quv trenajyori: barcha ishlar o‘ylab topilgan, real tizimlarga ulanmagan.
        </p>
      </div>

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator />

      {/* Reset Demo Confirmation Modal */}
      {confirmResetOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overscroll-contain" role="dialog" aria-modal="true" aria-labelledby="reset-title">
          <div className="bg-ds-surface border border-ds-border rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 id="reset-title" className="text-lg font-bold text-ds-fg">
              Simulyatsiyani qayta boshlaysizmi?
            </h3>
            <p className="mt-2 text-sm text-ds-muted leading-relaxed">
              Barcha natijalar o‘chadi va ish eng boshidan boshlanadi.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-4 py-2 text-sm font-medium text-ds-muted bg-ds-surface-2 border border-ds-border rounded-lg hover:bg-ds-surface-2 cursor-pointer"
              >
                Bekor qilish
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetDemo();
                  setConfirmResetOpen(false);
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-red-700 hover:bg-red-800 rounded-lg cursor-pointer"
              >
                Ha, qayta boshlash
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
