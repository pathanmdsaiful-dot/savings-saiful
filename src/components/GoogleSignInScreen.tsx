import React, { useState } from 'react';
import { ShieldCheck, RefreshCw, CalendarCheck2, FileSpreadsheet, Sun, Moon, Globe, AlertCircle } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';
import type { LanguageCode, ThemeMode } from '../types/savings';
import { getTranslations } from '../lib/i18n';

interface GoogleSignInScreenProps {
  onSignIn: () => Promise<void>;
  isSigningIn: boolean;
  errorMessage: string | null;
  language: LanguageCode;
  onToggleLanguage: (lang: LanguageCode) => void;
  theme: ThemeMode;
  onToggleTheme: (theme: ThemeMode) => void;
}

export const GoogleSignInScreen: React.FC<GoogleSignInScreenProps> = ({
  onSignIn,
  isSigningIn,
  errorMessage,
  language,
  onToggleLanguage,
  theme,
  onToggleTheme,
}) => {
  const t = getTranslations(language);
  const [imageError, setImageError] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Subtle top utility bar */}
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <BrandLogo size={34} />
          <span className="font-semibold text-base tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap truncate">
            {t.appShortTag}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton language={language} compact />
          <button
            type="button"
            onClick={() => onToggleLanguage(language === 'en' ? 'bn' : 'en')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Switch language"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{language === 'en' ? 'বাংলা' : 'EN'}</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleTheme(theme === 'light' ? 'dark' : 'light')}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
            aria-label="Toggle color theme"
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main split-column editorial login */}
      <main className="flex-1 flex items-center justify-center px-6 py-8 lg:py-12">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm items-stretch">
          {/* Left column: Authentication card */}
          <div className="lg:col-span-7 p-8 sm:p-10 lg:p-12 flex flex-col justify-center">
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 tracking-wide mb-3">
              {t.appName}
            </p>
            <h1 className="text-2xl sm:text-3xl lg:text-[2.1rem] font-semibold leading-tight tracking-tight text-slate-900 dark:text-slate-50 [text-wrap:balance]">
              {t.signInTitle}
            </h1>
            <p className="mt-4 text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-400 max-w-xl">
              {t.signInSubtitle}
            </p>

            {/* Key capabilities (clean unboxed rows) */}
            <ul className="mt-7 space-y-3 text-sm text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-3">
                <CalendarCheck2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>{t.signInFeature1}</span>
              </li>
              <li className="flex items-start gap-3">
                <RefreshCw className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>{t.signInFeature2}</span>
              </li>
              <li className="flex items-start gap-3">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>{t.signInFeature3}</span>
              </li>
            </ul>

            {/* Official-style Google Sign-In button */}
            <div className="mt-8 max-w-sm">
              <button
                type="button"
                onClick={onSignIn}
                disabled={isSigningIn}
                className="gsi-material-button"
              >
                <div className="gsi-material-button-content-wrapper">
                  {isSigningIn ? (
                    <RefreshCw className="w-5 h-5 animate-spin text-emerald-600" />
                  ) : (
                    <div className="gsi-material-button-icon">
                      <svg
                        version="1.1"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 48 48"
                        className="block w-full h-full"
                      >
                        <path
                          fill="#EA4335"
                          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                        />
                        <path
                          fill="#4285F4"
                          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                        />
                        <path
                          fill="#34A853"
                          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                        />
                      </svg>
                    </div>
                  )}
                  <span>{isSigningIn ? t.syncSyncing + '...' : t.signInButton}</span>
                </div>
              </button>

              {errorMessage && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2.5 p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/70 text-xs text-red-700 dark:text-red-300 leading-relaxed"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}
            </div>

            {/* Privacy note (flat divider, no thick left border) */}
            <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {t.signInPrivacyTitle}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {t.signInPrivacyBody}
                </p>
              </div>
            </div>
          </div>

          {/* Right column: Calm editorial photography */}
          <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-full bg-emerald-900 overflow-hidden">
            {!imageError ? (
              <img
                src="/src/assets/images/login_savings_editorial_1798769401180.jpg"
                alt="Sunlit minimalist desk with daily planner and emerald notebook"
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-emerald-800 via-emerald-900 to-slate-950 flex items-center justify-center p-8">
                <BrandLogo size={72} />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent flex flex-col justify-end p-7">
              <div className="text-white">
                <p className="text-xs font-medium text-emerald-300 tabular-nums">
                  {language === 'bn' ? 'দিন ১ থেকে দিন ৩৬৫' : 'Day 1 to Day 365'}
                </p>
                <p className="mt-1.5 text-2xl font-semibold tabular-nums tracking-tight">
                  {language === 'bn' ? '৳৬৬,৭৯৫' : '৳66,795'}
                </p>
                <p className="mt-1 text-xs text-slate-200/90 leading-relaxed max-w-xs">
                  {language === 'bn'
                    ? 'প্রতিদিন মাত্র ৳১ করে বাড়িয়ে এক বছরে গড়ে তুলুন বড় সঞ্চয়।'
                    : 'Start with ৳1 on day one and increase by ৳1 daily to build lasting savings.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
