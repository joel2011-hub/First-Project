import { useMemo, useState } from 'react';
import { BookOpen, ClipboardCheck, FileSpreadsheet, Search } from 'lucide-react';
import { getTopicsForGrade, SUBJECTS } from '../data/curriculum';
import type { GradeLevel, SubjectDefinition, SubjectId } from '../types';
import { getGradeLabel } from '../utils/studyLogic';

interface SubjectsViewProps {
  grade: GradeLevel;
  onLaunchAction: (
    mode: 'study' | 'quiz' | 'worksheet',
    subjectId: SubjectId,
    topic?: string
  ) => void;
}

type CategoryFilter = 'All' | SubjectDefinition['category'];

const CATEGORIES: CategoryFilter[] = [
  'All',
  'Core',
  'STEM',
  'Humanities',
  'World & Creative',
];

const ACCENT_DOT: Record<SubjectDefinition['accentColor'], string> = {
  blue: 'bg-blue-600',
  red: 'bg-red-600',
  yellow: 'bg-amber-500',
  green: 'bg-emerald-600',
};

export function SubjectsView({ grade, onLaunchAction }: SubjectsViewProps) {
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [query, setQuery] = useState('');

  const filteredSubjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SUBJECTS.filter((sub) => {
      if (category !== 'All' && sub.category !== category) return false;
      if (!q) return true;
      const topicMatch = sub.topics.some(
        (t) => t.title.toLowerCase().includes(q) || t.summary.toLowerCase().includes(q)
      );
      return (
        sub.name.toLowerCase().includes(q) ||
        sub.description.toLowerCase().includes(q) ||
        topicMatch
      );
    });
  }, [category, query]);

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-3xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-blue-700">
              American High School Curriculum · {getGradeLabel(grade)}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950">
              All {SUBJECTS.length} High School Subjects &amp; Topics
            </h1>
            <p className="text-sm text-slate-600 max-w-2xl">
              Explore Biology, Economics, Spanish, Music, and core high school subjects tailored to Grades 10–12.
            </p>
          </div>

          <div className="w-full md:w-72">
            <label htmlFor="subject-search" className="sr-only">
              Search subjects or topics
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="subject-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search subjects or topics..."
                className="w-full rounded-xl border border-slate-200 bg-white/90 pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 min-h-[42px]"
              />
            </div>
          </div>
        </div>

        <div
          role="group"
          aria-label="Filter subjects by category"
          className="flex flex-wrap items-center gap-1.5 bg-slate-100/80 p-1 rounded-xl w-fit border border-slate-200/70"
        >
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                aria-pressed={active}
                className={`rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[36px] ${
                  active
                    ? 'bg-white text-slate-950 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {filteredSubjects.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center space-y-3">
          <p className="font-display text-lg font-semibold text-slate-900">
            No matching subjects or topics found
          </p>
          <p className="text-sm text-slate-600">
            Try clearing your search filter or entering a custom topic directly inside Study, Quiz, or Worksheet mode.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('All');
              setQuery('');
            }}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredSubjects.map((subject) => {
            const gradeTopics = getTopicsForGrade(subject.id, grade);
            return (
              <article
                key={subject.id}
                className="glass-panel rounded-3xl p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-slate-500 flex items-center gap-2">
                        <span
                          className={`inline-block h-2 w-2 rounded-full ${ACCENT_DOT[subject.accentColor]}`}
                          aria-hidden="true"
                        />
                        <span>{subject.category}</span>
                      </p>
                      <h2 className="font-display text-xl font-bold text-slate-950 mt-0.5">
                        {subject.name}
                      </h2>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onLaunchAction('study', subject.id, gradeTopics[0]?.title)}
                        className="rounded-lg bg-blue-50 hover:bg-blue-100 px-2.5 py-1.5 text-xs font-semibold text-blue-700 cursor-pointer min-h-[34px]"
                      >
                        Study
                      </button>
                      <button
                        type="button"
                        onClick={() => onLaunchAction('quiz', subject.id, gradeTopics[0]?.title)}
                        className="rounded-lg bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 cursor-pointer min-h-[34px]"
                      >
                        Quiz
                      </button>
                      <button
                        type="button"
                        onClick={() => onLaunchAction('worksheet', subject.id, gradeTopics[0]?.title)}
                        className="rounded-lg bg-amber-50 hover:bg-amber-100 px-2.5 py-1.5 text-xs font-semibold text-amber-800 cursor-pointer min-h-[34px]"
                      >
                        Sheet
                      </button>
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed">
                    {subject.description}
                  </p>

                  <div className="pt-2 space-y-2">
                    <p className="text-xs font-semibold text-slate-500">
                      Recommended for {getGradeLabel(grade)}
                    </p>
                    <ul className="space-y-2">
                      {gradeTopics.map((topic) => (
                        <li
                          key={topic.id}
                          className="rounded-2xl bg-white/75 border border-slate-200/75 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900">
                              {topic.title}
                            </p>
                            <p className="text-xs text-slate-500 line-clamp-1">
                              {topic.summary} · <span className="tabular-nums">{topic.estimatedMinutes} min</span>
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              aria-label={`Study ${topic.title}`}
                              onClick={() => onLaunchAction('study', subject.id, topic.title)}
                              className="p-2 rounded-lg text-slate-600 hover:text-blue-700 hover:bg-blue-50 cursor-pointer"
                              title="Study concept"
                            >
                              <BookOpen className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Quiz on ${topic.title}`}
                              onClick={() => onLaunchAction('quiz', subject.id, topic.title)}
                              className="p-2 rounded-lg text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                              title="Take quiz"
                            >
                              <ClipboardCheck className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Worksheet for ${topic.title}`}
                              onClick={() => onLaunchAction('worksheet', subject.id, topic.title)}
                              className="p-2 rounded-lg text-slate-600 hover:text-amber-700 hover:bg-amber-50 cursor-pointer"
                              title="Generate worksheet"
                            >
                              <FileSpreadsheet className="h-4 w-4" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
