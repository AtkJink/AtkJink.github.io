import { useMemo } from 'react';
import { CATEGORIES, type CategoryId, HUB_LINKS, type HubLink } from '../data/hubData';
import { BentoGrid } from '../components/BentoGrid';
import { PinnedSection } from '../components/PinnedSection';
import { ProfileHero } from '../components/ProfileHero';

interface HubPageProps {
  searchQuery: string;
  activeCategory: 'all' | CategoryId;
  pinnedIds: string[];
  onTogglePin: (site: HubLink) => void;
  onClearPins: () => void;
  onResetFilters: () => void;
  onShowAllTabs: () => void;
}

export function HubPage({
  searchQuery,
  activeCategory,
  pinnedIds,
  onTogglePin,
  onClearPins,
  onResetFilters,
  onShowAllTabs,
}: HubPageProps) {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredLinks = useMemo(() => {
    return HUB_LINKS.filter((site) => {
      if (activeCategory !== 'all' && site.category !== activeCategory) {
        return false;
      }
      if (!normalizedQuery) return true;
      const catName = CATEGORIES.find((c) => c.id === site.category)?.name.toLowerCase() ?? '';
      return (
        site.name.toLowerCase().includes(normalizedQuery) ||
        site.domain.toLowerCase().includes(normalizedQuery) ||
        site.tag.toLowerCase().includes(normalizedQuery) ||
        site.description.toLowerCase().includes(normalizedQuery) ||
        catName.includes(normalizedQuery)
      );
    });
  }, [activeCategory, normalizedQuery]);

  const pinnedLinks = useMemo(() => {
    return pinnedIds
      .map((id) => HUB_LINKS.find((site) => site.id === id))
      .filter((site): site is HubLink => Boolean(site));
  }, [pinnedIds]);

  return (
    <div className="space-y-6">
      <ProfileHero totalLinks={HUB_LINKS.length} />

      <PinnedSection
        pinnedLinks={pinnedLinks}
        onUnpin={onTogglePin}
        onClearAll={onClearPins}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-2.5">
          <p className="font-medium">
            Showing <span className="font-semibold text-slate-900 dark:text-white">{filteredLinks.length}</span>{' '}
            {filteredLinks.length === 1 ? 'destination' : 'destinations'}
            {activeCategory === 'all' ? ` across ${CATEGORIES.length} categories` : ''}
          </p>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-500/10 text-indigo-600 dark:text-cyan-300 border border-indigo-500/20 dark:border-cyan-500/20">
            {activeCategory === 'all' ? 'Bento Overview' : 'Focused View'}
          </span>
        </div>

        <span className="hidden sm:inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          External links open in a new tab
        </span>
      </div>

      <BentoGrid
        links={filteredLinks}
        activeCategory={activeCategory}
        searchQuery={searchQuery}
        pinnedIds={pinnedIds}
        onTogglePin={onTogglePin}
        onResetFilters={onResetFilters}
        onShowAllTabs={onShowAllTabs}
      />
    </div>
  );
}
