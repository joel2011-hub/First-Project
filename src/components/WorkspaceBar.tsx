import { Sparkles, VolumeX, Waves } from 'lucide-react';
import type { GradeLevel } from '../types';
import { GRADE_LEVELS, getDefaultDifficultyForGrade } from '../utils/studyLogic';

interface WorkspaceBarProps {
  grade: GradeLevel;
  reducedMotion: boolean;
  aiConfigured: boolean | null;
  onChangeGrade: (grade: GradeLevel) => void;
  onToggleReducedMotion: () => void;
}

export function WorkspaceBar({
  grade,
  reducedMotion,
  aiConfigured,
  onChangeGrade,
  onToggleReducedMotion,
}: WorkspaceBarProps) {
  const suggestedDifficulty = getDefaultDifficultyForGrade(grade);

  return (
    <section
      aria-label="Grade level and study preferences"
      className="no-print w-full mx-auto max-w-[1200px] px-4 pt-4 sm:px-6"
    >
      <div className="glass-subtle rounded-2xl px-4 py-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <span className="text-xs sm:text-sm font-medium text-slate-600 whitespace-nowrap">
            High School Grade
          </span>

          <div
            role="group"
            aria-label="Grade selector"
            className="inline-flex items-center rounded-xl bg-slate-100/90 p-1 border border-slate-200/70"
          >
            {GRADE_LEVELS.map((item) => {
              const active = grade === item.grade;
              return (
                <button
                  key={item.grade}
                  type="button"
                  onClick={() => onChangeGrade(item.grade)}
                  aria-pressed={active}
                  className={`rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer min-h-[36px] ${
                    active
                      ? 'bg-white text-slate-950 shadow-sm font-semibold'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <span className="hidden sm:inline text-xs text-slate-500">
            Default pace:{' '}
            <strong className="font-semibold text-slate-700 capitalize">
              {suggestedDifficulty}
            </strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3">
          {aiConfigured === false && (
            <span className="inline-flex items-center gap-1.5 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1">
              <Sparkles className="h-3.5 w-3.5 text-amber-600 shrink-0" />
              <span>Sample mode active · Set GEMINI_API_KEY for live AI generation</span>
            </span>
          )}

          <button
            type="button"
            onClick={onToggleReducedMotion}
            aria-pressed={reducedMotion}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white/85 px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-700 hover:bg-white hover:text-slate-950 transition-colors min-h-[40px] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {reducedMotion ? (
              <>
                <VolumeX className="h-4 w-4 text-slate-600" />
                <span>Calm Motion: On</span>
              </>
            ) : (
              <>
                <Waves className="h-4 w-4 text-blue-600" />
                <span>Calm Motion: Off</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
