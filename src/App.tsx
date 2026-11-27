import { useState } from 'react';
import { FeatureToggleBar, type FeatureFlags } from './components/FeatureToggleBar';
import { MicroGridHub } from './components/MicroGridHub';

export default function App() {
  const [features, setFeatures] = useState<FeatureFlags>({
    cursorGlow: true,
    hoverLabels: true,
    tactileSound: true,
    ambientPulse: true,
    quickSearch: true,
  });

  const handleToggle = (key: keyof FeatureFlags) => {
    setFeatures((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSetAll = (enabled: boolean) => {
    setFeatures({
      cursorGlow: enabled,
      hoverLabels: enabled,
      tactileSound: enabled,
      ambientPulse: enabled,
      quickSearch: enabled,
    });
  };

  return (
    <div className="min-h-screen bg-[#050506] text-neutral-100">
      <MicroGridHub features={features} />
      <FeatureToggleBar
        features={features}
        onToggle={handleToggle}
        onSetAll={handleSetAll}
      />
    </div>
  );
}
