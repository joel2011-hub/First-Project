import { LogOut, Menu, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import type { AppView, GradeLevel, SubjectId } from '../types';
import { SearchGroundingWidget } from './SearchGroundingWidget';

interface TopNavProps {
  activeView: AppView;
  isAdmin?: boolean;
  userName?: string;
  grade: GradeLevel;
  activeSubjectId: SubjectId;
  activeTopic?: string;
  useSearchGrounding: boolean;
  onToggleUseSearchGrounding: () => void;
  onLaunchAction: (
    mode: 'study' | 'quiz' | 'worksheet',
    subjectId: SubjectId,
    topic?: string
  ) => void;
  onNavigate: (view: AppView) => void;
  onSignOut?: () => void;
}

const BASE_NAV_LINKS: Array<{ id: AppView; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'subjects', label: 'Subjects' },
  { id: 'study', label: 'Study' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'worksheet', label: 'Worksheets' },
];

export function TopNav({
  activeView,
  isAdmin = false,
  userName,
  grade,
  activeSubjectId,
  activeTopic,
  useSearchGrounding,
  onToggleUseSearchGrounding,
  onLaunchAction,
  onNavigate,
  onSignOut,
}: TopNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = isAdmin
    ? [...BASE_NAV_LINKS, { id: 'access' as AppView, label: 'Access' }]
    : BASE_NAV_LINKS;

  const handleSelect = (view: AppView) => {
    onNavigate(view);
    setMobileOpen(false);
  };

  return (
    <header className="glass-nav sticky top-0 z-40 no-print">
      <div className="rainbow-ribbon h-[3px] w-full" aria-hidden="true" />
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-6 px-4 py-3 sm:px-6">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 rounded-lg px-1 py-1 hover:text-blue-700 transition-colors cursor-pointer"
        >
          Joel&apos;s Study APP
        </button>

        {/* Zone 2: Concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-5 lg:gap-6 text-sm font-medium text-slate-600"
        >
          {navLinks.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative inline-flex items-center gap-1.5 py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-slate-950 font-semibold'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {item.id === 'access' && <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />}
                <span>{item.label}</span>
                {isActive && (
                  <span
                    className="rainbow-ribbon absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Progress + Sign Out + Top-right Google Search Grounding + mobile menu trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('progress')}
            aria-current={activeView === 'progress' ? 'page' : undefined}
            className={`hidden sm:inline-flex items-center justify-center rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer min-h-[40px] ${
              activeView === 'progress'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-slate-900 text-white hover:bg-slate-800 shadow-sm'
            }`}
          >
            Progress
          </button>

          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              aria-label={userName ? `Sign out ${userName}` : 'Sign out'}
              title={userName ? `Signed in as ${userName}` : 'Sign out'}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/85 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-white hover:text-slate-950 transition-colors min-h-[40px] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          )}

          <SearchGroundingWidget
            grade={grade}
            activeSubjectId={activeSubjectId}
            activeTopic={activeTopic}
            useSearchGrounding={useSearchGrounding}
            onToggleUseSearchGrounding={onToggleUseSearchGrounding}
            onLaunchAction={onLaunchAction}
          />

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center rounded-xl border border-slate-200/80 bg-white/80 p-2.5 text-slate-700 hover:bg-white min-h-[44px] min-w-[44px] cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-slate-200/70 bg-white/95 backdrop-blur-xl px-4 py-3 space-y-1"
        >
          {[...navLinks, { id: 'progress' as AppView, label: 'Progress & History' }].map(
            (item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-base font-medium min-h-[44px] cursor-pointer ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 font-semibold'
                      : 'text-slate-700 hover:bg-slate-100/80'
                  }`}
                >
                  <span>{item.label}</span>
                </button>
              );
            }
          )}
          {onSignOut && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onSignOut();
              }}
              className="flex w-full items-center justify-between rounded-xl px-4 py-3 text-left text-base font-medium text-red-700 hover:bg-red-50 min-h-[44px] cursor-pointer"
            >
              <span>Sign Out</span>
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </nav>
      )}
    </header>
  );
}
