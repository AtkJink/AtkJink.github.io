import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Droplets,
  Flame,
  Palette,
  Radio,
  Sparkles,
  SunMedium,
  Waves,
} from 'lucide-react';

export interface VisualEffects {
  lavaLamp: boolean;
  cubeGradients: boolean;
  auroraSweep: boolean;
  cursorGlow: boolean;
  emberVignette: boolean;
  clickRipple: boolean;
  borderShimmer: boolean;
}

interface VisualLabBarProps {
  effects: VisualEffects;
  onToggle: (key: keyof VisualEffects) => void;
  onSetAll: (enabled: boolean) => void;
}

const OPTIONS: { key: keyof VisualEffects; label: string; icon: typeof Flame }[] = [
  { key: 'lavaLamp', label: 'Lava Lamp', icon: Droplets },
  { key: 'cubeGradients', label: 'Red Gradients', icon: Palette },
  { key: 'auroraSweep', label: 'Aurora Sweep', icon: Waves },
  { key: 'cursorGlow', label: 'Cursor Glow', icon: SunMedium },
  { key: 'emberVignette', label: 'Ember Vignette', icon: Flame },
  { key: 'clickRipple', label: 'Click Ripple', icon: Radio },
  { key: 'borderShimmer', label: 'Border Shimmer', icon: Sparkles },
];

export function VisualLabBar({ effects, onToggle, onSetAll }: VisualLabBarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const activeCount = Object.values(effects).filter(Boolean).length;
  const allOn = activeCount === OPTIONS.length;

  if (collapsed) {
    return (
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-50">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0b0b0d]/90 backdrop-blur-xl border border-neutral-800 hover:border-[#ff4d4d]/60 text-xs font-mono text-neutral-200 shadow-2xl transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#ff4d4d]" />
          <span>Visual Lab ({activeCount}/{OPTIONS.length})</span>
          <ChevronUp className="w-3.5 h-3.5 text-neutral-400" />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-3 inset-x-0 z-50 px-3 flex justify-center pointer-events-none">
      <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 p-1.5 rounded-2xl bg-[#0a090b]/90 backdrop-blur-xl border border-neutral-800/90 shadow-2xl">
        <button
          type="button"
          onClick={() => onSetAll(!allOn)}
          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-mono font-semibold transition-colors ${
            activeCount === 0
              ? 'bg-neutral-800 text-neutral-300'
              : 'bg-[#ff4d4d]/15 text-[#ff4d4d] border border-[#ff4d4d]/30'
          }`}
        >
          {allOn ? 'All Off' : 'All On'}
        </button>

        <div className="w-px h-4 bg-neutral-800 mx-0.5 hidden sm:block" />

        {OPTIONS.map(({ key, label, icon: Icon }) => {
          const active = effects[key];
          return (
            <button
              key={key}
              type="button"
              onClick={() => onToggle(key)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-medium transition-all ${
                active
                  ? 'bg-gradient-to-r from-[#ff4d4d]/20 to-[#991b1b]/20 text-white border border-[#ff4d4d]/45 shadow-[0_0_12px_rgba(255,77,77,0.15)]'
                  : 'text-neutral-500 hover:text-neutral-200 hover:bg-neutral-900 border border-transparent'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#ff4d4d]' : ''}`} />
              <span>{label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setCollapsed(true)}
          className="p-1.5 rounded-xl text-neutral-500 hover:text-white hover:bg-neutral-900 transition-colors"
          aria-label="Minimize visual lab"
          title="Minimize"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
