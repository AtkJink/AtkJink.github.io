import { Eye, EyeOff, Layers, Search, Sparkles, Volume2, VolumeX, Radio } from 'lucide-react';

export interface FeatureFlags {
  cursorGlow: boolean;
  hoverLabels: boolean;
  tactileSound: boolean;
  ambientPulse: boolean;
  quickSearch: boolean;
}

interface FeatureToggleBarProps {
  features: FeatureFlags;
  onToggle: (key: keyof FeatureFlags) => void;
  onSetAll: (enabled: boolean) => void;
}

const ITEMS: { key: keyof FeatureFlags; label: string; icon: typeof Sparkles }[] = [
  { key: 'cursorGlow', label: 'Glow', icon: Sparkles },
  { key: 'hoverLabels', label: 'Labels', icon: Eye },
  { key: 'tactileSound', label: 'Sound', icon: Volume2 },
  { key: 'ambientPulse', label: 'Pulse', icon: Radio },
  { key: 'quickSearch', label: 'Search', icon: Search },
];

export function FeatureToggleBar({ features, onToggle, onSetAll }: FeatureToggleBarProps) {
  const allOn = Object.values(features).every(Boolean);
  const allOff = Object.values(features).every((v) => !v);

  return (
    <div className="fixed bottom-3 inset-x-0 z-40 px-3 flex justify-center pointer-events-none">
      <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 p-1.5 rounded-2xl bg-[#0b0b0d]/90 backdrop-blur-xl border border-neutral-800/90 shadow-2xl">
        <button
          type="button"
          onClick={() => onSetAll(!allOn)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-mono font-semibold transition-colors ${
            allOff
              ? 'bg-neutral-800 text-neutral-200'
              : 'bg-[#ff4d4d]/15 text-[#ff4d4d] border border-[#ff4d4d]/30'
          }`}
          title={allOn ? 'Turn all extra features off (Pure Grid)' : 'Enable all extra features'}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>{allOff ? 'Pure Grid' : 'Features On'}</span>
        </button>

        <div className="w-px h-4 bg-neutral-800 mx-0.5 hidden sm:block" />

        {ITEMS.map(({ key, label, icon: Icon }) => {
          const active = features[key];
          const OffIcon = key === 'hoverLabels' ? EyeOff : key === 'tactileSound' ? VolumeX : Icon;
          const RenderIcon = active ? Icon : OffIcon;

          return (
            <button
              key={key}
              type="button"
              onClick={() => onToggle(key)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-medium transition-all ${
                active
                  ? 'bg-neutral-800 text-white border border-neutral-700'
                  : 'text-neutral-500 hover:text-neutral-300 hover:bg-neutral-900 border border-transparent'
              }`}
            >
              <RenderIcon className={`w-3.5 h-3.5 ${active ? 'text-[#ff4d4d]' : ''}`} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
