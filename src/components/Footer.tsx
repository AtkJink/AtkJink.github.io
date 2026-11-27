import { Link } from 'react-router-dom';
import { PROFILE } from '../data/hubData';

export function Footer() {
  return (
    <footer className="relative z-10 mt-auto border-t border-slate-200/80 dark:border-slate-800/80 bg-white/60 dark:bg-slate-950/70 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2">
          <span className="font-display font-semibold text-slate-800 dark:text-slate-200">
            {PROFILE.name}
          </span>
          <span>&bull;</span>
          <span>Hub v2.0</span>
          <span>&bull;</span>
          <Link
            to="/directory"
            className="font-mono text-indigo-600 dark:text-cyan-400 hover:underline"
          >
            /directory
          </Link>
        </div>

        <p className="text-center sm:text-right">
          Press{' '}
          <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-300">
            /
          </kbd>{' '}
          to search &bull; Click{' '}
          <span className="text-amber-500">★</span> on any card to pin
        </p>
      </div>
    </footer>
  );
}
