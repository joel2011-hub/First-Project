import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  ClipboardCheck,
  Globe,
  Loader2,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { getSubjectById } from '../data/curriculum';
import { AIRequestError, searchWithGrounding } from '../services/aiClient';
import type { GradeLevel, SearchGroundingResult, SubjectId } from '../types';
import { GroundedSourcesList } from './GroundedSourcesList';

interface SearchGroundingWidgetProps {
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
}

export function SearchGroundingWidget({
  grade,
  activeSubjectId,
  activeTopic,
  useSearchGrounding,
  onToggleUseSearchGrounding,
  onLaunchAction,
}: SearchGroundingWidgetProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<SearchGroundingResult | null>(null);

  const panelRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const activeSubject = getSubjectById(activeSubjectId);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handleClickOutside);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handleClickOutside);
      window.clearTimeout(timer);
    };
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await searchWithGrounding({
        query: trimmed,
        grade,
        subjectName: activeSubject.name,
      });
      setResult(data);
    } catch (err) {
      setErrorMsg(
        err instanceof AIRequestError
          ? err.message
          : 'Could not run Google Search lookup right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div ref={panelRef} className="relative">
      {/* Compact top-right trigger button: small, legible, clearly clickable */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="google-search-popover"
        aria-label="Google Search data lookup"
        title="Use Google Search data"
        className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-all min-h-[40px] cursor-pointer ${
          open || useSearchGrounding
            ? 'border-blue-300 bg-blue-50/90 text-blue-800 shadow-xs'
            : 'border-slate-200/90 bg-white/90 text-slate-700 hover:bg-white hover:text-slate-950'
        }`}
      >
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M21.4 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.3-1 2.3-2 3l3 2.4c1.8-1.6 3-4.1 3-7.7z"
          />
          <path
            fill="#34A853"
            d="M12 21.8c2.6 0 4.8-.9 6.4-2.4l-3-2.4c-.8.6-1.9 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5c1.6 3.2 4.9 5.4 8.8 5.4z"
          />
          <path
            fill="#FBBC05"
            d="M3.3 7.3l3.2 2.3C7.4 7.7 9.5 6.3 12 6.3c1.8 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.1 14.6 2.2 12 2.2c-3.8 0-7.1 2.2-8.7 5.1z"
          />
          <path
            fill="#EA4335"
            d="M12 6.3c1.8 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.1 14.6 2.2 12 2.2c-3.8 0-7.1 2.2-8.7 5.1l3.2 2.3C7.4 7.7 9.5 6.3 12 6.3z"
          />
        </svg>
        <span>Search</span>
        {useSearchGrounding && (
          <span
            className="h-2 w-2 rounded-full bg-emerald-500"
            aria-label="Live search grounding active"
          />
        )}
      </button>

      {open && (
        <div
          id="google-search-popover"
          role="dialog"
          aria-label="Google Search data grounding"
          className="fixed sm:absolute right-4 sm:right-0 top-[66px] sm:top-[calc(100%+10px)] z-50 w-[calc(100vw-2rem)] sm:w-[440px] max-h-[80vh] overflow-y-auto glass-panel rounded-3xl p-5 shadow-xl border border-slate-200/90 space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-950">
                <Globe className="h-4 w-4 text-blue-600" />
                <span>Google Search Data</span>
              </div>
              <p className="text-xs text-slate-600">
                Look up current facts and ground your High School lessons with live web sources.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close Google Search panel"
              className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Toggle for automatic Search Grounding in Study/Quiz/Worksheet */}
          <div className="glass-subtle rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                <span>Ground Study, Quizzes &amp; Worksheets</span>
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {useSearchGrounding
                  ? 'On — AI lessons pull live web facts & links.'
                  : 'Off — click to include live Google Search data.'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={useSearchGrounding}
              onClick={onToggleUseSearchGrounding}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                useSearchGrounding ? 'bg-blue-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  useSearchGrounding ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Live Google Search Query Form */}
          <form onSubmit={handleSubmit} className="space-y-2.5">
            <label htmlFor="top-search-input" className="sr-only">
              Search up-to-date study facts
            </label>
            <div className="flex gap-2">
              <input
                ref={inputRef}
                id="top-search-input"
                type="text"
                maxLength={400}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  activeTopic
                    ? `Ask about ${activeTopic}…`
                    : 'Ask for current Economics, Biology, or study facts…'
                }
                className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <button
                type="submit"
                disabled={loading || !query.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer shrink-0"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                <span>Go</span>
              </button>
            </div>
          </form>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-xs text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {result && (
            <div className="space-y-3 pt-2 border-t border-slate-200/70">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-500">
                  Grounded Answer · {result.query}
                </p>
                <div className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-line">
                  {result.answer}
                </div>
              </div>

              <GroundedSourcesList sources={result.sources} title="Verified Web Sources" />

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onLaunchAction('study', activeSubjectId, result.query);
                    setOpen(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Study This Topic</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onLaunchAction('quiz', activeSubjectId, result.query);
                    setOpen(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  <span>Quiz Me</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
