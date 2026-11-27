import { useState } from 'react';
import { PRESETS, type PresetId } from './data/gridPresets';
import { GridPlayground } from './components/GridPlayground';
import { PresetSwitcher } from './components/PresetSwitcher';

export default function App() {
  const [activeId, setActiveId] = useState<PresetId>('mosaic');
  const activePreset = PRESETS.find((p) => p.id === activeId) ?? PRESETS[0];

  return (
    <div className={`min-h-screen flex flex-col justify-center pb-24 transition-colors duration-300 ${activePreset.bgClass}`}>
      <GridPlayground preset={activePreset} />
      <PresetSwitcher
        activeId={activeId}
        onSelect={setActiveId}
        activePreset={activePreset}
      />
    </div>
  );
}
