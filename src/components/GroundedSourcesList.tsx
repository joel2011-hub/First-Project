import { ExternalLink, Globe } from 'lucide-react';
import type { GroundedSource } from '../types';

interface GroundedSourcesListProps {
  sources?: GroundedSource[];
  title?: string;
}

function isSafeHttpUrl(uri: string): boolean {
  return /^https?:\/\//i.test(uri.trim());
}

export function GroundedSourcesList({
  sources,
  title = 'Google Search Sources',
}: GroundedSourcesListProps) {
  const safeSources = (sources ?? []).filter((s) => s.uri && isSafeHttpUrl(s.uri));
  if (safeSources.length === 0) return null;

  return (
    <div className="rounded-2xl border border-blue-200/80 bg-blue-50/60 p-4 space-y-2.5 no-print">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-blue-800">
        <Globe className="h-3.5 w-3.5 text-blue-600" />
        <span>{title}</span>
      </div>
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {safeSources.map((source) => (
          <li key={source.uri}>
            <a
              href={source.uri}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2 rounded-xl border border-blue-200/70 bg-white/90 px-3 py-2 text-xs font-medium text-slate-800 hover:border-blue-400 hover:text-blue-700 transition-colors"
            >
              <span className="truncate">{source.title || source.uri}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
