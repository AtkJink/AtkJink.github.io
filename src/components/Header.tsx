import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FolderTree, LayoutGrid, Moon, Search, Sun, X } from 'lucide-react';
import { CATEGORIES, type CategoryId, HUB_LINKS, PROFILE } from '../data/hubData';
import type { ThemeMode } from '../hooks/useTheme';

interface HeaderProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeCategory: 'all' | CategoryId;
  onSelectCategory: (cat: 'all' | CategoryId) => void;
}

export function Header({
  theme,
  onToggleTheme,
  searchQuery,
  onSearchChange,
  activeCategory,
  onSelectCategory,
}: HeaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const location = useLocation();
  const isDirectory = location.pathname === '/directory';

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === 'Escape' && document.activeElement === inputRef.current) {
        if (searchQuery) {
          onSearchChange('');
        } else {
          inputRef.current?.blur();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [searchQuery, onSearchChange]);

  return (
    <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-950/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          {/* Brand & Route Switcher */}
          <div className="flex items-center justify-between gap-3">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-500 flex items-center justify-center shadow-sm shadow-indigo-500/20 text-white shrink-0 group-hover:scale-105 transition-transform">
                <LayoutGrid className="w-4 h-4" />
              </div>
              <div>
                <h1 className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                  {PROFILE.name}
                </h1>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  {HUB_LINKS.length} curated nodes &bull; Web Hub
                </p>
              </div>
            </Link>

            {/* Mobile right controls */}
            <div className="flex md:hidden items-center gap-1.5">
              <Link
                to={isDirectory ? '/' : '/directory'}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                aria-label={isDirectory ? 'Back to Hub' : 'Open Directory'}
              >
                {isDirectory ? <LayoutGrid className="w-4 h-4" /> : <FolderTree className="w-4 h-4" />}
              </Link>
              <button
                type="button"
                onClick={onToggleTheme}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                aria-label="Toggle color theme"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Search + Desktop Actions */}
          <div className="flex items-center gap-2.5 w-full md:w-auto">
            <div className="relative flex-1 md:w-80 lg:w-96">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Search className="w-4 h-4" />
              </span>
              <input
                ref={inputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={isDirectory ? 'Filter directory tree...' : 'Search links, tags, or categories...'}
                autoComplete="off"
                className="w-full pl-10 pr-14 py-2 text-sm rounded-xl bg-slate-100/90 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all"
              />
              <div className="absolute inset-y-0 right-0 pr-2.5 flex items-center gap-1">
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 text-[11px] font-mono font-semibold text-slate-500 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md">
                    /
                  </kbd>
                )}
              </div>
            </div>

            <div className="hidden md:flex items-center gap-2">
              <Link
                to={isDirectory ? '/' : '/directory'}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  isDirectory
                    ? 'bg-indigo-500/15 text-indigo-600 dark:text-cyan-300 border-indigo-500/30 dark:border-cyan-500/30'
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {isDirectory ? (
                  <>
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>Bento Hub</span>
                  </>
                ) : (
                  <>
                    <FolderTree className="w-3.5 h-3.5" />
                    <span>/directory</span>
                  </>
                )}
              </Link>

              <button
                type="button"
                onClick={onToggleTheme}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                aria-label="Toggle color theme"
                title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
              </button>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs (Shown on Main Hub) */}
        {!isDirectory && (
          <nav aria-label="Hub category tabs" className="mt-3 pt-2.5 border-t border-slate-200/70 dark:border-slate-800/70">
            <div role="tablist" className="flex items-center gap-1.5 overflow-x-auto pb-1 -mb-1 sm:flex-wrap sm:overflow-visible">
              <button
                type="button"
                role="tab"
                aria-selected={activeCategory === 'all'}
                onClick={() => onSelectCategory('all')}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  activeCategory === 'all'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900'
                }`}
              >
                <span>All Bento</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono ${
                    activeCategory === 'all'
                      ? 'bg-white/20 dark:bg-slate-900/15'
                      : 'bg-slate-200/70 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {HUB_LINKS.length}
                </span>
              </button>

              {CATEGORIES.map((cat) => {
                const count = HUB_LINKS.filter((l) => l.category === cat.id).length;
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onSelectCategory(cat.id)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                      isActive
                        ? 'bg-slate-900 text-white dark:bg-slate-800 dark:text-white border border-slate-700 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 border border-transparent'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${cat.accentDot}`} />
                    <span>{cat.shortName}</span>
                    <span className="text-[10px] font-mono opacity-70">{count}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
