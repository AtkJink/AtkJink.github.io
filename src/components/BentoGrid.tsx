import { Search } from 'lucide-react';
import { CATEGORIES, type CategoryId, type HubLink } from '../data/hubData';
import { LinkCard } from './LinkCard';

interface BentoGridProps {
  links: HubLink[];
  activeCategory: 'all' | CategoryId;
  searchQuery: string;
  pinnedIds: string[];
  onTogglePin: (site: HubLink) => void;
  onResetFilters: () => void;
  onShowAllTabs: () => void;
}

export function BentoGrid({
  links,
  activeCategory,
  searchQuery,
  pinnedIds,
  onTogglePin,
  onResetFilters,
  onShowAllTabs,
}: BentoGridProps) {
  const visibleCategories =
    activeCategory === 'all'
      ? CATEGORIES
      : CATEGORIES.filter((cat) => cat.id === activeCategory);

  const grouped = visibleCategories
    .map((cat) => ({
      category: cat,
      items: links.filter((link) => link.category === cat.id),
    }))
    .filter((group) => group.items.length > 0);

  if (grouped.length === 0) {
    return (
      <div className="py-16 px-6 text-center bg-white/80 dark:bg-slate-900/60 backdrop-blur-md border border-dashed border-slate-300 dark:border-slate-800 rounded-2xl">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center mb-4">
          <Search className="w-5 h-5" />
        </div>
        <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-1">
          No matching destinations found
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-5">
          {searchQuery
            ? `No results for "${searchQuery}" in this view.`
            : 'Try selecting another category or clearing your filters.'}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {activeCategory !== 'all' && (
            <button
              type="button"
              onClick={onShowAllTabs}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 transition-opacity"
            >
              Search Across All Categories
            </button>
          )}
          <button
            type="button"
            onClick={onResetFilters}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
          >
            Reset Search &amp; Filters
          </button>
        </div>
      </div>
    );
  }

  // Focused single-category view
  if (activeCategory !== 'all') {
    const { category, items } = grouped[0];
    return (
      <section className="rounded-2xl bg-white/80 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-200/70 dark:border-slate-800/70">
          <div className="flex items-center gap-2.5">
            <span className={`w-2.5 h-2.5 rounded-full ${category.accentDot}`} />
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {category.name}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{category.description}</p>
            </div>
          </div>
          <span className={`self-start sm:self-auto px-2.5 py-1 rounded-full text-xs font-mono font-semibold border ${category.badgeClass}`}>
            {items.length} {items.length === 1 ? 'link' : 'links'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {items.map((site) => (
            <LinkCard
              key={site.id}
              site={site}
              category={category}
              isPinned={pinnedIds.includes(site.id)}
              onTogglePin={onTogglePin}
            />
          ))}
        </div>
      </section>
    );
  }

  // All Bento Overview (12-column asymmetrical grid)
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {grouped.map(({ category, items }) => (
        <section
          key={category.id}
          className={`${category.bentoSpan} relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-sm`}
        >
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${category.glowGradient}`}
          />

          <div className="relative">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${category.accentDot}`} />
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    {category.name}
                  </h3>
                </div>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {category.description}
                </p>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold border shrink-0 ${category.badgeClass}`}>
                {items.length}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {items.map((site) => (
                <LinkCard
                  key={site.id}
                  site={site}
                  category={category}
                  isPinned={pinnedIds.includes(site.id)}
                  onTogglePin={onTogglePin}
                  compact
                />
              ))}
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}
