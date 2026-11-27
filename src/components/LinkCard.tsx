import { ArrowUpRight, Star } from 'lucide-react';
import type { CategoryConfig, HubLink } from '../data/hubData';

interface LinkCardProps {
  site: HubLink;
  category: CategoryConfig;
  isPinned: boolean;
  onTogglePin: (site: HubLink) => void;
  compact?: boolean;
}

export function LinkCard({ site, category, isPinned, onTogglePin, compact = false }: LinkCardProps) {
  return (
    <div
      className={`group relative rounded-xl bg-slate-50/80 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800/80 ${category.hoverBorder} transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:hover:shadow-cyan-500/5 ${
        compact ? 'p-3' : 'p-4'
      }`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <a
          href={site.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-start gap-3 min-w-0 flex-1 focus:outline-none"
        >
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center font-mono text-xs font-bold shrink-0 shadow-xs ${site.badgeColors}`}
          >
            {site.symbol}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white truncate group-hover:text-indigo-600 dark:group-hover:text-cyan-300 transition-colors">
                {site.name}
              </h4>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all shrink-0" />
            </div>
            <p className="font-mono text-[11px] text-slate-400 dark:text-slate-500 truncate">
              {site.domain}
            </p>
          </div>
        </a>

        <button
          type="button"
          onClick={() => onTogglePin(site)}
          aria-label={isPinned ? `Unpin ${site.name}` : `Pin ${site.name}`}
          title={isPinned ? 'Remove from Quick Launch' : 'Pin to Quick Launch'}
          className={`p-1.5 rounded-lg transition-colors shrink-0 ${
            isPinned
              ? 'text-amber-400 bg-amber-500/10 hover:bg-amber-500/20'
              : 'text-slate-400 hover:text-amber-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
          }`}
        >
          <Star className={`w-3.5 h-3.5 ${isPinned ? 'fill-current' : ''}`} />
        </button>
      </div>

      <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2">
        {site.description}
      </p>

      <div className="mt-3 flex items-center justify-between gap-2">
        <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold border ${category.badgeClass}`}>
          {site.tag}
        </span>
        {site.isPlaceholder && (
          <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500">
            placeholder
          </span>
        )}
      </div>
    </div>
  );
}
