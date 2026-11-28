import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Eraser,
  Grid,
  MousePointerClick,
  Repeat,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
} from 'lucide-react';
import { LavaBackground } from './LavaBackground';
import {
  DEFAULT_WIPE_SETTINGS,
  RippleTransitionOverlay,
  type RippleTransitionState,
  type WipeFlipAxis,
  type WipeSettings,
} from './RippleTransitionOverlay';

const GAP = 5;

interface WipeLabViewProps {
  wipeSettings: WipeSettings;
  onUpdateWipeSettings: (next: WipeSettings) => void;
  onNavigate: (route: string, origin?: { x: number; y: number }) => void;
}

type LabWindowId = 'A' | 'B';
type ClickMode = 'place' | 'wipe';

function createStarterPattern(kind: LabWindowId, cols: number, rows: number): Set<string> {
  const next = new Set<string>();
  const cx = Math.floor(cols / 2);
  const cy = Math.floor(rows / 2);
  if (kind === 'A') {
    for (let dc = -2; dc <= 2; dc++) {
      for (let dr = -2; dr <= 2; dr++) {
        if (Math.abs(dc) === 2 || Math.abs(dr) === 2) {
          next.add(`${cx + dc}-${cy + dr}`);
        }
      }
    }
  } else {
    for (let dc = -3; dc <= 3; dc++) {
      next.add(`${cx + dc}-${cy}`);
    }
    for (let dr = -2; dr <= 2; dr++) {
      next.add(`${cx}-${cy + dr}`);
    }
  }
  return next;
}

function LabGridLayer({
  cells,
  cellW,
  cellH,
  placedSet,
  windowId,
  interactive,
  onCellClick,
}: {
  cells: { key: string; left: number; top: number }[];
  cellW: number;
  cellH: number;
  placedSet: Set<string>;
  windowId: LabWindowId;
  interactive: boolean;
  onCellClick?: (key: string, e: React.MouseEvent<HTMLButtonElement>) => void;
}) {
  const isWindowA = windowId === 'A';
  return (
    <div className="relative w-full h-full">
      {cells.map((cell) => {
        const isPlaced = placedSet.has(cell.key);
        return (
          <button
            key={cell.key}
            type="button"
            disabled={!interactive}
            onClick={(e) => onCellClick?.(cell.key, e)}
            style={{
              left: cell.left,
              top: cell.top,
              width: cellW,
              height: cellH,
            }}
            className={`absolute rounded-[4px] border transition-colors duration-150 ${
              isPlaced
                ? isWindowA
                  ? 'bg-gradient-to-br from-[#3a1217] via-[#200c10] to-[#11090b] border-[#ff4d4d] shadow-[0_0_16px_rgba(255,77,77,0.28)]'
                  : 'bg-gradient-to-br from-[#e5e5e5] via-[#a3a3a3] to-[#525252] border-white shadow-[0_0_16px_rgba(255,255,255,0.22)]'
                : 'bg-[#0d090b]/85 border-[#261418]/80 hover:border-[#ff4d4d]/45'
            }`}
            aria-label={`Grid cell ${cell.key}`}
          />
        );
      })}
    </div>
  );
}

export function WipeLabView({
  wipeSettings,
  onUpdateWipeSettings,
  onNavigate,
}: WipeLabViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const revealRef = useRef<HTMLDivElement | null>(null);

  const [boxSize, setBoxSize] = useState({ width: 1200, height: 720 });
  const [activeWindow, setActiveWindow] = useState<LabWindowId>('A');
  const [prevWindow, setPrevWindow] = useState<LabWindowId | null>(null);
  const [labTransition, setLabTransition] = useState<RippleTransitionState | null>(null);

  const [clickMode, setClickMode] = useState<ClickMode>('place');
  const [panelCollapsed, setPanelCollapsed] = useState(false);

  const [cubesA, setCubesA] = useState<Set<string>>(() => createStarterPattern('A', 20, 12));
  const [cubesB, setCubesB] = useState<Set<string>>(() => createStarterPattern('B', 20, 12));

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setBoxSize({ width: el.clientWidth, height: el.clientHeight });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const gridMetrics = useMemo(() => {
    const target = boxSize.width < 640 ? 54 : 62;
    const cols = Math.max(6, Math.floor((boxSize.width + GAP) / (target + GAP)));
    const rows = Math.max(8, Math.floor((boxSize.height + GAP) / (target + GAP)));
    const cellW = (boxSize.width - GAP * (cols - 1)) / cols;
    const cellH = (boxSize.height - GAP * (rows - 1)) / rows;
    return { cols, rows, cellW, cellH };
  }, [boxSize]);

  const activeCubes = activeWindow === 'A' ? cubesA : cubesB;
  const setActiveCubes = activeWindow === 'A' ? setCubesA : setCubesB;

  const swapWindows = (origin: { x: number; y: number }) => {
    if (labTransition) return;
    setPrevWindow(activeWindow);
    setActiveWindow((prev) => (prev === 'A' ? 'B' : 'A'));
    setLabTransition({ id: Date.now(), originX: origin.x, originY: origin.y });
  };

  const toggleCell = (key: string) => {
    setActiveCubes((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const applyPreset = (preset: 'checker' | 'random' | 'clear') => {
    const { cols, rows } = gridMetrics;
    const next = new Set<string>();
    if (preset === 'checker') {
      for (let r = 1; r < rows - 1; r++) {
        for (let c = 1; c < cols - 1; c++) {
          if ((c + r) % 2 === 0) next.add(`${c}-${r}`);
        }
      }
    } else if (preset === 'random') {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (Math.random() < 0.24) next.add(`${c}-${r}`);
        }
      }
    }
    setActiveCubes(next);
  };

  const cells = useMemo(() => {
    const list: { key: string; left: number; top: number }[] = [];
    const { cols, rows, cellW, cellH } = gridMetrics;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        list.push({
          key: `${c}-${r}`,
          left: c * (cellW + GAP),
          top: r * (cellH + GAP),
        });
      }
    }
    return list;
  }, [gridMetrics]);

  const isWindowA = activeWindow === 'A';

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#050506] text-neutral-100 p-1.5 sm:p-2 select-none">
      <LavaBackground />

      <div ref={containerRef} className="relative w-full h-full">
        {/* Previous window stays underneath outside the wave during transition */}
        {labTransition && prevWindow && (
          <div className="absolute inset-0 z-0 pointer-events-none">
            <LabGridLayer
              cells={cells}
              cellW={gridMetrics.cellW}
              cellH={gridMetrics.cellH}
              placedSet={prevWindow === 'A' ? cubesA : cubesB}
              windowId={prevWindow}
              interactive={false}
            />
          </div>
        )}

        {/* Active window is revealed smoothly behind the traveling wave */}
        <div ref={revealRef} className="absolute inset-0 z-10">
          <LabGridLayer
            cells={cells}
            cellW={gridMetrics.cellW}
            cellH={gridMetrics.cellH}
            placedSet={activeCubes}
            windowId={activeWindow}
            interactive={!labTransition}
            onCellClick={(key, e) => {
              if (clickMode === 'wipe') {
                swapWindows({ x: e.clientX, y: e.clientY });
              } else {
                toggleCell(key);
              }
            }}
          />
        </div>
      </div>

      <RippleTransitionOverlay
        transition={labTransition}
        revealRef={revealRef}
        settings={wipeSettings}
        onComplete={() => {
          setLabTransition(null);
          setPrevWindow(null);
        }}
      />

      {/* Top-left Window Indicator & Back Button */}
      <div className="fixed top-3 left-3 z-40 flex items-center gap-2">
        <button
          type="button"
          onClick={(e) => onNavigate('#/', { x: e.clientX, y: e.clientY })}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0b0a0d]/92 backdrop-blur-md border border-neutral-800 hover:border-[#ff4d4d] font-mono text-xs text-neutral-200 shadow-xl transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#ff4d4d]" />
          <span>Main Hub</span>
        </button>

        <div
          className={`px-3 py-1.5 rounded-full backdrop-blur-md border font-mono text-xs font-semibold shadow-xl ${
            isWindowA
              ? 'bg-[#2a1014]/90 border-[#ff4d4d] text-[#ff4d4d]'
              : 'bg-neutral-900/90 border-white/70 text-white'
          }`}
        >
          Window {activeWindow} · {activeCubes.size} cubes
        </div>

        <button
          type="button"
          onClick={(e) => swapWindows({ x: e.clientX, y: e.clientY })}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#ff4d4d] hover:opacity-90 text-white font-mono text-xs font-semibold shadow-[0_0_20px_rgba(255,77,77,0.35)] transition-opacity"
        >
          <Repeat className="w-3.5 h-3.5" />
          <span>Swap A ↔ B</span>
        </button>
      </div>

      {/* Wipe Lab Controls Panel */}
      <div className="fixed bottom-3 right-3 z-40 w-72 sm:w-80 rounded-2xl bg-[#0b0a0d]/95 backdrop-blur-xl border border-[#ff4d4d]/40 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#ff4d4d]" />
            <span className="font-mono text-xs font-semibold text-white">Screen Wipe Lab</span>
          </div>
          <button
            type="button"
            onClick={() => setPanelCollapsed((v) => !v)}
            className="font-mono text-[10px] text-neutral-400 hover:text-white px-2 py-0.5 rounded bg-white/5"
          >
            {panelCollapsed ? 'Expand' : 'Hide'}
          </button>
        </div>

        {!panelCollapsed && (
          <div className="p-3.5 space-y-3 text-xs">
            {/* Click Mode + Presets */}
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-400">
                Grid Click Mode (Window {activeWindow})
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setClickMode('place')}
                  className={`inline-flex items-center justify-center gap-1 py-1.5 rounded-lg font-mono text-[11px] transition-colors ${
                    clickMode === 'place'
                      ? 'bg-[#ff4d4d] text-white font-semibold'
                      : 'bg-neutral-900 text-neutral-400 hover:text-white'
                  }`}
                >
                  <Grid className="w-3 h-3" />
                  <span>Place Cubes</span>
                </button>
                <button
                  type="button"
                  onClick={() => setClickMode('wipe')}
                  className={`inline-flex items-center justify-center gap-1 py-1.5 rounded-lg font-mono text-[11px] transition-colors ${
                    clickMode === 'wipe'
                      ? 'bg-[#ff4d4d] text-white font-semibold'
                      : 'bg-neutral-900 text-neutral-400 hover:text-white'
                  }`}
                >
                  <MousePointerClick className="w-3 h-3" />
                  <span>Click to Wipe</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1 pt-0.5">
                <button
                  type="button"
                  onClick={() => applyPreset('checker')}
                  className="py-1 rounded-md bg-neutral-900 hover:bg-neutral-800 text-neutral-300 font-mono text-[10px]"
                >
                  Checker
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('random')}
                  className="inline-flex items-center justify-center gap-1 py-1 rounded-md bg-neutral-900 hover:bg-neutral-800 text-neutral-300 font-mono text-[10px]"
                >
                  <Shuffle className="w-2.5 h-2.5" />
                  Random
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('clear')}
                  className="inline-flex items-center justify-center gap-1 py-1 rounded-md bg-neutral-900 hover:bg-neutral-800 text-neutral-300 font-mono text-[10px]"
                >
                  <Eraser className="w-2.5 h-2.5" />
                  Clear
                </button>
              </div>
            </div>

            {/* Flip Axis */}
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-neutral-400 mb-1">
                Flip Style
              </p>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'rotateY', label: 'Flip Y' },
                    { id: 'rotateX', label: 'Flip X' },
                    { id: 'scale', label: 'Scale' },
                  ] as { id: WipeFlipAxis; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onUpdateWipeSettings({ ...wipeSettings, flipAxis: opt.id })
                    }
                    className={`py-1 rounded-lg font-mono text-[10px] transition-colors ${
                      wipeSettings.flipAxis === opt.id
                        ? 'bg-[#ff4d4d] text-white font-semibold'
                        : 'bg-neutral-900 text-neutral-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sliders */}
            <div className="space-y-2 font-mono text-[10px]">
              <label className="block">
                <div className="flex justify-between text-neutral-300 mb-0.5">
                  <span>Wave Duration</span>
                  <span className="text-[#ff4d4d]">{wipeSettings.durationMs}ms</span>
                </div>
                <input
                  type="range"
                  min={250}
                  max={1800}
                  step={20}
                  value={wipeSettings.durationMs}
                  onChange={(e) =>
                    onUpdateWipeSettings({ ...wipeSettings, durationMs: Number(e.target.value) })
                  }
                  className="w-full accent-[#ff4d4d]"
                />
              </label>

              <label className="block">
                <div className="flex justify-between text-neutral-300 mb-0.5">
                  <span>Wave Band Width</span>
                  <span className="text-[#ff4d4d]">{wipeSettings.bandPx}px</span>
                </div>
                <input
                  type="range"
                  min={40}
                  max={260}
                  step={10}
                  value={wipeSettings.bandPx}
                  onChange={(e) =>
                    onUpdateWipeSettings({ ...wipeSettings, bandPx: Number(e.target.value) })
                  }
                  className="w-full accent-[#ff4d4d]"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <div className="flex justify-between text-neutral-300 mb-0.5">
                    <span>Cube Ripple</span>
                    <span className="text-[#ff4d4d]">{wipeSettings.rippleIntensity.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={1.5}
                    step={0.1}
                    value={wipeSettings.rippleIntensity}
                    onChange={(e) =>
                      onUpdateWipeSettings({
                        ...wipeSettings,
                        rippleIntensity: Number(e.target.value),
                      })
                    }
                    className="w-full accent-[#ff4d4d]"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between text-neutral-300 mb-0.5">
                    <span>Flip Opacity</span>
                    <span className="text-[#ff4d4d]">{Math.round(wipeSettings.cubeOpacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.3}
                    max={1}
                    step={0.05}
                    value={wipeSettings.cubeOpacity}
                    onChange={(e) =>
                      onUpdateWipeSettings({ ...wipeSettings, cubeOpacity: Number(e.target.value) })
                    }
                    className="w-full accent-[#ff4d4d]"
                  />
                </label>
              </div>
            </div>

            {/* Reset */}
            <div className="flex justify-end pt-1 border-t border-white/10">
              <button
                type="button"
                onClick={() => onUpdateWipeSettings(DEFAULT_WIPE_SETTINGS)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-neutral-900 hover:bg-neutral-800 text-neutral-300 font-mono text-[10px]"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                <span>Reset Defaults</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
