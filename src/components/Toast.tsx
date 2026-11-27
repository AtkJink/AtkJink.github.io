export interface ToastState {
  visible: boolean;
  message: string;
  tone?: 'cyan' | 'amber' | 'emerald' | 'rose';
}

const TONE_DOT: Record<NonNullable<ToastState['tone']>, string> = {
  cyan: 'bg-cyan-400',
  amber: 'bg-amber-400',
  emerald: 'bg-emerald-400',
  rose: 'bg-rose-400',
};

export function Toast({ toast }: { toast: ToastState }) {
  const dotClass = TONE_DOT[toast.tone ?? 'cyan'];

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-50 pointer-events-none transition-all duration-300 ${
        toast.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
      }`}
    >
      <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium shadow-xl border border-slate-800 dark:border-slate-200">
        <span className={`w-2 h-2 rounded-full shrink-0 ${dotClass}`} />
        <span>{toast.message}</span>
      </div>
    </div>
  );
}
