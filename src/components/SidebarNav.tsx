import React from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  History,
  BarChart3,
  Cloud,
  Settings,
  LogOut,
  Users,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import type { AuthUserProfile, LanguageCode, NavSection } from '../types/savings';
import { getTranslations } from '../lib/i18n';

interface SidebarNavProps {
  active: NavSection;
  onSelect: (section: NavSection) => void;
  user: AuthUserProfile;
  language: LanguageCode;
  missedCount: number;
  onSwitchAccount: () => void;
  onLogout: () => void;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  active,
  onSelect,
  user,
  language,
  missedCount,
  onSwitchAccount,
  onLogout,
}) => {
  const t = getTranslations(language);

  const items: Array<{ id: NavSection; label: string; shortLabel: string; Icon: React.ElementType }> = [
    { id: 'dashboard', label: t.navDashboard, shortLabel: language === 'bn' ? 'হোম' : 'Home', Icon: LayoutDashboard },
    { id: 'calendar', label: t.navCalendar, shortLabel: language === 'bn' ? 'ক্যালেন্ডার' : 'Calendar', Icon: CalendarDays },
    { id: 'history', label: t.navHistory, shortLabel: language === 'bn' ? 'ইতিহাস' : 'History', Icon: History },
    { id: 'reports', label: t.navReports, shortLabel: language === 'bn' ? 'রিপোর্ট' : 'Reports', Icon: BarChart3 },
    { id: 'cloud', label: t.navCloud, shortLabel: language === 'bn' ? 'ক্লাউড' : 'Cloud', Icon: Cloud },
    { id: 'settings', label: t.navSettings, shortLabel: language === 'bn' ? 'সেটিংস' : 'Settings', Icon: Settings },
  ];

  return (
    <>
      {/* Fixed Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-30 no-print">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-200/80 dark:border-slate-800">
          <BrandLogo size={32} />
          <span className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-slate-50 truncate">
            {t.appShortTag}
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Primary navigation">
          {items.map(({ id, label, Icon }) => {
            const isActive = active === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelect(id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span className="truncate whitespace-nowrap">{label}</span>
                </span>
                {id === 'calendar' && missedCount > 0 && (
                  <span className="text-[11px] font-semibold text-red-600 dark:text-red-400 tabular-nums shrink-0">
                    {missedCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Connected User Profile footer */}
        <div className="p-3 border-t border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center gap-3 px-2 py-2">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-emerald-700 text-white text-sm font-semibold flex items-center justify-center shrink-0">
                {user.displayName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                {user.displayName}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {user.email}
              </p>
            </div>
          </div>

          <div className="mt-1 grid grid-cols-2 gap-1.5 px-1">
            <button
              type="button"
              onClick={onSwitchAccount}
              className="inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
              title={t.switchAccount}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>{language === 'bn' ? 'পরিবর্তন' : 'Switch'}</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer whitespace-nowrap"
              title={t.signOut}
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>{language === 'bn' ? 'লগ আউট' : 'Log Out'}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation (64px height, <=15% viewport cap) */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 grid grid-cols-6 no-print"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        aria-label="Mobile navigation"
      >
        {items.map(({ id, shortLabel, Icon }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer min-w-0 ${
                isActive
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-[18px] h-[18px] shrink-0" />
              <span className="truncate max-w-full px-0.5">{shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
