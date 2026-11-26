import { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock3,
  GraduationCap,
  Loader2,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  VolumeX,
  Waves,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AccessSettings, GradeLevel, UserProfile } from '../types';
import { GRADE_LEVELS } from '../utils/studyLogic';

interface AuthGateProps {
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  accessSettings: AccessSettings | null;
  authLoading: boolean;
  authError: string | null;
  selectedGrade: GradeLevel;
  reducedMotion: boolean;
  onChangeGrade: (grade: GradeLevel) => void;
  onToggleReducedMotion: () => void;
  onSignInWithGoogle: (preferredName?: string) => Promise<void>;
  onRefreshApproval: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function AuthGate({
  firebaseUser,
  userProfile,
  accessSettings,
  authLoading,
  authError,
  selectedGrade,
  reducedMotion,
  onChangeGrade,
  onToggleReducedMotion,
  onSignInWithGoogle,
  onRefreshApproval,
  onSignOut,
}: AuthGateProps) {
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [studentName, setStudentName] = useState('');
  const [checkingStatus, setCheckingStatus] = useState(false);

  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSignInWithGoogle(authMode === 'signup' ? studentName : undefined);
  };

  const handleCheckStatus = async () => {
    setCheckingStatus(true);
    try {
      await onRefreshApproval();
    } finally {
      setCheckingStatus(false);
    }
  };

  return (
    <div className={`ambient-canvas min-h-screen flex flex-col ${reducedMotion ? 'calm-motion' : ''}`}>
      <div className="rainbow-ribbon h-[3px] w-full" aria-hidden="true" />

      <header className="mx-auto flex w-full max-w-[1160px] items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
            <GraduationCap className="h-4 w-4 sm:h-5 sm:w-5" />
          </span>
          <span className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-950 whitespace-nowrap">
            Joel&apos;s Study APP
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleReducedMotion}
          aria-pressed={reducedMotion}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/85 px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-700 hover:bg-white hover:text-slate-950 transition-colors min-h-[40px] whitespace-nowrap shrink-0 cursor-pointer"
        >
          {reducedMotion ? (
            <>
              <VolumeX className="h-4 w-4 text-slate-600 shrink-0" />
              <span>Calm Motion: On</span>
            </>
          ) : (
            <>
              <Waves className="h-4 w-4 text-blue-600 shrink-0" />
              <span>Calm Motion: Off</span>
            </>
          )}
        </button>
      </header>

      <main className="mx-auto flex w-full max-w-[1160px] flex-1 items-center px-4 py-4 sm:px-6 sm:py-10">
        <div className="grid w-full grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Overview column (second on mobile so Sign In appears immediately, first on desktop) */}
          <section className="glass-panel rainbow-glow-ring order-2 lg:order-1 lg:col-span-7 rounded-3xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <p className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700">
                <Lock className="h-4 w-4" />
                <span>American High School · Grades 10–12</span>
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 text-balance">
                Sign in to enter Joel&apos;s High School study workspace.
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                {accessSettings?.welcomeNote ||
                  'Access guided concept breakdowns, interactive quizzes with step-by-step feedback, and printable worksheets across 8 core High School subjects.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="glass-subtle rounded-2xl p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <BookOpen className="h-4 w-4 text-blue-600" />
                  <span>8 High School Subjects</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Biology, Economics, Math, ELA, Spanish, Music, Computer Science, and Social Studies.
                </p>
              </div>

              <div className="glass-subtle rounded-2xl p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  <span>Personal Progress Sync</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Your study plan, quiz scores, missed-question reviews, and saved worksheets stay synced to your account.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-200/70 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Verified Google Sign-In
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                Owner-controlled gate before entry
              </span>
            </div>
          </section>

          {/* Right column: Sign In / Log In / Pending Gate Card */}
          <section
            aria-label="Account sign in and access gate"
            className="glass-panel order-1 lg:order-2 lg:col-span-5 rounded-3xl p-6 sm:p-8 flex flex-col justify-center"
          >
            {authLoading ? (
              <div className="py-12 text-center space-y-3">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto" />
                <p className="text-sm font-medium text-slate-700">
                  Checking your account access…
                </p>
              </div>
            ) : firebaseUser && userProfile && userProfile.status !== 'active' ? (
              <div className="space-y-6">
                <div className="space-y-2">
                  <div
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ${
                      userProfile.status === 'pending'
                        ? 'bg-amber-50 border border-amber-200 text-amber-600'
                        : 'bg-red-50 border border-red-200 text-red-600'
                    }`}
                  >
                    {userProfile.status === 'pending' ? (
                      <Clock3 className="h-5 w-5" />
                    ) : (
                      <AlertCircle className="h-5 w-5" />
                    )}
                  </div>
                  <h2 className="font-display text-2xl font-bold text-slate-950">
                    {userProfile.status === 'pending'
                      ? 'Waiting for Joel’s approval'
                      : 'Access currently paused'}
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {userProfile.status === 'pending'
                      ? `Signed in as ${userProfile.email}. Your account request has been received—Joel can approve you from the Access Control panel.`
                      : `Your account (${userProfile.email}) does not currently have active entry permission. Contact Joel if you need access restored.`}
                  </p>
                </div>

                {authError && (
                  <div
                    role="alert"
                    className="rounded-2xl border border-red-200 bg-red-50/90 px-4 py-3 text-xs text-red-700"
                  >
                    {authError}
                  </div>
                )}

                <div className="space-y-3">
                  {userProfile.status === 'pending' && (
                    <button
                      type="button"
                      onClick={handleCheckStatus}
                      disabled={checkingStatus}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition-colors min-h-[46px] cursor-pointer"
                    >
                      {checkingStatus ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <RefreshCw className="h-4 w-4" />
                      )}
                      <span>Check Approval Status</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => void onSignOut()}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors min-h-[46px] cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out &amp; Switch Account</span>
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleContinue} className="space-y-5">
                <div
                  role="tablist"
                  aria-label="Authentication mode"
                  className="grid grid-cols-2 rounded-2xl bg-slate-100/90 p-1 border border-slate-200/70"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === 'signin'}
                    onClick={() => setAuthMode('signin')}
                    className={`rounded-xl py-2.5 text-sm font-semibold transition-all cursor-pointer ${
                      authMode === 'signin'
                        ? 'bg-white text-slate-950 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === 'signup'}
                    onClick={() => setAuthMode('signup')}
                    className={`rounded-xl py-2.5 text-sm font-semibold transition-all cursor-pointer ${
                      authMode === 'signup'
                        ? 'bg-white text-slate-950 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                <div className="space-y-1.5">
                  <h2 className="font-display text-2xl font-bold text-slate-950">
                    {authMode === 'signin' ? 'Welcome back' : 'Student registration'}
                  </h2>
                  <p className="text-sm text-slate-600">
                    {authMode === 'signin'
                      ? 'Log in with your Google account to resume your study plan and progress.'
                      : 'Choose your high school grade level, then register with your Google account.'}
                  </p>
                </div>

                {authMode === 'signup' && (
                  <div className="space-y-4">
                    <div>
                      <label
                        htmlFor="gate-student-name"
                        className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5"
                      >
                        Display Name (optional)
                      </label>
                      <input
                        id="gate-student-name"
                        type="text"
                        maxLength={80}
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        placeholder="e.g., Maya Hernandez"
                        className="w-full rounded-xl border border-slate-200 bg-white/90 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>

                    <div>
                      <span className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
                        Starting High School Grade
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        {GRADE_LEVELS.map((item) => {
                          const active = selectedGrade === item.grade;
                          return (
                            <button
                              key={item.grade}
                              type="button"
                              onClick={() => onChangeGrade(item.grade)}
                              aria-pressed={active}
                              className={`rounded-xl border px-3 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                                active
                                  ? 'border-blue-600 bg-blue-50 text-blue-800 shadow-xs'
                                  : 'border-slate-200 bg-white/80 text-slate-700 hover:bg-white'
                              }`}
                            >
                              {item.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {authError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50/90 px-3.5 py-3 text-xs text-red-700"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{authError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-3 rounded-2xl bg-slate-900 px-5 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 active:scale-[0.99] transition-all min-h-[48px] cursor-pointer"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M12 10.2v3.9h5.4c-.2 1.2-1.5 3.6-5.4 3.6-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.8 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.1 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z"
                    />
                    <path
                      fill="#34A853"
                      d="M3.3 7.3l3.2 2.3C7.4 7.7 9.5 6.3 12 6.3c1.8 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.1 14.6 2.2 12 2.2c-3.8 0-7.1 2.2-8.7 5.1z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M12 21.8c2.6 0 4.8-.9 6.4-2.4l-3-2.4c-.8.6-1.9 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5c1.6 3.2 4.9 5.4 8.8 5.4z"
                    />
                    <path
                      fill="#4285F4"
                      d="M21.4 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.3-1 2.3-2 3l3 2.4c1.8-1.6 3-4.1 3-7.7z"
                    />
                  </svg>
                  <span>
                    {authMode === 'signin' ? 'Sign In with Google' : 'Create Account with Google'}
                  </span>
                </button>

                <p className="text-xs text-slate-500 text-center leading-relaxed">
                  Protected by Firebase Authentication. New users may require approval from Joel before entering.
                </p>
              </form>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
