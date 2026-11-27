import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderTree, Sparkles, Clock } from 'lucide-react';
import { PROFILE } from '../data/hubData';

function getGreeting(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function ProfileHero({ totalLinks }: { totalLinks: number }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const timeStr = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const dateStr = now.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const greeting = getGreeting(now.getHours());

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Identity Card */}
      <div className="lg:col-span-8 relative overflow-hidden rounded-2xl bg-white/80 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full bg-gradient-to-br from-indigo-500/20 via-cyan-500/15 to-transparent blur-2xl animate-pulse-glow"
        />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-500 p-[2px] shadow-md shadow-indigo-500/20 shrink-0">
              <div className="w-full h-full rounded-[14px] bg-slate-950 flex items-center justify-center font-display font-bold text-lg text-white tracking-tight">
                AJ
              </div>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {PROFILE.name}
                </h2>
                <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border border-cyan-500/20">
                  {PROFILE.handle}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  {PROFILE.status}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 font-medium">
                {PROFILE.tagline}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {PROFILE.bio}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/directory"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-cyan-500/15 dark:hover:bg-cyan-500/25 text-white dark:text-cyan-300 border border-transparent dark:border-cyan-500/30 transition-all"
            >
              <FolderTree className="w-3.5 h-3.5" />
              <span>Site Directory</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Live Clock & Hub Telemetry Card */}
      <div className="lg:col-span-4 rounded-2xl bg-white/80 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5 font-medium text-indigo-600 dark:text-cyan-400">
            <Sparkles className="w-3.5 h-3.5" />
            {greeting}
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-[11px]">
            <Clock className="w-3 h-3" />
            {dateStr}
          </span>
        </div>

        <div className="font-mono text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          {timeStr}
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/70 dark:border-slate-800/70">
          <span>{totalLinks} destinations indexed</span>
          <span className="font-mono text-slate-400 dark:text-slate-500">v2.0 • hub</span>
        </div>
      </div>
    </section>
  );
}
