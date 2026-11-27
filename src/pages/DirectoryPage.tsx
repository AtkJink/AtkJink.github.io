import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  Folder,
  FolderOpen,
  ChevronsDownUp,
  ChevronsUpDown,
} from 'lucide-react';
import { CATEGORIES, HUB_LINKS, type HubLink } from '../data/hubData';

interface DirectoryPageProps {
  searchQuery: string;
  onCopyUrl: (label: string, url: string) => void;
}

export function DirectoryPage({ searchQuery, onCopyUrl }: DirectoryPageProps) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = { 'system-meta': true };
    CATEGORIES.forEach((cat) => {
      initial[cat.id] = true;
    });
    return initial;
  });

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const sections = useMemo(() => {
    return CATEGORIES.map((cat) => {
      const items = HUB_LINKS.filter((link) => {
        if (link.category !== cat.id) return false;
        if (!normalizedQuery) return true;
        return (
          link.name.toLowerCase().includes(normalizedQuery) ||
          link.domain.toLowerCase().includes(normalizedQuery) ||
          link.tag.toLowerCase().includes(normalizedQuery) ||
          link.description.toLowerCase().includes(normalizedQuery)
        );
      });
      return { category: cat, items };
    }).filter((section) => section.items.length > 0);
  }, [normalizedQuery]);

  const toggleSection = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const setAllExpanded = (value: boolean) => {
    const next: Record<string, boolean> = { 'system-meta': value };
    CATEGORIES.forEach((cat) => {
      next[cat.id] = value;
    });
    setExpanded(next);
  };

  const totalVisibleNodes = sections.reduce((sum, s) => sum + s.items.length, 0) + 2;

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Terminal Breadcrumb & Controls */}
      <div className="rounded-2xl bg-white/80 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-mono text-xs text-slate-500 dark:text-slate-400">
              <span className="text-cyan-600 dark:text-cyan-400 font-semibold">atkjink.github.io</span>
              <span>/</span>
              <span className="text-slate-900 dark:text-white font-semibold">directory</span>
            </div>
            <h2 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
              Site Directory Tree
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Collapsible index of {totalVisibleNodes} nodes across {sections.length + 1} sections
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAllExpanded(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
            >
              <ChevronsUpDown className="w-3.5 h-3.5" />
              Expand All
            </button>
            <button
              type="button"
              onClick={() => setAllExpanded(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
            >
              <ChevronsDownUp className="w-3.5 h-3.5" />
              Collapse All
            </button>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-cyan-500/15 text-white dark:text-cyan-300 border border-transparent dark:border-cyan-500/30 hover:opacity-90 transition-opacity"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              /home
            </Link>
          </div>
        </div>
      </div>

      {/* Tree Sections */}
      <div className="space-y-3" role="tree" aria-label="Site directory">
        {sections.map(({ category, items }) => {
          const isOpen = expanded[category.id] ?? true;
          return (
            <div
              key={category.id}
              role="treeitem"
              aria-expanded={isOpen}
              className="rounded-2xl bg-white/80 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 overflow-hidden shadow-sm"
            >
              <button
                type="button"
                onClick={() => toggleSection(category.id)}
                className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-slate-100/70 dark:hover:bg-slate-800/50 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  {isOpen ? (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  )}
                  {isOpen ? (
                    <FolderOpen className={`w-4 h-4 ${category.accentText}`} />
                  ) : (
                    <Folder className={`w-4 h-4 ${category.accentText}`} />
                  )}
                  <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
                    {category.id}/
                  </span>
                  <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400">
                    — {category.name}
                  </span>
                </div>
                <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                  {items.length}
                </span>
              </button>

              {isOpen && (
                <div className="border-t border-slate-200/70 dark:border-slate-800/70 divide-y divide-slate-200/50 dark:divide-slate-800/50">
                  {items.map((item: HubLink) => (
                    <div
                      key={item.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5 pl-10 hover:bg-slate-50 dark:hover:bg-slate-950/50 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {item.name}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${category.badgeClass}`}>
                            {item.tag}
                          </span>
                          {item.isPlaceholder && (
                            <span className="font-mono text-[10px] text-slate-400">placeholder</span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {item.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onCopyUrl(item.name, item.url)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
                          title={`Copy ${item.url}`}
                        >
                          <Copy className="w-3 h-3" />
                          Copy
                        </button>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/20 transition-colors"
                        >
                          <span>Open</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {/* System & Meta section */}
        <div
          role="treeitem"
          aria-expanded={expanded['system-meta'] ?? true}
          className="rounded-2xl bg-white/80 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 overflow-hidden shadow-sm"
        >
          <button
            type="button"
            onClick={() => toggleSection('system-meta')}
            className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-slate-100/70 dark:hover:bg-slate-800/50 transition-colors"
          >
            <div className="flex items-center gap-2.5">
              {expanded['system-meta'] ? (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronRight className="w-4 h-4 text-slate-400" />
              )}
              {expanded['system-meta'] ? (
                <FolderOpen className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              ) : (
                <Folder className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              )}
              <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
                system &amp; routes/
              </span>
            </div>
            <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
              2
            </span>
          </button>

          {expanded['system-meta'] && (
            <div className="border-t border-slate-200/70 dark:border-slate-800/70 divide-y divide-slate-200/50 dark:divide-slate-800/50">
              <div className="flex items-center justify-between px-4 py-2.5 pl-10">
                <div>
                  <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                    / (Bento Hub)
                  </span>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Main interactive Bento launchpad with search and pinning
                  </p>
                </div>
                <Link
                  to="/"
                  className="px-2.5 py-1 rounded-lg text-[11px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  Visit
                </Link>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5 pl-10">
                <div>
                  <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                    /directory
                  </span>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Accessible tree-view index of all hub nodes
                  </p>
                </div>
                <span className="font-mono text-[11px] text-cyan-600 dark:text-cyan-400">
                  current
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
