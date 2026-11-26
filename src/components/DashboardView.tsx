import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  FileSpreadsheet,
  GraduationCap,
} from 'lucide-react';
import { getSubjectById, SUBJECTS } from '../data/curriculum';
import type {
  AppView,
  GradeLevel,
  QuizAttempt,
  RecentTopicEntry,
  SavedWorksheetRecord,
  StudyPlanItem,
  SubjectId,
} from '../types';
import { computeSubjectProgress, getGradeLabel } from '../utils/studyLogic';

interface DashboardViewProps {
  studentName: string;
  grade: GradeLevel;
  studyPlan: StudyPlanItem[];
  recentTopics: RecentTopicEntry[];
  quizAttempts: QuizAttempt[];
  savedWorksheets: SavedWorksheetRecord[];
  onTogglePlanItem: (id: string) => void;
  onLaunchAction: (
    mode: 'study' | 'quiz' | 'worksheet',
    subjectId: SubjectId,
    topic?: string
  ) => void;
  onNavigate: (view: AppView) => void;
}

const ACCENT_BAR_COLORS: Record<string, string> = {
  blue: 'bg-blue-600',
  red: 'bg-red-600',
  yellow: 'bg-amber-500',
  green: 'bg-emerald-600',
};

export function DashboardView({
  studentName,
  grade,
  studyPlan,
  recentTopics,
  quizAttempts,
  savedWorksheets,
  onTogglePlanItem,
  onLaunchAction,
  onNavigate,
}: DashboardViewProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const completedPlanCount = studyPlan.filter((item) => item.completed).length;
  const planPercentage =
    studyPlan.length > 0 ? Math.round((completedPlanCount / studyPlan.length) * 100) : 0;

  const averageQuizScore =
    quizAttempts.length > 0
      ? Math.round(
          quizAttempts.reduce((acc, item) => acc + item.score, 0) / quizAttempts.length
        )
      : null;

  const featuredProgressSubjects: SubjectId[] = ['biology', 'economics', 'math', 'spanish'];

  const nextTask = studyPlan.find((item) => !item.completed) ?? studyPlan[0];

  return (
    <div className="space-y-8">
      {/* Hero Split Banner */}
      <section className="glass-panel rainbow-glow-ring rounded-3xl p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <p className="text-sm font-medium text-blue-700">
                {getGradeLabel(grade)} Study Workspace · {SUBJECTS.length} High School Subjects
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 text-balance">
                Welcome back, {studentName}. Ready to build momentum today?
              </h1>
              <p className="text-base text-slate-600 max-w-2xl leading-relaxed">
                Explore high school concept guides, practice interactive quizzes with instant explanations, and print custom worksheets tailored to Grades 10–12.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  nextTask
                    ? onLaunchAction(nextTask.mode, nextTask.subjectId, nextTask.topic)
                    : onLaunchAction(
                        'study',
                        'biology',
                        'Cell Transport: Diffusion, Osmosis & Active Transport'
                      )
                }
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors cursor-pointer min-h-[44px] whitespace-nowrap shrink-0"
              >
                <span>
                  {nextTask ? 'Continue Study Plan' : 'Start Studying'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onLaunchAction('quiz', 'economics')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white/90 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-white transition-colors cursor-pointer min-h-[44px] whitespace-nowrap shrink-0"
              >
                <ClipboardCheck className="h-4 w-4 text-emerald-600" />
                <span>Take a Quiz</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onLaunchAction('worksheet', 'biology', 'Cell Structure & Organelles')
                }
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white/90 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-white transition-colors cursor-pointer min-h-[44px] whitespace-nowrap shrink-0"
              >
                <FileSpreadsheet className="h-4 w-4 text-amber-600" />
                <span>Biology Worksheet</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="h-full min-h-[210px] rounded-2xl overflow-hidden border border-white/80 bg-slate-100/70 shadow-sm">
              {!heroImgFailed ? (
                <img
                  src="/src/assets/images/hero_study_desk_1795721496394.jpg"
                  alt="Sunlit student desk with a glass prism refracting rainbow light across study notebooks"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-blue-50 via-white to-amber-50">
                  <GraduationCap className="h-10 w-10 text-blue-600 mb-2" />
                  <p className="font-display font-semibold text-slate-900">
                    Focused Daily Study
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    Study guides, quizzes, and printable worksheets in one calm space.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Summary Metrics Strip */}
        <div className="mt-6 pt-6 border-t border-slate-200/70 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white/70 border border-slate-200/70 p-4">
            <p className="text-xs font-medium text-slate-500">Today&apos;s Plan</p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-950 tabular-nums">
              {completedPlanCount} / {studyPlan.length}
            </p>
            <p className="mt-0.5 text-xs text-slate-600 tabular-nums">{planPercentage}% complete</p>
          </div>

          <div className="rounded-2xl bg-white/70 border border-slate-200/70 p-4">
            <p className="text-xs font-medium text-slate-500">Quiz Average</p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-950 tabular-nums">
              {averageQuizScore !== null ? `${averageQuizScore}%` : '—'}
            </p>
            <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
              {quizAttempts.length} {quizAttempts.length === 1 ? 'quiz' : 'quizzes'} finished
            </p>
          </div>

          <div className="rounded-2xl bg-white/70 border border-slate-200/70 p-4">
            <p className="text-xs font-medium text-slate-500">Saved Worksheets</p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-950 tabular-nums">
              {savedWorksheets.length}
            </p>
            <p className="mt-0.5 text-xs text-slate-600">Ready for review or print</p>
          </div>

          <div className="rounded-2xl bg-white/70 border border-slate-200/70 p-4">
            <p className="text-xs font-medium text-slate-500">Active Curriculum</p>
            <p className="mt-1 font-display text-2xl font-bold text-slate-950 tabular-nums">
              {SUBJECTS.length} Subjects
            </p>
            <p className="mt-0.5 text-xs text-slate-600">Grades 10, 11 &amp; 12</p>
          </div>
        </div>
      </section>

      {/* Main Two-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Today's Study Plan */}
        <section
          aria-labelledby="todays-plan-heading"
          className="lg:col-span-7 glass-panel rounded-3xl p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                id="todays-plan-heading"
                className="font-display text-xl font-bold text-slate-950"
              >
                Today&apos;s Study Plan
              </h2>
              <p className="text-sm text-slate-600">
                Check off goals as you finish, or jump straight into any activity.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('subjects')}
              className="text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
            >
              Browse all subjects
            </button>
          </div>

          <div className="h-2 w-full rounded-full bg-slate-200/80 overflow-hidden" aria-hidden="true">
            <div
              className="rainbow-ribbon h-full rounded-full transition-all duration-300"
              style={{ width: `${planPercentage}%` }}
            />
          </div>

          <ul className="divide-y divide-slate-200/70">
            {studyPlan.map((item) => {
              const subject = getSubjectById(item.subjectId);
              return (
                <li
                  key={item.id}
                  className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => onTogglePlanItem(item.id)}
                      aria-label={
                        item.completed
                          ? `Mark "${item.topic}" as not completed`
                          : `Mark "${item.topic}" as completed`
                      }
                      aria-pressed={item.completed}
                      className="mt-0.5 rounded-full p-1 text-slate-500 hover:text-blue-600 cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center"
                    >
                      {item.completed ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      ) : (
                        <Circle className="h-5 w-5 text-slate-400" />
                      )}
                    </button>
                    <div>
                      <p
                        className={`text-sm sm:text-base font-semibold ${
                          item.completed ? 'line-through text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        {item.topic}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        <span>{subject.name}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="capitalize">{item.mode}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">{item.minutes} min</span>
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onLaunchAction(item.mode, item.subjectId, item.topic)}
                    className="self-start sm:self-center rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 hover:border-slate-300 transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[38px]"
                  >
                    Open {item.mode === 'study' ? 'Lesson' : item.mode === 'quiz' ? 'Quiz' : 'Worksheet'}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Right: Progress & Recent Activity */}
        <div className="lg:col-span-5 space-y-6">
          <section
            aria-labelledby="progress-overview-heading"
            className="glass-panel rounded-3xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                id="progress-overview-heading"
                className="font-display text-lg font-bold text-slate-950"
              >
                Subject Progress
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('progress')}
                className="text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
              >
                Full report
              </button>
            </div>

            <div className="space-y-4">
              {featuredProgressSubjects.map((subId) => {
                const sub = getSubjectById(subId);
                const studiedCount = recentTopics.filter((r) => r.subjectId === subId).length;
                const stats = computeSubjectProgress(
                  subId,
                  quizAttempts,
                  savedWorksheets,
                  studiedCount
                );
                return (
                  <div key={subId} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-800">{sub.name}</span>
                      <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
                        {stats.masteryPercent}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-200/80 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${ACCENT_BAR_COLORS[sub.accentColor]}`}
                        style={{ width: `${Math.max(6, stats.masteryPercent)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section
            aria-labelledby="recent-topics-heading"
            className="glass-panel rounded-3xl p-6 space-y-4"
          >
            <h2
              id="recent-topics-heading"
              className="font-display text-lg font-bold text-slate-950"
            >
              Recently Studied
            </h2>

            {recentTopics.length === 0 ? (
              <p className="text-sm text-slate-500">
                Topics you open in Study, Quiz, or Worksheet mode will appear here.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200/70">
                {recentTopics.slice(0, 4).map((entry) => {
                  const sub = getSubjectById(entry.subjectId);
                  return (
                    <li key={entry.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {entry.topic}
                        </p>
                        <p className="text-xs text-slate-500">
                          {sub.shortName} · <span className="capitalize">{entry.mode}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onLaunchAction(entry.mode, entry.subjectId, entry.topic)}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 hover:bg-slate-200/80 px-2.5 py-1.5 text-xs font-semibold text-slate-800 whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Resume</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
