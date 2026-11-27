import { useState } from 'react';
import { MicroGridHub } from './components/MicroGridHub';
import { VisualLabBar, type VisualEffects } from './components/VisualLabBar';

export default function App() {
  const [effects, setEffects] = useState<VisualEffects>({
    lavaLamp: true,
    cubeGradients: true,
    auroraSweep: true,
    cursorGlow: true,
    emberVignette: true,
    clickRipple: true,
    borderShimmer: true,
  });

  const handleToggle = (key: keyof VisualEffects) => {
    setEffects((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSetAll = (enabled: boolean) => {
    setEffects({
      lavaLamp: enabled,
      cubeGradients: enabled,
      auroraSweep: enabled,
      cursorGlow: enabled,
      emberVignette: enabled,
      clickRipple: enabled,
      borderShimmer: enabled,
    });
  };

  return (
    <div className="min-h-screen bg-[#050506] text-neutral-100">
      <MicroGridHub effects={effects} />
      <VisualLabBar
        effects={effects}
        onToggle={handleToggle}
        onSetAll={handleSetAll}
      />
    </div>
  );
}
