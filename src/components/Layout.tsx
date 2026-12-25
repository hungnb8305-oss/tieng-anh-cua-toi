import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  BookPlus,
  Bookmark,
  ClipboardList,
  Flame,
  Info,
  Mic,
  Monitor,
  Moon,
  Sun,
  WifiOff,
} from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { ThemePreference } from '../services/storage';
import { PwaInstallBanner } from './PwaInstallBanner';

const THEME_CYCLE: ThemePreference[] = ['system', 'light', 'dark'];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { stats, hardWords, customDueCount, theme, setTheme } = useStudy();
  const location = useLocation();
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleCycleTheme = () => {
    const idx = THEME_CYCLE.indexOf(theme);
    const next = THEME_CYCLE[(idx + 1) % THEME_CYCLE.length];
    void setTheme(next);
  };

  const ThemeIcon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;
  const themeLabel =
    theme === 'dark' ? 'Chế độ tối' : theme === 'light' ? 'Chế độ sáng' : 'Theo thiết bị';

  // 6 tab chính dưới cùng: Tiến độ, Part 6, Từ cập nhật, Nói (15.1), Từ khó, Luyện đề
  const navItems = [
    { to: '/', label: 'Tiến độ', icon: BarChart3 },
    { to: '/vocab', label: 'Part 6', icon: BookOpen },
    {
      to: '/custom-vocab',
      label: 'Từ cập nhật',
      icon: BookPlus,
      badge: customDueCount,
      badgeColor: 'bg-indigo-600',
    },
    { to: '/speaking', label: 'Nói', icon: Mic },
    {
      to: '/hard-words',
      label: 'Từ khó',
      icon: Bookmark,
      badge: hardWords.length,
      badgeColor: 'bg-rose-500',
    },
    { to: '/practice', label: 'Luyện đề', icon: ClipboardList },
  ];

  const isAboutActive = location.pathname === '/about';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800 dark:bg-slate-950 dark:text-slate-100 transition-colors">
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-teal-700 text-white font-bold text-sm flex items-center justify-center shadow-sm">
              A2
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight text-slate-900 dark:text-white">
                Tiếng Anh A2
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-none">
                Từ vựng & Luyện đề
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-1 sm:gap-1.5">
            {!isOnline && (
              <span
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-semibold"
                title="Đang chạy ngoại tuyến (Offline PWA)"
              >
                <WifiOff className="w-3 h-3" />
                <span>Offline</span>
              </span>
            )}

            <div
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200/70 dark:border-amber-800/60 text-amber-700 dark:text-amber-300 text-xs font-semibold"
              title="Chuỗi ngày học liên tiếp"
            >
              <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              <span>{stats.streakDays} ngày</span>
            </div>

            <button
              type="button"
              onClick={handleCycleTheme}
              title={`Giao diện: ${themeLabel}`}
              aria-label={`Đổi giao diện (${themeLabel})`}
              className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition"
            >
              <ThemeIcon className="w-4 h-4" />
            </button>

            <Link
              to="/about"
              title="Giới thiệu & Nguồn tài liệu"
              aria-label="Giới thiệu"
              className={`p-2 rounded-xl transition ${
                isAboutActive
                  ? 'bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Info className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-xl w-full mx-auto px-4 pt-4 pb-safe">
        <PwaInstallBanner />
        {children}
      </main>

      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 bottom-nav-safe">
        <div className="max-w-xl mx-auto grid grid-cols-6 h-16">
          {navItems.map(({ to, label, icon: Icon, badge, badgeColor }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center gap-1 text-[10px] sm:text-xs font-medium transition ${
                  isActive
                    ? 'text-teal-700 dark:text-teal-400 font-bold'
                    : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
                }`
              }
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {badge !== undefined && badge > 0 && (
                  <span
                    className={`absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full ${
                      badgeColor ?? 'bg-rose-500'
                    } text-white text-[10px] font-bold flex items-center justify-center`}
                  >
                    {badge > 99 ? '99+' : badge}
                  </span>
                )}
              </div>
              <span className="truncate max-w-full px-0.5">{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
};
