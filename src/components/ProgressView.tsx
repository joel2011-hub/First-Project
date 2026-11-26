import { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  FileSpreadsheet,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { getSubjectById, SUBJECTS } from '../data/curriculum';
import type {
  QuizAttempt,
  RecentTopicEntry,
  SavedWorksheetRecord,
  SubjectId,
} from '../types';
import { computeSubjectProgress, getGradeLabel } from '../utils/studyLogic';

interface ProgressViewProps {
  quizAttempts: QuizAttempt[];
  savedWorksheets: SavedWorksheetRecord[];
  recentTopics: RecentTopicEntry[];
  onLaunchAction: (
    mode: 'study' | 'quiz' | 'worksheet',
    subjectId: SubjectId,
    topic?: string
  ) => void;
  onClearHistory: () => void;
  onResetDefaults?: () => void;
}

export function ProgressView({
  quizAttempts,
  savedWorksheets,
  recentTopics,
  onLaunchAction,
  onClearHistory,
  onResetDefaults,
}: ProgressViewProps) {
  const [activeTab, setActiveTab] = useState<'quizzes' | 'worksheets' | 'subjects'>('quizzes');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [defaultsRestored, setDefaultsRestored] = useState(false);

  const avgQuizScore =
    quizAttempts.length > 0
      ? Math.round(quizAttempts.reduce((acc, q) => acc + q.score, 0) / quizAttempts.length)
      : null;

  return (
    <div className="space-y-6">
      <section className="glass-panel rounded-3xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-blue-700">Learning Log &amp; Review</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950">
              Progress &amp; Completed Work
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Review missed quiz questions, revisit saved worksheets, and check mastery across your high school subjects.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            {onResetDefaults && (
              <button
                type="button"
                onClick={() => {
                  onResetDefaults();
                  setDefaultsRestored(true);
                  window.setTimeout(() => setDefaultsRestored(false), 3000);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 transition-colors cursor-pointer min-h-[40px]"
              >
                {defaultsRestored ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Defaults Restored</span>
                  </>
                ) : (
                  <>
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset Defaults</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors cursor-pointer min-h-[40px]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Reset History</span>
            </button>
          </div>
        </div>

        {/* Summary strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-white/80 border border-slate-200/80 p-4">
            <p className="text-xs font-medium text-slate-500">Quizzes Completed</p>
            <p className="font-display text-2xl font-bold text-slate-950 mt-1 tabular-nums">
              {quizAttempts.length}
            </p>
          </div>
          <div className="rounded-2xl bg-white/80 border border-slate-200/80 p-4">
            <p className="text-xs font-medium text-slate-500">Average Quiz Score</p>
            <p className="font-display text-2xl font-bold text-slate-950 mt-1 tabular-nums">
              {avgQuizScore !== null ? `${avgQuizScore}%` : '—'}
            </p>
          </div>
          <div className="rounded-2xl bg-white/80 border border-slate-200/80 p-4">
            <p className="text-xs font-medium text-slate-500">Saved Worksheets</p>
            <p className="font-display text-2xl font-bold text-slate-950 mt-1 tabular-nums">
              {savedWorksheets.length}
            </p>
          </div>
        </div>

        {/* Interactive Tabs */}
        <div
          role="tablist"
          aria-label="Progress sections"
          className="inline-flex items-center gap-1 rounded-xl bg-slate-100/90 p-1 border border-slate-200/70"
        >
          {(
            [
              { id: 'quizzes', label: `Completed Quizzes (${quizAttempts.length})` },
              { id: 'worksheets', label: `Saved Worksheets (${savedWorksheets.length})` },
              { id: 'subjects', label: `All ${SUBJECTS.length} Subjects` },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer min-h-[38px] ${
                  active
                    ? 'bg-white text-slate-950 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {activeTab === 'quizzes' && (
        <section aria-label="Completed quizzes" className="space-y-4">
          {quizAttempts.length === 0 ? (
            <div className="glass-panel rounded-3xl p-10 text-center space-y-3">
              <ClipboardCheck className="h-8 w-8 text-slate-400 mx-auto" />
              <p className="font-display text-lg font-semibold text-slate-900">
                No completed quizzes yet
              </p>
              <p className="text-sm text-slate-600">
                Finish a practice quiz to see your score and review any missed explanations here.
              </p>
              <button
                type="button"
                onClick={() => onLaunchAction('quiz', 'biology', 'Cell Structure & Organelles')}
                className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                Try a Practice Quiz
              </button>
            </div>
          ) : (
            quizAttempts.map((attempt) => {
              const sub = getSubjectById(attempt.subjectId);
              const isOpen = expandedId === attempt.id;
              return (
                <article key={attempt.id} className="glass-panel rounded-3xl p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium text-slate-500">
                        {sub.name} · {getGradeLabel(attempt.grade)} ·{' '}
                        <span className="capitalize">{attempt.difficulty}</span>
                      </p>
                      <h2 className="font-display text-lg font-bold text-slate-950 mt-0.5">
                        {attempt.topic}
                      </h2>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="font-display text-xl font-bold text-slate-950 tabular-nums">
                          {attempt.score}%
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {attempt.correctCount}/{attempt.totalCount} correct
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setExpandedId(isOpen ? null : attempt.id)}
                        aria-expanded={isOpen}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer min-h-[40px]"
                      >
                        <span>{isOpen ? 'Hide Review' : 'Review'}</span>
                        {isOpen ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="border-t border-slate-200/80 pt-4 space-y-3">
                      {attempt.missedQuestions.length === 0 ? (
                        <p className="text-sm text-emerald-800 bg-emerald-50 rounded-xl p-3 border border-emerald-200">
                          All questions were answered correctly in this attempt.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          <p className="text-xs font-semibold text-slate-600">
                            Missed Questions ({attempt.missedQuestions.length})
                          </p>
                          {attempt.missedQuestions.map(({ question, userAnswer }) => (
                            <div
                              key={question.id}
                              className="rounded-2xl bg-white/85 border border-slate-200 p-4 space-y-1.5 text-sm"
                            >
                              <p className="font-semibold text-slate-900">{question.prompt}</p>
                              <p className="text-xs text-red-700">
                                Your answer: {userAnswer || 'No answer'}
                              </p>
                              <p className="text-xs text-emerald-800 font-medium">
                                Correct answer: {question.correctAnswer}
                              </p>
                              <p className="text-xs text-slate-600">{question.explanation}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onLaunchAction('study', attempt.subjectId, attempt.topic)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>Study Concept</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onLaunchAction('quiz', attempt.subjectId, attempt.topic)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                        >
                          <ClipboardCheck className="h-3.5 w-3.5" />
                          <span>Practice Again</span>
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </section>
      )}

      {activeTab === 'worksheets' && (
        <section aria-label="Saved worksheets" className="space-y-4">
          {savedWorksheets.length === 0 ? (
            <div className="glass-panel rounded-3xl p-10 text-center space-y-3">
              <FileSpreadsheet className="h-8 w-8 text-slate-400 mx-auto" />
              <p className="font-display text-lg font-semibold text-slate-900">
                No saved worksheets yet
              </p>
              <p className="text-sm text-slate-600">
                Create a worksheet and click &ldquo;Save Progress&rdquo; to keep it here for study review.
              </p>
              <button
                type="button"
                onClick={() => onLaunchAction('worksheet', 'biology', 'Cell Structure & Organelles')}
                className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                Open Biology Worksheet
              </button>
            </div>
          ) : (
            savedWorksheets.map((record) => {
              const ws = record.worksheet;
              const sub = getSubjectById(ws.subjectId);
              const isOpen = expandedId === record.id;
              const answeredCount = Object.values(record.userResponses).filter((v) =>
                v.trim()
              ).length;
              const totalItems = ws.sections.reduce((acc, s) => acc + s.items.length, 0);

              return (
                <article key={record.id} className="glass-panel rounded-3xl p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium text-slate-500">
                        {sub.name} · {getGradeLabel(ws.grade)} ·{' '}
                        <span className="tabular-nums">
                          {answeredCount}/{totalItems} answered
                        </span>
                      </p>
                      <h2 className="font-display text-lg font-bold text-slate-950 mt-0.5">
                        {ws.title}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : record.id)}
                      aria-expanded={isOpen}
                      className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer min-h-[40px]"
                    >
                      <span>{isOpen ? 'Close' : 'View Answers'}</span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  {isOpen && (
                    <div className="border-t border-slate-200/80 pt-4 space-y-3">
                      {ws.sections.map((section) => (
                        <div key={section.id} className="space-y-2">
                          <p className="text-xs font-bold text-slate-700">{section.title}</p>
                          {section.items.map((item) => (
                            <div
                              key={item.id}
                              className="rounded-xl bg-white/85 border border-slate-200 p-3 text-xs space-y-1"
                            >
                              <p className="font-semibold text-slate-900">
                                {item.number}. {item.prompt}
                              </p>
                              <p className="text-slate-600">
                                Your response: {record.userResponses[item.id] || '—'}
                              </p>
                              <p className="text-emerald-800 font-medium">
                                Answer key: {item.answer}
                              </p>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </section>
      )}

      {activeTab === 'subjects' && (
        <section
          aria-label={`Progress across all ${SUBJECTS.length} subjects`}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {SUBJECTS.map((sub) => {
            const studiedCount = recentTopics.filter((r) => r.subjectId === sub.id).length;
            const stats = computeSubjectProgress(
              sub.id,
              quizAttempts,
              savedWorksheets,
              studiedCount
            );
            return (
              <div key={sub.id} className="glass-panel rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-slate-950">{sub.name}</h2>
                  <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                    {stats.masteryPercent}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200/80 overflow-hidden">
                  <div
                    className="rainbow-ribbon h-full rounded-full"
                    style={{ width: `${Math.max(4, stats.masteryPercent)}%` }}
                  />
                </div>
                <p className="text-xs text-slate-600 tabular-nums">
                  {stats.quizzesCompleted} quizzes · {stats.worksheetsCompleted} worksheets
                  {stats.averageScore !== null ? ` · Avg ${stats.averageScore}%` : ''}
                </p>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
