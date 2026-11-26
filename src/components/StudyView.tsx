import { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  HelpCircle,
  Loader2,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import {
  getSubjectById,
  getTopicsForGrade,
  SAMPLE_STUDY_GUIDES,
  SUBJECTS,
} from '../data/curriculum';
import { AIRequestError, generateStudyGuide } from '../services/aiClient';
import type { Difficulty, GradeLevel, StudyGuide, SubjectId } from '../types';
import {
  getDefaultDifficultyForGrade,
  getGradeLabel,
  normalizeTopicInput,
} from '../utils/studyLogic';

import { GroundedSourcesList } from './GroundedSourcesList';

interface StudyViewProps {
  grade: GradeLevel;
  initialSubjectId: SubjectId;
  initialTopic?: string;
  aiConfigured: boolean | null;
  useSearchGrounding?: boolean;
  onRecordStudy: (guide: StudyGuide) => void;
  onStartQuiz: (subjectId: SubjectId, topic: string) => void;
  onStartWorksheet: (subjectId: SubjectId, topic: string) => void;
}

export function StudyView({
  grade,
  initialSubjectId,
  initialTopic,
  aiConfigured,
  useSearchGrounding = false,
  onRecordStudy,
  onStartQuiz,
  onStartWorksheet,
}: StudyViewProps) {
  const [subjectId, setSubjectId] = useState<SubjectId>(initialSubjectId);
  const [topicInput, setTopicInput] = useState<string>(initialTopic ?? '');
  const [difficulty, setDifficulty] = useState<Difficulty>(() =>
    getDefaultDifficultyForGrade(grade)
  );
  const [followUp, setFollowUp] = useState('');
  const [guide, setGuide] = useState<StudyGuide>(() => {
    return SAMPLE_STUDY_GUIDES[initialSubjectId] ?? SAMPLE_STUDY_GUIDES.biology;
  });
  const [showCheckAnswer, setShowCheckAnswer] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setSubjectId(initialSubjectId);
    if (initialTopic !== undefined) {
      setTopicInput(initialTopic);
    }
    if (SAMPLE_STUDY_GUIDES[initialSubjectId]) {
      setGuide(SAMPLE_STUDY_GUIDES[initialSubjectId]);
      setShowCheckAnswer(false);
    }
  }, [initialSubjectId, initialTopic]);

  useEffect(() => {
    setDifficulty(getDefaultDifficultyForGrade(grade));
  }, [grade]);

  const subject = getSubjectById(subjectId);
  const suggestedTopics = getTopicsForGrade(subjectId, grade);

  const handleGenerate = async (customTopic?: string, customFollowUp?: string) => {
    const rawTopic = customTopic ?? topicInput;
    const { resolvedTopic, assumptionNote } = normalizeTopicInput(
      rawTopic,
      subject.name,
      grade,
      suggestedTopics[0]?.title ?? subject.topics[0]?.title ?? subject.name
    );

    setTopicInput(resolvedTopic);
    setErrorMsg(null);
    setIsLoading(true);
    setShowCheckAnswer(false);

    try {
      const result = await generateStudyGuide({
        subjectId,
        subjectName: subject.name,
        grade,
        topic: resolvedTopic,
        difficulty,
        followUpQuestion: customFollowUp?.trim() || undefined,
        useSearchGrounding,
      });
      const finalGuide: StudyGuide = {
        ...result,
        assumptionNote,
      };
      setGuide(finalGuide);
      onRecordStudy(finalGuide);
      if (customFollowUp) setFollowUp('');
    } catch (err) {
      const message =
        err instanceof AIRequestError
          ? err.message
          : 'Could not generate the study guide right now. Please try again.';
      setErrorMsg(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadSample = (sampleKey: 'biology' | 'economics') => {
    const sample = SAMPLE_STUDY_GUIDES[sampleKey];
    setSubjectId(sample.subjectId);
    setTopicInput(sample.topic);
    setGuide(sample);
    setErrorMsg(null);
    setShowCheckAnswer(false);
    onRecordStudy(sample);
  };

  return (
    <div className="space-y-6">
      {/* Study Controls */}
      <section aria-labelledby="study-setup-heading" className="glass-panel rounded-3xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-blue-700">
              Guided Study Mode · {getGradeLabel(grade)}
            </p>
            <h1 id="study-setup-heading" className="font-display text-2xl font-bold text-slate-950">
              Understand Concepts Step by Step
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleLoadSample('biology')}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer min-h-[38px]"
            >
              Sample: Cell Transport
            </button>
            <button
              type="button"
              onClick={() => handleLoadSample('economics')}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer min-h-[38px]"
            >
              Sample: Supply &amp; Demand
            </button>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleGenerate();
          }}
          className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
        >
          <div className="md:col-span-3 space-y-1.5">
            <label htmlFor="study-subject" className="block text-xs font-semibold text-slate-700">
              Subject
            </label>
            <select
              id="study-subject"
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

          <div className="md:col-span-5 space-y-1.5">
            <label htmlFor="study-topic" className="block text-xs font-semibold text-slate-700">
              Topic (or leave blank for a grade suggestion)
            </label>
            <input
              id="study-topic"
              type="text"
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
              placeholder={`e.g. ${suggestedTopics[0]?.title ?? 'Photosynthesis'}`}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 min-h-[44px]"
            />
          </div>

          <div className="md:col-span-2 space-y-1.5">
            <label htmlFor="study-difficulty" className="block text-xs font-semibold text-slate-700">
              Depth
            </label>
            <select
              id="study-difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 min-h-[44px]"
            >
              <option value="foundational">Foundational</option>
              <option value="standard">Standard</option>
              <option value="challenge">Challenge</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer min-h-[44px] whitespace-nowrap"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Building...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Explain Topic</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Suggested topic quick-picks */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs font-medium text-slate-500">Suggested topics:</span>
          {suggestedTopics.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleGenerate(item.title)}
              disabled={isLoading}
              className="rounded-lg border border-slate-200/90 bg-white/80 hover:bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:text-blue-700 transition-colors cursor-pointer"
            >
              {item.title}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 text-sm text-red-900">
              <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">AI explanation unavailable</p>
                <p className="text-red-800">{errorMsg}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleGenerate()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-800 hover:bg-red-100/60 shrink-0 cursor-pointer min-h-[38px]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}
      </section>

      {/* Active Study Guide Display */}
      {isLoading ? (
        <div
          aria-live="polite"
          className="glass-panel rounded-3xl p-10 flex flex-col items-center justify-center text-center space-y-3"
        >
          <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
          <p className="font-display text-lg font-semibold text-slate-900">
            Creating your {getGradeLabel(grade)} study guide...
          </p>
          <p className="text-sm text-slate-600 max-w-md">
            Breaking down key steps, worked examples, and vocabulary for {topicInput || subject.name}.
          </p>
        </div>
      ) : (
        <article className="glass-panel rounded-3xl p-6 sm:p-8 space-y-8">
          {/* Header */}
          <header className="space-y-3 border-b border-slate-200/80 pb-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-medium text-slate-500">
                <span>{getSubjectById(guide.subjectId).name}</span>
                <span aria-hidden="true"> · </span>
                <span>{getGradeLabel(guide.grade)}</span>
                <span aria-hidden="true"> · </span>
                <span className="capitalize">{guide.difficulty}</span>
                <span aria-hidden="true"> · </span>
                <span>{guide.source === 'gemini' ? 'Generated with Gemini' : 'Built-in Sample Lesson'}</span>
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onStartQuiz(guide.subjectId, guide.topic)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer min-h-[38px]"
                >
                  <ClipboardCheck className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Quiz This Topic</span>
                </button>
                <button
                  type="button"
                  onClick={() => onStartWorksheet(guide.subjectId, guide.topic)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer min-h-[38px]"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-amber-600" />
                  <span>Make Worksheet</span>
                </button>
              </div>
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 text-balance">
              {guide.topic}
            </h2>

            {guide.assumptionNote && (
              <p className="rounded-xl bg-blue-50/80 border border-blue-200/80 px-3.5 py-2.5 text-xs text-blue-900">
                {guide.assumptionNote}
              </p>
            )}

            <p className="text-base text-slate-700 leading-relaxed max-w-3xl">
              {guide.overview}
            </p>
            <p className="text-sm text-slate-600">
              <strong className="font-semibold text-slate-800">Why it matters: </strong>
              {guide.whyItMatters}
            </p>
          </header>

          {/* Step-by-step breakdown */}
          <section aria-labelledby="steps-heading" className="space-y-4">
            <h3 id="steps-heading" className="font-display text-lg font-bold text-slate-950 flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-blue-600" />
              <span>Step-by-Step Breakdown</span>
            </h3>

            <ol className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {guide.steps.map((step) => (
                <li
                  key={step.stepNumber}
                  className="rounded-2xl bg-white/80 border border-slate-200/80 p-5 space-y-2"
                >
                  <p className="text-xs font-mono font-semibold text-blue-700">
                    Step {step.stepNumber}
                  </p>
                  <h4 className="font-display text-base font-bold text-slate-900">
                    {step.heading}
                  </h4>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {step.explanation}
                  </p>
                  {step.example && (
                    <p className="text-xs text-slate-600 bg-slate-50 rounded-xl p-3 border border-slate-200/60">
                      <strong className="font-semibold text-slate-800">Example: </strong>
                      {step.example}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </section>

          {/* Worked Example & Key Vocabulary */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section
              aria-labelledby="worked-example-heading"
              className="lg:col-span-7 rounded-2xl bg-white/85 border border-slate-200/80 p-5 space-y-3"
            >
              <h3 id="worked-example-heading" className="font-display text-lg font-bold text-slate-950">
                Worked Example
              </h3>
              <p className="text-sm font-medium text-slate-900 bg-blue-50/60 rounded-xl p-3.5 border border-blue-100">
                {guide.workedExample.prompt}
              </p>
              <ol className="space-y-2 list-decimal list-inside text-sm text-slate-700 leading-relaxed">
                {guide.workedExample.solutionSteps.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ol>
              <p className="text-xs text-emerald-800 bg-emerald-50/80 border border-emerald-200/80 rounded-xl p-3">
                <strong className="font-semibold">Key takeaway: </strong>
                {guide.workedExample.takeaway}
              </p>
            </section>

            <section
              aria-labelledby="vocabulary-heading"
              className="lg:col-span-5 rounded-2xl bg-white/85 border border-slate-200/80 p-5 space-y-3"
            >
              <h3 id="vocabulary-heading" className="font-display text-lg font-bold text-slate-950">
                Key Vocabulary
              </h3>
              <dl className="divide-y divide-slate-200/70">
                {guide.vocabulary.map((vocab) => (
                  <div key={vocab.term} className="py-2.5 first:pt-0 last:pb-0">
                    <dt className="text-sm font-semibold text-slate-900">{vocab.term}</dt>
                    <dd className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      {vocab.definition}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>

          {/* Common Misconception & Quick Check */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section
              aria-labelledby="misconception-heading"
              className="rounded-2xl bg-amber-50/60 border border-amber-200/80 p-5 space-y-2"
            >
              <h3 id="misconception-heading" className="font-display text-base font-bold text-slate-950">
                Common Mistake to Watch Out For
              </h3>
              <p className="text-sm text-slate-700">
                <strong className="font-semibold text-amber-900">Myth: </strong>
                {guide.commonMisconception.myth}
              </p>
              <p className="text-sm text-slate-800">
                <strong className="font-semibold text-emerald-800">Reality: </strong>
                {guide.commonMisconception.reality}
              </p>
            </section>

            <section
              aria-labelledby="self-check-heading"
              className="rounded-2xl bg-white/85 border border-slate-200/80 p-5 space-y-3"
            >
              <h3 id="self-check-heading" className="font-display text-base font-bold text-slate-950 flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-blue-600" />
                <span>Quick Self-Check</span>
              </h3>
              <p className="text-sm text-slate-800">{guide.checkQuestion.prompt}</p>
              <button
                type="button"
                onClick={() => setShowCheckAnswer((prev) => !prev)}
                className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer min-h-[38px]"
              >
                {showCheckAnswer ? 'Hide Answer' : 'Reveal Answer'}
              </button>
              {showCheckAnswer && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-950 flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{guide.checkQuestion.answer}</span>
                </div>
              )}
            </section>
          </div>

          {/* Ask a Follow-up Question */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!followUp.trim()) return;
              handleGenerate(guide.topic, followUp);
            }}
            className="pt-4 border-t border-slate-200/80 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end"
          >
            <div className="flex-1 space-y-1.5">
              <label htmlFor="follow-up-question" className="block text-xs font-semibold text-slate-700">
                Still unsure about part of {guide.topic}? Ask a question to regenerate with extra focus:
              </label>
              <input
                id="follow-up-question"
                type="text"
                value={followUp}
                onChange={(e) => setFollowUp(e.target.value)}
                placeholder="e.g. Why do plant cells need both chloroplasts and mitochondria?"
                disabled={aiConfigured === false || isLoading}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 min-h-[44px] disabled:opacity-60"
              />
            </div>
            <button
              type="submit"
              disabled={!followUp.trim() || aiConfigured === false || isLoading}
              className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer min-h-[44px] whitespace-nowrap"
            >
              Explain This Part
            </button>
          </form>
          <GroundedSourcesList sources={guide.sources} />
        </article>
      )}
    </div>
  );
}
