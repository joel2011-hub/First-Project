import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  getSubjectById,
  getTopicsForGrade,
  SAMPLE_QUIZ_SESSION,
  SUBJECTS,
} from '../data/curriculum';
import { AIRequestError, generateQuiz } from '../services/aiClient';
import type {
  Difficulty,
  GradeLevel,
  QuizAttempt,
  QuizSession,
  SubjectId,
} from '../types';
import {
  calculateQuizScore,
  evaluateAnswer,
  getDefaultDifficultyForGrade,
  getDefaultQuestionCount,
  getGradeLabel,
  normalizeTopicInput,
} from '../utils/studyLogic';

import { GroundedSourcesList } from './GroundedSourcesList';

interface QuizViewProps {
  grade: GradeLevel;
  initialSubjectId: SubjectId;
  initialTopic?: string;
  useSearchGrounding?: boolean;
  onCompleteQuiz: (attempt: QuizAttempt) => void;
  onStudyTopic: (subjectId: SubjectId, topic: string) => void;
}

export function QuizView({
  grade,
  initialSubjectId,
  initialTopic,
  useSearchGrounding = false,
  onCompleteQuiz,
  onStudyTopic,
}: QuizViewProps) {
  const [subjectId, setSubjectId] = useState<SubjectId>(initialSubjectId);
  const [topicInput, setTopicInput] = useState<string>(initialTopic ?? '');
  const [difficulty, setDifficulty] = useState<Difficulty>(() =>
    getDefaultDifficultyForGrade(grade)
  );
  const [questionCount, setQuestionCount] = useState<number>(() =>
    getDefaultQuestionCount(grade, 'quiz')
  );

  const [session, setSession] = useState<QuizSession>(SAMPLE_QUIZ_SESSION);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [draftAnswer, setDraftAnswer] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checkedQuestions, setCheckedQuestions] = useState<Record<string, boolean>>({});
  const [finishedAttempt, setFinishedAttempt] = useState<QuizAttempt | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setSubjectId(initialSubjectId);
    if (initialTopic !== undefined) {
      setTopicInput(initialTopic);
    }
  }, [initialSubjectId, initialTopic]);

  useEffect(() => {
    setDifficulty(getDefaultDifficultyForGrade(grade));
    setQuestionCount(getDefaultQuestionCount(grade, 'quiz'));
  }, [grade]);

  const subject = getSubjectById(subjectId);
  const suggestedTopics = getTopicsForGrade(subjectId, grade);

  const startSession = (nextSession: QuizSession) => {
    setSession(nextSession);
    setCurrentIndex(0);
    setDraftAnswer('');
    setAnswers({});
    setCheckedQuestions({});
    setFinishedAttempt(null);
    setErrorMsg(null);
  };

  const handleGenerateQuiz = async () => {
    const { resolvedTopic, assumptionNote } = normalizeTopicInput(
      topicInput,
      subject.name,
      grade,
      suggestedTopics[0]?.title ?? subject.topics[0]?.title ?? subject.name
    );

    setTopicInput(resolvedTopic);
    setErrorMsg(null);
    setIsLoading(true);

    try {
      const generated = await generateQuiz({
        subjectId,
        subjectName: subject.name,
        grade,
        topic: resolvedTopic,
        difficulty,
        questionCount,
        useSearchGrounding,
      });
      startSession({ ...generated, assumptionNote });
    } catch (err) {
      const msg =
        err instanceof AIRequestError
          ? err.message
          : 'Could not generate quiz questions right now. Please try again.';
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadSampleQuiz = () => {
    setSubjectId(SAMPLE_QUIZ_SESSION.subjectId);
    setTopicInput(SAMPLE_QUIZ_SESSION.topic);
    startSession(SAMPLE_QUIZ_SESSION);
  };

  const activeQuestion = session.questions[currentIndex];
  const isCurrentChecked = activeQuestion ? Boolean(checkedQuestions[activeQuestion.id]) : false;
  const savedUserAnswer = activeQuestion ? answers[activeQuestion.id] ?? '' : '';
  const currentEvaluation =
    activeQuestion && isCurrentChecked
      ? evaluateAnswer(activeQuestion, savedUserAnswer)
      : null;

  const handleSubmitCurrentAnswer = () => {
    if (!activeQuestion) return;
    const chosen = draftAnswer.trim();
    if (!chosen) return;

    setAnswers((prev) => ({ ...prev, [activeQuestion.id]: chosen }));
    setCheckedQuestions((prev) => ({ ...prev, [activeQuestion.id]: true }));
  };

  const handleAdvance = () => {
    if (currentIndex + 1 < session.questions.length) {
      const nextIdx = currentIndex + 1;
      const nextQ = session.questions[nextIdx];
      setCurrentIndex(nextIdx);
      setDraftAnswer(answers[nextQ.id] ?? '');
      return;
    }

    const summary = calculateQuizScore(session.questions, answers);
    const attempt: QuizAttempt = {
      id: `attempt-${Date.now()}`,
      quizId: session.id,
      subjectId: session.subjectId,
      grade: session.grade,
      topic: session.topic,
      difficulty: session.difficulty,
      score: summary.percentage,
      correctCount: summary.correctCount,
      totalCount: summary.totalCount,
      answers,
      missedQuestions: summary.missedQuestions,
      completedAt: new Date().toISOString(),
      questions: session.questions,
    };
    setFinishedAttempt(attempt);
    onCompleteQuiz(attempt);
  };

  return (
    <div className="space-y-6">
      {/* Quiz Configurator */}
      <section aria-labelledby="quiz-setup-heading" className="glass-panel rounded-3xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-emerald-700">
              Interactive Practice Quiz · {getGradeLabel(grade)}
            </p>
            <h1 id="quiz-setup-heading" className="font-display text-2xl font-bold text-slate-950">
              Test Your Knowledge with Instant Feedback
            </h1>
          </div>

          <button
            type="button"
            onClick={handleLoadSampleQuiz}
            className="self-start md:self-auto rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer min-h-[38px]"
          >
            Reset to Sample Biology Quiz
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleGenerateQuiz();
          }}
          className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
        >
          <div className="md:col-span-3 space-y-1.5">
            <label htmlFor="quiz-subject" className="block text-xs font-semibold text-slate-700">
              Subject
            </label>
            <select
              id="quiz-subject"
              value={subjectId}
              onChange={(e) => {
                const nextSub = e.target.value as SubjectId;
                setSubjectId(nextSub);
                const nextTopics = getTopicsForGrade(nextSub, grade);
                if (nextTopics[0]) setTopicInput(nextTopics[0].title);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 min-h-[44px]"
            >
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4 space-y-1.5">
            <label htmlFor="quiz-topic" className="block text-xs font-semibold text-slate-700">
              Topic (optional for grade default)
            </label>
            <input
              id="quiz-topic"
              type="text"
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
              placeholder={`e.g. ${suggestedTopics[0]?.title ?? 'Key Concepts'}`}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 min-h-[44px]"
            />
          </div>

          <div className="md:col-span-2 space-y-1.5">
            <label htmlFor="quiz-difficulty" className="block text-xs font-semibold text-slate-700">
              Difficulty
            </label>
            <select
              id="quiz-difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 min-h-[44px]"
            >
              <option value="foundational">Foundational</option>
              <option value="standard">Standard</option>
              <option value="challenge">Challenge</option>
            </select>
          </div>

          <div className="md:col-span-1 space-y-1.5">
            <label htmlFor="quiz-count" className="block text-xs font-semibold text-slate-700">
              Questions
            </label>
            <select
              id="quiz-count"
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2.5 text-sm text-slate-900 min-h-[44px] tabular-nums"
            >
              {[3, 4, 5, 6, 8, 10].map((num) => (
                <option key={num} value={num}>
                  {num}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60 transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Creating...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>New AI Quiz</span>
                </>
              )}
            </button>
          </div>
        </form>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 text-sm text-red-900">
              <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Quiz generation unavailable</p>
                <p className="text-red-800">{errorMsg}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleGenerateQuiz}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-800 hover:bg-red-100/60 shrink-0 cursor-pointer min-h-[38px]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}
      </section>

      {/* Active Quiz Area */}
      {isLoading ? (
        <div
          aria-live="polite"
          className="glass-panel rounded-3xl p-10 flex flex-col items-center justify-center text-center space-y-3"
        >
          <Loader2 className="h-8 w-8 text-emerald-600 animate-spin" />
          <p className="font-display text-lg font-semibold text-slate-900">
            Writing {questionCount} {getGradeLabel(grade)} quiz questions...
          </p>
          <p className="text-sm text-slate-600 max-w-md">
            Mixing multiple-choice and short-answer prompts with clear explanations for {topicInput || subject.name}.
          </p>
        </div>
      ) : finishedAttempt ? (
        /* Results & Missed Question Review */
        <section aria-labelledby="quiz-results-heading" className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-6">
            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-500">
                {getSubjectById(finishedAttempt.subjectId).name} · {getGradeLabel(finishedAttempt.grade)}
              </p>
              <h2 id="quiz-results-heading" className="font-display text-2xl sm:text-3xl font-bold text-slate-950">
                Quiz Complete: {finishedAttempt.topic}
              </h2>
              <p className="text-sm text-slate-600">
                Saved to your Progress &amp; Review History automatically.
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 px-6 py-4 text-center shrink-0">
              <p className="text-xs font-medium text-slate-500">Final Score</p>
              <p className="font-display text-3xl font-bold text-slate-950 tabular-nums">
                {finishedAttempt.score}%
              </p>
              <p className="text-xs text-slate-600 tabular-nums">
                {finishedAttempt.correctCount} of {finishedAttempt.totalCount} correct
              </p>
            </div>
          </div>

          {finishedAttempt.missedQuestions.length === 0 ? (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 flex items-start gap-3">
              <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-display font-bold text-emerald-950">
                  Perfect score!
                </p>
                <p className="text-sm text-emerald-900 mt-0.5">
                  You answered every question accurately. Try raising the difficulty or exploring a new topic next.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <h3 className="font-display text-lg font-bold text-slate-950">
                Review Missed Questions ({finishedAttempt.missedQuestions.length})
              </h3>
              <ul className="space-y-3">
                {finishedAttempt.missedQuestions.map(({ question, userAnswer }, idx) => (
                  <li
                    key={question.id}
                    className="rounded-2xl bg-white/85 border border-slate-200/80 p-5 space-y-2.5"
                  >
                    <p className="text-xs font-semibold text-slate-500">
                      Missed Question {idx + 1} · {question.type === 'multiple-choice' ? 'Multiple Choice' : 'Short Answer'}
                    </p>
                    <p className="font-medium text-slate-950">{question.prompt}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pt-1">
                      <div className="rounded-xl bg-red-50/80 border border-red-200/80 p-3">
                        <p className="text-xs font-semibold text-red-800">Your Answer</p>
                        <p className="text-red-950 mt-0.5">{userAnswer || 'No response'}</p>
                      </div>
                      <div className="rounded-xl bg-emerald-50/80 border border-emerald-200/80 p-3">
                        <p className="text-xs font-semibold text-emerald-800">Correct Answer</p>
                        <p className="text-emerald-950 mt-0.5">{question.correctAnswer}</p>
                      </div>
                    </div>
                    <p className="text-sm text-slate-700 pt-1">
                      <strong className="font-semibold text-slate-900">Why: </strong>
                      {question.explanation}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => startSession(session)}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer min-h-[44px]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Retake This Quiz</span>
            </button>
            <button
              type="button"
              onClick={() => onStudyTopic(finishedAttempt.subjectId, finishedAttempt.topic)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer min-h-[44px]"
            >
              <span>Review Topic in Study Mode</span>
            </button>
          </div>
        </section>
      ) : activeQuestion ? (
        /* Question Player */
        <section aria-labelledby="active-question-heading" className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 pb-4">
            <div>
              <p className="text-xs font-medium text-slate-500">
                {getSubjectById(session.subjectId).name} · {session.topic} ·{' '}
                <span className="capitalize">{session.difficulty}</span>
              </p>
              <p className="text-sm font-semibold text-slate-800 mt-0.5 tabular-nums">
                Question {currentIndex + 1} of {session.questions.length} ·{' '}
                {activeQuestion.type === 'multiple-choice' ? 'Multiple Choice' : 'Short Answer'}
              </p>
            </div>
            <div className="flex items-center gap-1.5" aria-label="Question progress">
              {session.questions.map((q, idx) => {
                const done = Boolean(checkedQuestions[q.id]);
                const active = idx === currentIndex;
                return (
                  <span
                    key={q.id}
                    className={`h-2.5 rounded-full transition-all ${
                      active
                        ? 'w-7 bg-blue-600'
                        : done
                          ? 'w-2.5 bg-emerald-500'
                          : 'w-2.5 bg-slate-200'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {session.assumptionNote && (
            <p className="rounded-xl bg-blue-50/80 border border-blue-200/80 px-3.5 py-2 text-xs text-blue-900">
              {session.assumptionNote}
            </p>
          )}

          <h2 id="active-question-heading" className="font-display text-xl sm:text-2xl font-bold text-slate-950 leading-snug">
            {activeQuestion.prompt}
          </h2>

          {activeQuestion.type === 'multiple-choice' && activeQuestion.choices ? (
            <div role="radiogroup" aria-label="Answer choices" className="grid grid-cols-1 gap-3">
              {activeQuestion.choices.map((choice, idx) => {
                const isSelected = (isCurrentChecked ? savedUserAnswer : draftAnswer) === choice;
                const isCorrectChoice = choice === activeQuestion.correctAnswer;

                let choiceStyle =
                  'border-slate-200 bg-white/85 hover:bg-white text-slate-900';
                if (isCurrentChecked) {
                  if (isCorrectChoice) {
                    choiceStyle = 'border-emerald-500 bg-emerald-50/90 text-emerald-950';
                  } else if (isSelected && !isCorrectChoice) {
                    choiceStyle = 'border-red-400 bg-red-50/90 text-red-950';
                  } else {
                    choiceStyle = 'border-slate-200/70 bg-white/60 text-slate-500';
                  }
                } else if (isSelected) {
                  choiceStyle = 'border-blue-600 bg-blue-50/90 text-blue-950 ring-2 ring-blue-600/20';
                }

                return (
                  <button
                    key={choice}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={isCurrentChecked}
                    onClick={() => setDraftAnswer(choice)}
                    className={`w-full rounded-2xl border px-4 py-3.5 text-left text-sm sm:text-base font-medium transition-all flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default min-h-[48px] ${choiceStyle}`}
                  >
                    <span className="flex items-center gap-3">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-xs font-mono font-bold text-slate-700 shrink-0">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{choice}</span>
                    </span>
                    {isCurrentChecked && isCorrectChoice && (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                    )}
                    {isCurrentChecked && isSelected && !isCorrectChoice && (
                      <XCircle className="h-5 w-5 text-red-600 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              <label htmlFor="short-answer-input" className="block text-sm font-medium text-slate-700">
                Your Answer
              </label>
              <textarea
                id="short-answer-input"
                rows={3}
                disabled={isCurrentChecked}
                value={isCurrentChecked ? savedUserAnswer : draftAnswer}
                onChange={(e) => setDraftAnswer(e.target.value)}
                placeholder="Type a clear explanation or answer..."
                className="w-full rounded-2xl border border-slate-200 bg-white p-3.5 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 disabled:bg-slate-50"
              />
            </div>
          )}

          {/* Immediate Feedback Banner */}
          {isCurrentChecked && currentEvaluation && (
            <div
              role="status"
              aria-live="polite"
              className={`rounded-2xl border p-4 sm:p-5 space-y-2 ${
                currentEvaluation.isCorrect
                  ? 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
                  : 'bg-red-50/90 border-red-200 text-red-950'
              }`}
            >
              <div className="flex items-center gap-2 font-display font-bold text-base">
                {currentEvaluation.isCorrect ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                    <span>Correct!</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-red-600 shrink-0" />
                    <span>Not quite — let&apos;s review</span>
                  </>
                )}
              </div>
              <p className="text-sm">{currentEvaluation.feedbackNote}</p>
              <p className="text-sm pt-1">
                <strong className="font-semibold">Explanation: </strong>
                {activeQuestion.explanation}
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <span className="text-xs text-slate-500 flex items-center gap-1.5">
              <ClipboardCheck className="h-4 w-4 text-slate-400" />
              <span>Immediate feedback after every question</span>
            </span>

            {!isCurrentChecked ? (
              <button
                type="button"
                disabled={!draftAnswer.trim()}
                onClick={handleSubmitCurrentAnswer}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer min-h-[44px]"
              >
                <span>Check Answer</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleAdvance}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer min-h-[44px]"
              >
                <span>
                  {currentIndex + 1 < session.questions.length
                    ? 'Next Question'
                    : 'Finish & See Score'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </section>
      ) : null}

      <GroundedSourcesList sources={session.sources} />
    </div>
  );
}
