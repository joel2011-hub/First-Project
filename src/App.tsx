import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { AccessControlView } from './components/AccessControlView';
import { AuthGate } from './components/AuthGate';
import { DashboardView } from './components/DashboardView';
import { ProgressView } from './components/ProgressView';
import { QuizView } from './components/QuizView';
import { StudyView } from './components/StudyView';
import { SubjectsView } from './components/SubjectsView';
import { TopNav } from './components/TopNav';
import { WorksheetView } from './components/WorksheetView';
import { WorkspaceBar } from './components/WorkspaceBar';
import { INITIAL_STUDY_PLAN } from './data/curriculum';
import { auth, googleProvider } from './firebase';
import { fetchAIStatus } from './services/aiClient';
import {
  clearUserStudyHistory,
  ensureUserProfile,
  fetchAccessSettings,
  loadUserStudyData,
  refreshPendingActivation,
  saveUserQuizAttempt,
  saveUserStudyGuide,
  saveUserWorksheet,
  saveWorkspaceState,
  subscribeUserProfile,
  updateUserPreferences,
} from './services/firestoreSync';
import type {
  AccessSettings,
  AppPreferences,
  AppView,
  GradeLevel,
  QuizAttempt,
  RecentTopicEntry,
  SavedWorksheetRecord,
  StudyGuide,
  StudyPlanItem,
  SubjectId,
  UserProfile,
} from './types';
import { isValidGrade } from './utils/studyLogic';
import {
  getDefaultPreferences,
  loadPreferences,
  loadQuizAttempts,
  loadRecentTopics,
  loadSavedGuides,
  loadSavedWorksheets,
  loadStudyPlan,
  savePreferences,
  saveQuizAttempts,
  saveRecentTopics,
  saveStudyGuides,
  saveStudyPlan,
  saveWorksheets,
} from './utils/storage';

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [accessSettings, setAccessSettings] = useState<AccessSettings | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [prefs, setPrefs] = useState<AppPreferences>(() => loadPreferences());
  const [studyPlan, setStudyPlan] = useState<StudyPlanItem[]>(() => loadStudyPlan());
  const [recentTopics, setRecentTopics] = useState<RecentTopicEntry[]>(() =>
    loadRecentTopics()
  );
  const [savedGuides, setSavedGuides] = useState<StudyGuide[]>(() => loadSavedGuides());
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>(() =>
    loadQuizAttempts()
  );
  const [savedWorksheets, setSavedWorksheets] = useState<SavedWorksheetRecord[]>(() =>
    loadSavedWorksheets()
  );

  const [selectedSubject, setSelectedSubject] = useState<SubjectId>('biology');
  const [selectedTopic, setSelectedTopic] = useState<string | undefined>(
    'Cell Transport: Diffusion, Osmosis & Active Transport'
  );
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);

  const pendingNameRef = useRef<string | undefined>(undefined);
  const loadedUidRef = useRef<string | null>(null);

  useEffect(() => {
    fetchAIStatus().then((status) => {
      setAiConfigured(status.configured);
    });
  }, []);

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      setFirebaseUser(user);
      setAuthError(null);

      if (!user) {
        setUserProfile(null);
        loadedUidRef.current = null;
        setAuthLoading(false);
        return;
      }

      if (!user.emailVerified) {
        setAuthError('Your Google account email must be verified before entering.');
        setUserProfile(null);
        setAuthLoading(false);
        return;
      }

      setAuthLoading(true);
      try {
        const [settings, ensuredProfile] = await Promise.all([
          fetchAccessSettings(),
          ensureUserProfile(
            user,
            prefs.grade,
            pendingNameRef.current,
            prefs.reducedMotion
          ),
        ]);
        pendingNameRef.current = undefined;
        setAccessSettings(settings);
        setUserProfile(ensuredProfile);

        unsubProfile = subscribeUserProfile(user.uid, (nextProfile) => {
          if (nextProfile) {
            setUserProfile(nextProfile);
          }
        });
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : 'Could not verify your account profile.'
        );
      } finally {
        setAuthLoading(false);
      }
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  useEffect(() => {
    if (!firebaseUser || !userProfile || userProfile.status !== 'active') return;

    setPrefs((prev) => ({
      ...prev,
      studentName: userProfile.displayName || 'Student',
      grade: isValidGrade(userProfile.grade) ? userProfile.grade : '10',
      reducedMotion: Boolean(userProfile.reducedMotion),
      useSearchGrounding:
        typeof prev.useSearchGrounding === 'boolean' ? prev.useSearchGrounding : true,
    }));

    if (loadedUidRef.current === userProfile.uid) return;
    loadedUidRef.current = userProfile.uid;

    void loadUserStudyData(userProfile.uid).then((data) => {
      setStudyPlan(data.studyPlan);
      setRecentTopics(data.recentTopics);
      setQuizAttempts(data.quizAttempts);
      setSavedWorksheets(data.savedWorksheets);
      setSavedGuides(data.savedGuides);
    });
  }, [firebaseUser, userProfile]);

  useEffect(() => {
    savePreferences(prefs);
  }, [prefs]);

  useEffect(() => {
    saveStudyPlan(studyPlan);
  }, [studyPlan]);

  useEffect(() => {
    saveRecentTopics(recentTopics);
  }, [recentTopics]);

  useEffect(() => {
    saveStudyGuides(savedGuides);
  }, [savedGuides]);

  useEffect(() => {
    saveQuizAttempts(quizAttempts);
  }, [quizAttempts]);

  useEffect(() => {
    saveWorksheets(savedWorksheets);
  }, [savedWorksheets]);

  const handleSignInWithGoogle = async (preferredName?: string) => {
    setAuthError(null);
    pendingNameRef.current = preferredName?.trim() || undefined;
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Sign-in popup was closed before completing Google verification.');
      } else if (msg.includes('popup-blocked')) {
        setAuthError('Your browser blocked the sign-in popup. Please allow popups and try again.');
      } else {
        setAuthError('Could not complete Google Sign-In. Please try again.');
      }
    }
  };

  const handleRefreshApproval = async () => {
    if (!userProfile) return;
    setAuthError(null);
    const activated = await refreshPendingActivation(userProfile);
    if (!activated) {
      setAuthError('Still waiting on Joel’s approval or an email invite.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveView('dashboard');
  };

  const syncWorkspaceToCloud = (
    nextPlan: StudyPlanItem[],
    nextRecent: RecentTopicEntry[]
  ) => {
    if (userProfile && userProfile.status === 'active') {
      void saveWorkspaceState(userProfile.uid, nextPlan, nextRecent);
    }
  };

  const recordRecent = (
    subjectId: SubjectId,
    topic: string,
    mode: 'study' | 'quiz' | 'worksheet'
  ) => {
    setRecentTopics((prev) => {
      const filtered = prev.filter(
        (item) =>
          !(item.subjectId === subjectId && item.topic === topic && item.mode === mode)
      );
      const next = [
        {
          id: `recent-${Date.now()}`,
          subjectId,
          topic,
          mode,
          timestamp: new Date().toISOString(),
        },
        ...filtered,
      ].slice(0, 12);
      syncWorkspaceToCloud(studyPlan, next);
      return next;
    });
  };

  const handleLaunchAction = (
    mode: 'study' | 'quiz' | 'worksheet',
    subjectId: SubjectId,
    topic?: string
  ) => {
    setSelectedSubject(subjectId);
    setSelectedTopic(topic);
    if (topic) {
      recordRecent(subjectId, topic, mode);
    }
    setActiveView(mode);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleChangeGrade = (grade: GradeLevel) => {
    setPrefs((prev) => ({ ...prev, grade }));
    if (userProfile && userProfile.status === 'active') {
      void updateUserPreferences(userProfile.uid, { grade });
    }
  };

  const handleToggleReducedMotion = () => {
    const nextReduced = !prefs.reducedMotion;
    setPrefs((prev) => ({ ...prev, reducedMotion: nextReduced }));
    if (userProfile && userProfile.status === 'active') {
      void updateUserPreferences(userProfile.uid, { reducedMotion: nextReduced });
    }
  };

  const handleToggleUseSearchGrounding = () => {
    setPrefs((prev) => ({
      ...prev,
      useSearchGrounding: !prev.useSearchGrounding,
    }));
  };

  const handleTogglePlanItem = (id: string) => {
    setStudyPlan((prev) => {
      const next = prev.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      );
      syncWorkspaceToCloud(next, recentTopics);
      return next;
    });
  };

  const handleRecordStudy = (guide: StudyGuide) => {
    recordRecent(guide.subjectId, guide.topic, 'study');
    setSavedGuides((prev) => [guide, ...prev.filter((g) => g.id !== guide.id)]);
    if (userProfile && userProfile.status === 'active') {
      void saveUserStudyGuide(userProfile.uid, guide);
    }
  };

  const handleCompleteQuiz = (attempt: QuizAttempt) => {
    recordRecent(attempt.subjectId, attempt.topic, 'quiz');
    setQuizAttempts((prev) => [attempt, ...prev]);
    if (userProfile && userProfile.status === 'active') {
      void saveUserQuizAttempt(userProfile.uid, attempt);
    }
  };

  const handleSaveWorksheet = (record: SavedWorksheetRecord) => {
    recordRecent(record.worksheet.subjectId, record.worksheet.topic, 'worksheet');
    setSavedWorksheets((prev) => [record, ...prev]);
    if (userProfile && userProfile.status === 'active') {
      void saveUserWorksheet(userProfile.uid, record);
    }
  };

  const handleClearHistory = () => {
    setQuizAttempts([]);
    setSavedWorksheets([]);
    setRecentTopics([]);
    setSavedGuides([]);
    if (userProfile && userProfile.status === 'active') {
      void clearUserStudyHistory(userProfile.uid, studyPlan);
    }
  };

  const handleResetDefaults = () => {
    const defaults = getDefaultPreferences();
    setPrefs((prev) => ({
      ...defaults,
      studentName: prev.studentName || defaults.studentName,
      reducedMotion: false,
      useSearchGrounding: true,
    }));
    setSelectedSubject('biology');
    setSelectedTopic('Cell Transport: Diffusion, Osmosis & Active Transport');
    setStudyPlan(INITIAL_STUDY_PLAN);
    if (userProfile && userProfile.status === 'active') {
      void updateUserPreferences(userProfile.uid, {
        grade: defaults.grade,
        reducedMotion: false,
      });
      void saveWorkspaceState(userProfile.uid, INITIAL_STUDY_PLAN, recentTopics);
    }
  };

  // Sign-In & Approval Gate before entering the workspace
  if (authLoading || !firebaseUser || !userProfile || userProfile.status !== 'active') {
    return (
      <AuthGate
        firebaseUser={firebaseUser}
        userProfile={userProfile}
        accessSettings={accessSettings}
        authLoading={authLoading}
        authError={authError}
        selectedGrade={prefs.grade}
        reducedMotion={prefs.reducedMotion}
        onChangeGrade={handleChangeGrade}
        onToggleReducedMotion={handleToggleReducedMotion}
        onSignInWithGoogle={handleSignInWithGoogle}
        onRefreshApproval={handleRefreshApproval}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <div
      className={`ambient-canvas min-h-screen flex flex-col ${
        prefs.reducedMotion ? 'calm-motion' : ''
      }`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
      >
        Skip to main content
      </a>

      <TopNav
        activeView={activeView}
        isAdmin={userProfile.role === 'admin'}
        userName={userProfile.displayName}
        grade={prefs.grade}
        activeSubjectId={selectedSubject}
        activeTopic={selectedTopic}
        useSearchGrounding={prefs.useSearchGrounding}
        onToggleUseSearchGrounding={handleToggleUseSearchGrounding}
        onLaunchAction={handleLaunchAction}
        onNavigate={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: prefs.reducedMotion ? 'auto' : 'smooth' });
        }}
        onSignOut={() => void handleSignOut()}
      />

      <WorkspaceBar
        grade={prefs.grade}
        reducedMotion={prefs.reducedMotion}
        aiConfigured={aiConfigured}
        onChangeGrade={handleChangeGrade}
        onToggleReducedMotion={handleToggleReducedMotion}
      />

      <main
        id="main-content"
        className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-6 sm:py-8"
      >
        {activeView === 'dashboard' && (
          <DashboardView
            studentName={prefs.studentName}
            grade={prefs.grade}
            studyPlan={studyPlan}
            recentTopics={recentTopics}
            quizAttempts={quizAttempts}
            savedWorksheets={savedWorksheets}
            onTogglePlanItem={handleTogglePlanItem}
            onLaunchAction={handleLaunchAction}
            onNavigate={setActiveView}
          />
        )}

        {activeView === 'subjects' && (
          <SubjectsView grade={prefs.grade} onLaunchAction={handleLaunchAction} />
        )}

        {activeView === 'study' && (
          <StudyView
            grade={prefs.grade}
            initialSubjectId={selectedSubject}
            initialTopic={selectedTopic}
            aiConfigured={aiConfigured}
            useSearchGrounding={prefs.useSearchGrounding}
            onRecordStudy={handleRecordStudy}
            onStartQuiz={(subId, top) => handleLaunchAction('quiz', subId, top)}
            onStartWorksheet={(subId, top) =>
              handleLaunchAction('worksheet', subId, top)
            }
          />
        )}

        {activeView === 'quiz' && (
          <QuizView
            grade={prefs.grade}
            initialSubjectId={selectedSubject}
            initialTopic={selectedTopic}
            useSearchGrounding={prefs.useSearchGrounding}
            onCompleteQuiz={handleCompleteQuiz}
            onStudyTopic={(subId, top) => handleLaunchAction('study', subId, top)}
          />
        )}

        {activeView === 'worksheet' && (
          <WorksheetView
            grade={prefs.grade}
            initialSubjectId={selectedSubject}
            initialTopic={selectedTopic}
            useSearchGrounding={prefs.useSearchGrounding}
            onSaveWorksheet={handleSaveWorksheet}
          />
        )}

        {activeView === 'progress' && (
          <ProgressView
            quizAttempts={quizAttempts}
            savedWorksheets={savedWorksheets}
            recentTopics={recentTopics}
            onLaunchAction={handleLaunchAction}
            onClearHistory={handleClearHistory}
            onResetDefaults={handleResetDefaults}
          />
        )}

        {activeView === 'access' && userProfile.role === 'admin' && (
          <AccessControlView
            currentAdmin={userProfile}
            accessSettings={accessSettings}
            onSettingsUpdated={setAccessSettings}
          />
        )}
      </main>

      <footer className="no-print mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 border-t border-slate-200/70 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
        <p>Joel&apos;s Study APP · American High School Curriculum (Grades 10–12)</p>
        <p>Signed in as {userProfile.email} · Progress synced securely to your account.</p>
      </footer>
    </div>
  );
}
