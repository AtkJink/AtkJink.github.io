import { ArrowUpRight, Star, X } from 'lucide-react';
import type { HubLink } from '../data/hubData';

interface PinnedSectionProps {
  pinnedLinks: HubLink[];
  onUnpin: (site: HubLink) => void;
  onClearAll: () => void;
}

export function PinnedSection({ pinnedLinks, onUnpin, onClearAll }: PinnedSectionProps) {
  if (pinnedLinks.length === 0) return null;

  return (
    <section aria-labelledby="pinned-heading">
      <div className="bg-white/80 dark:bg-slate-900/75 backdrop-blur-md border border-amber-500/25 rounded-2xl p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-amber-500/15 text-amber-500 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Star className="w-4 h-4 fill-current" />
            </span>
            <div>
              <h3 id="pinned-heading" className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                Quick Launch Favorites
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Pinned locally in your browser for instant access
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-medium text-slate-500 hover:text-rose-500 dark:text-slate-400 dark:hover:text-rose-400 px-2.5 py-1 rounded-lg hover:bg-rose-500/10 transition-colors"
          >
            Clear all
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-2.5">
          {pinnedLinks.map((site) => (
            <div
              key={site.id}
              className="group flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 hover:border-amber-400/50 transition-colors"
            >
              <a
                href={site.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 min-w-0 flex-1"
              >
                <span
                  className={`w-6 h-6 rounded-md flex items-center justify-center font-mono text-[10px] font-bold shrink-0 ${site.badgeColors}`}
                >
                  {site.symbol}
                </span>
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate group-hover:text-amber-500 dark:group-hover:text-amber-300 transition-colors">
                  {site.name}
                </span>
                <ArrowUpRight className="w-3 h-3 text-slate-400 shrink-0" />
              </a>

              <button
                type="button"
                onClick={() => onUnpin(site)}
                aria-label={`Unpin ${site.name}`}
                className="p-1 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
