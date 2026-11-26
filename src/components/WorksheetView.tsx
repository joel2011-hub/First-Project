import { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookmarkCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Printer,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import {
  getSubjectById,
  getTopicsForGrade,
  SAMPLE_BIOLOGY_WORKSHEET,
  SUBJECTS,
} from '../data/curriculum';
import { AIRequestError, generateWorksheet } from '../services/aiClient';
import type {
  Difficulty,
  GradeLevel,
  SavedWorksheetRecord,
  SubjectId,
  WorksheetDocument,
} from '../types';
import {
  getDefaultDifficultyForGrade,
  getDefaultQuestionCount,
  getGradeLabel,
  normalizeTopicInput,
} from '../utils/studyLogic';
import { DiagramPreview } from './DiagramPreview';
import { GroundedSourcesList } from './GroundedSourcesList';

interface WorksheetViewProps {
  grade: GradeLevel;
  initialSubjectId: SubjectId;
  initialTopic?: string;
  useSearchGrounding?: boolean;
  onSaveWorksheet: (record: SavedWorksheetRecord) => void;
}

export function WorksheetView({
  grade,
  initialSubjectId,
  initialTopic,
  useSearchGrounding = false,
  onSaveWorksheet,
}: WorksheetViewProps) {
  const [subjectId, setSubjectId] = useState<SubjectId>(initialSubjectId);
  const [topicInput, setTopicInput] = useState<string>(initialTopic ?? '');
  const [difficulty, setDifficulty] = useState<Difficulty>(() =>
    getDefaultDifficultyForGrade(grade)
  );
  const [questionCount, setQuestionCount] = useState<number>(() =>
    getDefaultQuestionCount(grade, 'worksheet')
  );
  const [focusStyle, setFocusStyle] = useState<string>('');

  const [worksheet, setWorksheet] = useState<WorksheetDocument>(SAMPLE_BIOLOGY_WORKSHEET);
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [showAnswerKey, setShowAnswerKey] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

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
    setQuestionCount(getDefaultQuestionCount(grade, 'worksheet'));
  }, [grade]);

  const subject = getSubjectById(subjectId);
  const suggestedTopics = getTopicsForGrade(subjectId, grade);

  const handleGenerate = async (overrideSubjectId?: SubjectId, overrideTopic?: string) => {
    const activeSubId = overrideSubjectId ?? subjectId;
    const activeSub = getSubjectById(activeSubId);
    const activeTopics = getTopicsForGrade(activeSubId, grade);
    const rawTopic = overrideTopic ?? topicInput;

    const { resolvedTopic, assumptionNote } = normalizeTopicInput(
      rawTopic,
      activeSub.name,
      grade,
      activeTopics[0]?.title ?? activeSub.topics[0]?.title ?? activeSub.name
    );

    if (overrideSubjectId) setSubjectId(overrideSubjectId);
    setTopicInput(resolvedTopic);
    setErrorMsg(null);
    setIsLoading(true);
    setSavedNotice(false);

    try {
      const result = await generateWorksheet({
        subjectId: activeSubId,
        subjectName: activeSub.name,
        grade,
        topic: resolvedTopic,
        difficulty,
        questionCount,
        focusStyle: focusStyle.trim() || undefined,
        useSearchGrounding,
      });
      setWorksheet({ ...result, assumptionNote });
      setResponses({});
      setShowAnswerKey(false);
    } catch (err) {
      const msg =
        err instanceof AIRequestError
          ? err.message
          : 'Could not generate worksheet right now. Please try again.';
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadSampleBiology = () => {
    setSubjectId('biology');
    setTopicInput(SAMPLE_BIOLOGY_WORKSHEET.topic);
    setWorksheet(SAMPLE_BIOLOGY_WORKSHEET);
    setResponses({});
    setShowAnswerKey(false);
    setErrorMsg(null);
    setSavedNotice(false);
  };

  const handleSaveToHistory = () => {
    const record: SavedWorksheetRecord = {
      id: `saved-ws-${Date.now()}`,
      worksheet,
      userResponses: responses,
      savedAt: new Date().toISOString(),
    };
    onSaveWorksheet(record);
    setSavedNotice(true);
  };

  return (
    <div className="space-y-6">
      {/* Worksheet Request Form */}
      <section aria-labelledby="worksheet-setup-heading" className="no-print glass-panel rounded-3xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-amber-700">
              Worksheet &amp; Assignment Studio · {getGradeLabel(grade)}
            </p>
            <h1 id="worksheet-setup-heading" className="font-display text-2xl font-bold text-slate-950">
              Generate Printable &amp; Interactive Worksheets
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLoadSampleBiology}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer min-h-[38px]"
            >
              Sample Biology Cell Worksheet
            </button>
            <button
              type="button"
              onClick={() => handleGenerate('biology', 'Photosynthesis & Cellular Respiration')}
              disabled={isLoading}
              className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100/80 cursor-pointer min-h-[38px]"
            >
              Quick AI: Biology Photosynthesis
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
            <label htmlFor="ws-subject" className="block text-xs font-semibold text-slate-700">
              Subject
            </label>
            <select
              id="ws-subject"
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
            <label htmlFor="ws-topic" className="block text-xs font-semibold text-slate-700">
              Topic (or leave blank for grade default)
            </label>
            <input
              id="ws-topic"
              type="text"
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
              placeholder={`e.g. ${suggestedTopics[0]?.title ?? 'Cell Organelles'}`}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 min-h-[44px]"
            />
          </div>

          <div className="md:col-span-2 space-y-1.5">
            <label htmlFor="ws-difficulty" className="block text-xs font-semibold text-slate-700">
              Difficulty
            </label>
            <select
              id="ws-difficulty"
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
            <label htmlFor="ws-count" className="block text-xs font-semibold text-slate-700">
              Items
            </label>
            <select
              id="ws-count"
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2.5 text-sm text-slate-900 min-h-[44px] tabular-nums"
            >
              {[5, 6, 8, 10, 12].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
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
                  <span>Make Worksheet</span>
                </>
              )}
            </button>
          </div>
        </form>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <label htmlFor="ws-focus" className="text-xs font-medium text-slate-600 whitespace-nowrap">
            Optional focus:
          </label>
          <input
            id="ws-focus"
            type="text"
            value={focusStyle}
            onChange={(e) => setFocusStyle(e.target.value)}
            placeholder="e.g. Include extra vocabulary practice, lab analysis, or diagram labeling"
            className="flex-1 rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 min-h-[38px]"
          />
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 text-sm text-red-900">
              <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Worksheet generation unavailable</p>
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

      {/* Rendered Worksheet Document */}
      {isLoading ? (
        <div
          aria-live="polite"
          className="glass-panel rounded-3xl p-10 flex flex-col items-center justify-center text-center space-y-3"
        >
          <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
          <p className="font-display text-lg font-semibold text-slate-900">
            Formatting your {subject.name} worksheet...
          </p>
          <p className="text-sm text-slate-600 max-w-md">
            Organizing vocabulary, diagram interpretation, multiple-choice, and short-answer sections with a complete answer key.
          </p>
        </div>
      ) : (
        <article className="glass-panel rounded-3xl p-6 sm:p-8 space-y-8">
          <header className="space-y-4 border-b border-slate-200/80 pb-6">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500">
                  <span>{getSubjectById(worksheet.subjectId).name}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{getGradeLabel(worksheet.grade)}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="capitalize">{worksheet.difficulty}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="tabular-nums">~{worksheet.estimatedMinutes} min</span>
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 text-balance">
                  {worksheet.title}
                </h2>
                <p className="text-sm text-slate-600 max-w-3xl">
                  <strong className="font-semibold text-slate-800">Learning Objective: </strong>
                  {worksheet.learningObjective}
                </p>
              </div>

              <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowAnswerKey((prev) => !prev)}
                  aria-pressed={showAnswerKey}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer min-h-[40px]"
                >
                  {showAnswerKey ? (
                    <>
                      <EyeOff className="h-4 w-4 text-slate-600" />
                      <span>Hide Answer Key</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-4 w-4 text-blue-600" />
                      <span>Show Answer Key</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleSaveToHistory}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer min-h-[40px]"
                >
                  <BookmarkCheck className="h-4 w-4 text-emerald-600" />
                  <span>Save Progress</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer min-h-[40px]"
                >
                  <Printer className="h-4 w-4" />
                  <span>Print</span>
                </button>
              </div>
            </div>

            {worksheet.assumptionNote && (
              <p className="rounded-xl bg-blue-50/80 border border-blue-200/80 px-3.5 py-2 text-xs text-blue-900">
                {worksheet.assumptionNote}
              </p>
            )}

            {savedNotice && (
              <div
                role="status"
                className="no-print rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-medium text-emerald-900 flex items-center gap-2"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Worksheet and your current answers were saved to Progress &amp; History.</span>
              </div>
            )}
          </header>

          {/* Sections */}
          <div className="space-y-8">
            {worksheet.sections.map((section) => (
              <section key={section.id} className="space-y-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-950">
                    {section.title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-0.5">{section.instructions}</p>
                </div>

                <DiagramPreview
                  diagramKey={section.diagramKey}
                  caption={section.diagramCaption}
                />

                <div className="space-y-4">
                  {section.items.map((item) => {
                    const userVal = responses[item.id] ?? '';
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl bg-white/80 border border-slate-200/80 p-4 sm:p-5 space-y-3"
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="font-mono text-xs font-bold text-slate-500 mt-1 tabular-nums">
                            {item.number}.
                          </span>
                          <div className="flex-1 space-y-3">
                            <p className="text-sm sm:text-base font-medium text-slate-900">
                              {item.prompt}
                            </p>

                            {item.wordBank && item.wordBank.length > 0 && (
                              <p className="text-xs text-slate-500">
                                Word bank: {item.wordBank.join(' · ')}
                              </p>
                            )}

                            {item.type === 'multiple-choice' && item.choices && item.choices.length > 0 ? (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {item.choices.map((choice) => {
                                  const checked = userVal === choice;
                                  return (
                                    <button
                                      key={choice}
                                      type="button"
                                      onClick={() =>
                                        setResponses((prev) => ({ ...prev, [item.id]: choice }))
                                      }
                                      aria-pressed={checked}
                                      className={`rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer min-h-[42px] ${
                                        checked
                                          ? 'border-blue-600 bg-blue-50 text-blue-950 font-semibold'
                                          : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                                      }`}
                                    >
                                      {choice}
                                    </button>
                                  );
                                })}
                              </div>
                            ) : (
                              <div>
                                <label htmlFor={`ws-item-${item.id}`} className="sr-only">
                                  Response for question {item.number}
                                </label>
                                <input
                                  id={`ws-item-${item.id}`}
                                  type="text"
                                  value={userVal}
                                  onChange={(e) =>
                                    setResponses((prev) => ({
                                      ...prev,
                                      [item.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="Write your answer here..."
                                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 min-h-[42px]"
                                />
                              </div>
                            )}

                            {showAnswerKey && (
                              <div className="rounded-xl bg-emerald-50/85 border border-emerald-200/80 p-3 text-xs sm:text-sm text-emerald-950 space-y-1">
                                <p>
                                  <strong className="font-semibold">Answer: </strong>
                                  {item.answer}
                                </p>
                                <p className="text-emerald-900">{item.explanation}</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>

          <GroundedSourcesList sources={worksheet.sources} />
        </article>
      )}
    </div>
  );
}
