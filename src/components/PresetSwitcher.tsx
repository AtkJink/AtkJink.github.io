import { PRESETS, type PresetConfig, type PresetId } from '../data/gridPresets';

interface PresetSwitcherProps {
  activeId: PresetId;
  onSelect: (id: PresetId) => void;
  activePreset: PresetConfig;
}

export function PresetSwitcher({ activeId, onSelect, activePreset }: PresetSwitcherProps) {
  return (
    <div className="fixed bottom-4 inset-x-0 z-40 px-4 flex flex-col items-center gap-2 pointer-events-none">
      <div className="pointer-events-auto px-3 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/10 text-[11px] text-neutral-300 font-mono text-center">
        {activePreset.tagline}
      </div>

      <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 p-1.5 rounded-2xl bg-black/80 backdrop-blur-xl border border-white/15 shadow-2xl">
        {PRESETS.map((preset) => {
          const isActive = preset.id === activeId;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelect(preset.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                isActive
                  ? 'bg-white text-black font-semibold shadow-sm'
                  : 'text-neutral-400 hover:text-white hover:bg-white/10'
              }`}
            >
              {preset.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
