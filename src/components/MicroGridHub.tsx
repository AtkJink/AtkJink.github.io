import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Clock,
  Code2,
  Compass,
  FolderGit2,
  Gamepad2,
  Grid2x2,
  MessageSquare,
  Music,
  Play,
  RotateCcw,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {
  getShapeBaseSpan,
  getShapeOccupiedOffsets,
  MICRO_NODES,
  type MicroNode,
} from '../data/microGridData';

const STATUS_CYCLE = [
  'Designing v2',
  'Building cool stuff',
  'Listening to music',
  'AFK / Gaming',
];

type ShimmerMode = 'pulse' | 'stealth';

const SHIMMER_LABELS: { id: ShimmerMode; label: string }[] = [
  { id: 'pulse', label: 'Pulse' },
  { id: 'stealth', label: 'Stealth' },
];

function NodeIcon({ name, className }: { name: MicroNode['iconName']; className?: string }) {
  switch (name) {
    case 'user':
      return <User className={className} />;
    case 'clock':
      return <Clock className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'folder':
      return <FolderGit2 className={className} />;
    case 'code':
      return <Code2 className={className} />;
    case 'play':
      return <Play className={className} />;
    case 'discord':
      return <MessageSquare className={className} />;
    case 'music':
      return <Music className={className} />;
    case 'gamepad':
      return <Gamepad2 className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'grid':
    default:
      return <Grid2x2 className={className} />;
  }
}

interface PlacedNode {
  node: MicroNode;
  col: number;
  row: number;
  w: number;
  h: number;
  isExpanded: boolean;
}

interface FluidCube {
  key: string;
  homeX: number;
  homeY: number;
  dx: number;
  dy: number;
  rotDeg: number;
  currentScale: number;
  opacity: number;
  swayDur: string;
  swayDelay: string;
  rippleHit: boolean;
}

interface RippleRingSpec {
  sizePx: number;
  durMs: number;
  delayMs: number;
  scaleTo: number;
  alpha: number;
}

interface RippleWave {
  id: number;
  x: number;
  y: number;
  rings: RippleRingSpec[];
}

const GAP = 5;
const AUTO_CLOSE_MS = 10000;

export function MicroGridHub() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const autoCloseTimersRef = useRef<Map<string, number>>(new Map());

  const [boxSize, setBoxSize] = useState({ width: 1200, height: 720 });
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [shimmerMode, setShimmerMode] = useState<ShimmerMode>('pulse');
  const [statusIdx, setStatusIdx] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [ripples, setRipples] = useState<RippleWave[]>([]);
  const [activeWave, setActiveWave] = useState<{ x: number; y: number; range: number; tick: number } | null>(null);

  // Lights Out game mode
  const [gameMode, setGameMode] = useState(false);
  const [litCells, setLitCells] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      setBoxSize({ width: el.clientWidth, height: el.clientHeight });
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const timers = autoCloseTimersRef.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers.clear();
    };
  }, []);

  const clearAutoClose = useCallback((id: string) => {
    const existing = autoCloseTimersRef.current.get(id);
    if (existing) {
      window.clearTimeout(existing);
      autoCloseTimersRef.current.delete(id);
    }
  }, []);

  const scheduleAutoClose = useCallback(
    (id: string) => {
      clearAutoClose(id);
      const timer = window.setTimeout(() => {
        setExpandedIds((prev) => prev.filter((item) => item !== id));
        autoCloseTimersRef.current.delete(id);
      }, AUTO_CLOSE_MS);
      autoCloseTimersRef.current.set(id, timer);
    },
    [clearAutoClose]
  );

  const spawnDynamicRipple = useCallback((x: number, y: number) => {
    const id = Date.now() + Math.random();
    const ringCount = 2 + Math.floor(Math.random() * 3); // 2 to 4 rings
    const range = 140 + Math.random() * 140; // 140px to 280px

    const rings: RippleRingSpec[] = Array.from({ length: ringCount }, (_, i) => ({
      sizePx: Math.round(110 + i * (35 + Math.random() * 35)),
      durMs: Math.round(580 + i * 140 + Math.random() * 180),
      delayMs: Math.round(i * (60 + Math.random() * 60)),
      scaleTo: Number((1.4 + Math.random() * 0.9).toFixed(2)),
      alpha: Number((0.42 - i * 0.08 + Math.random() * 0.1).toFixed(2)),
    }));

    const maxLife = Math.max(...rings.map((r) => r.durMs + r.delayMs)) + 80;

    setRipples((prev) => [...prev.slice(-4), { id, x, y, rings }]);
    setActiveWave({ x, y, range, tick: id });

    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, maxLife);
    window.setTimeout(() => {
      setActiveWave((prev) => (prev?.tick === id ? null : prev));
    }, 380);
  }, []);

  const closeNode = useCallback(
    (id: string, rx?: number, ry?: number) => {
      clearAutoClose(id);
      if (rx !== undefined && ry !== undefined) {
        spawnDynamicRipple(rx, ry);
      }
      setExpandedIds((prev) => prev.filter((item) => item !== id));
    },
    [clearAutoClose, spawnDynamicRipple]
  );

  const closeAll = useCallback(() => {
    autoCloseTimersRef.current.forEach((t) => window.clearTimeout(t));
    autoCloseTimersRef.current.clear();
    setExpandedIds([]);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && expandedIds.length > 0) {
        closeAll();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expandedIds.length, closeAll]);

  const gridMetrics = useMemo(() => {
    const target = boxSize.width < 640 ? 54 : 62;
    const cols = Math.max(6, Math.floor((boxSize.width + GAP) / (target + GAP)));
    const rows = Math.max(8, Math.floor((boxSize.height + GAP) / (target + GAP)));
    const cellW = (boxSize.width - GAP * (cols - 1)) / cols;
    const cellH = (boxSize.height - GAP * (rows - 1)) / rows;
    return { cols, rows, cellW, cellH };
  }, [boxSize]);

  const { placedNodes, fluidCubes } = useMemo(() => {
    const { cols, rows, cellW, cellH } = gridMetrics;
    const baseOccupied = new Set<string>();
    const placed: PlacedNode[] = [];

    const solidRects: {
      cx: number;
      cy: number;
      halfW: number;
      halfH: number;
      isExpanded: boolean;
    }[] = [];

    for (const node of MICRO_NODES) {
      const isExpanded = expandedIds.includes(node.id);
      const base = getShapeBaseSpan(node.shape);
      const w = isExpanded ? Math.min(cols, node.expandCols) : Math.min(cols, base.w);
      const h = isExpanded ? Math.min(rows, node.expandRows) : Math.min(rows, base.h);

      const anchorC = Math.round(node.rx * (cols - base.w));
      const anchorR = Math.round(node.ry * (rows - base.h));
      const col = Math.max(0, Math.min(cols - w, anchorC));
      const row = Math.max(0, Math.min(rows - h, anchorR));

      const baseOffsets = getShapeOccupiedOffsets(node.shape, false, base.w, base.h);
      for (const [dx, dy] of baseOffsets) {
        baseOccupied.add(`${col + dx}-${row + dy}`);
      }

      if (isExpanded) {
        const left = col * (cellW + GAP);
        const top = row * (cellH + GAP);
        const width = w * cellW + (w - 1) * GAP;
        const height = h * cellH + (h - 1) * GAP;
        solidRects.push({
          cx: left + width / 2,
          cy: top + height / 2,
          halfW: width / 2 + cellW * 0.38,
          halfH: height / 2 + cellH * 0.38,
          isExpanded: true,
        });
      } else {
        for (const [dx, dy] of baseOffsets) {
          const cx = (col + dx) * (cellW + GAP) + cellW / 2;
          const cy = (row + dy) * (cellH + GAP) + cellH / 2;
          solidRects.push({
            cx,
            cy,
            halfW: cellW / 2 + 2,
            halfH: cellH / 2 + 2,
            isExpanded: false,
          });
        }
      }

      placed.push({ node, col, row, w, h, isExpanded });
    }

    const cubes: {
      key: string;
      homeX: number;
      homeY: number;
      x: number;
      y: number;
      rotDeg: number;
      baseScale: number;
      currentScale: number;
      opacity: number;
      swayDur: string;
      swayDelay: string;
      rippleHit: boolean;
      pushedByExpanded: boolean;
    }[] = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const key = `${c}-${r}`;
        if (baseOccupied.has(key)) continue;

        const seed = (c * 37 + r * 23) % 29;
        const sizeRoll = seed % 7;
        const baseScale = sizeRoll === 0 || sizeRoll === 4 ? 0.54 : sizeRoll === 2 ? 0.78 : 1;

        const homeX = c * (cellW + GAP);
        const homeY = r * (cellH + GAP);

        let rippleHit = false;
        if (activeWave) {
          const dist = Math.hypot(homeX + cellW / 2 - activeWave.x, homeY + cellH / 2 - activeWave.y);
          if (dist < activeWave.range) rippleHit = true;
        }

        cubes.push({
          key,
          homeX,
          homeY,
          x: homeX,
          y: homeY,
          rotDeg: 0,
          baseScale,
          currentScale: baseScale,
          opacity: baseScale < 0.6 ? 0.78 : 1,
          swayDur: `${3.6 + (seed % 5) * 0.45}s`,
          swayDelay: `${-(seed * 0.32).toFixed(2)}s`,
          rippleHit,
          pushedByExpanded: false,
        });
      }
    }

    if (expandedIds.length > 0) {
      const margin = 4;
      const maxX = Math.max(margin, boxSize.width - cellW - margin);
      const maxY = Math.max(margin, boxSize.height - cellH - margin);
      const expandedOnly = solidRects.filter((r) => r.isExpanded);

      for (let pass = 0; pass < 10; pass++) {
        for (const cube of cubes) {
          const halfCubeW = (cellW * cube.currentScale) / 2;
          const halfCubeH = (cellH * cube.currentScale) / 2;
          const ccx = cube.x + cellW / 2;
          const ccy = cube.y + cellH / 2;

          for (const rect of solidRects) {
            const dx = ccx - rect.cx;
            const dy = ccy - rect.cy;
            const overlapX = rect.halfW + halfCubeW - Math.abs(dx);
            const overlapY = rect.halfH + halfCubeH - Math.abs(dy);

            if (overlapX > 0 && overlapY > 0) {
              if (overlapX < overlapY) {
                cube.x += (dx >= 0 ? 1 : -1) * (overlapX + 1.5);
              } else {
                cube.y += (dy >= 0 ? 1 : -1) * (overlapY + 1.5);
              }
              if (rect.isExpanded) {
                cube.pushedByExpanded = true;
                // Wider size range when squeezed around expanded cards (0.38 to 0.84)
                const distRatio = Math.min(1, Math.hypot(dx, dy) / Math.hypot(rect.halfW, rect.halfH));
                cube.currentScale = Math.max(0.38, Math.min(cube.baseScale, 0.38 + distRatio * 0.46));
                cube.opacity = 0.68;
              }
            }
          }
        }

        for (let i = 0; i < cubes.length; i++) {
          const a = cubes[i];
          const ra = (Math.min(cellW, cellH) * a.currentScale) / 2;
          for (let j = i + 1; j < cubes.length; j++) {
            const b = cubes[j];
            const rb = (Math.min(cellW, cellH) * b.currentScale) / 2;
            const minDist = ra + rb + 3;

            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const distSq = dx * dx + dy * dy;

            if (distSq < minDist * minDist) {
              const dist = Math.max(0.5, Math.sqrt(distSq));
              const overlap = (minDist - dist) * 0.55;
              const nx = dx / dist;
              const ny = dy / dist;

              a.x -= nx * overlap;
              a.y -= ny * overlap;
              b.x += nx * overlap;
              b.y += ny * overlap;
            }
          }
        }

        for (const cube of cubes) {
          if (cube.x < margin) cube.x = margin;
          else if (cube.x > maxX) cube.x = maxX;
          if (cube.y < margin) cube.y = margin;
          else if (cube.y > maxY) cube.y = maxY;
        }
      }

      // Compute final rotation relative to the nearest EXPANDED box's current size & center
      for (const cube of cubes) {
        const movedDist = Math.hypot(cube.x - cube.homeX, cube.y - cube.homeY);
        if (movedDist < 2 && !cube.pushedByExpanded) continue;

        const ccx = cube.x + cellW / 2;
        const ccy = cube.y + cellH / 2;
        let nearestRect = expandedOnly[0];
        let bestDist = Infinity;

        for (const rect of expandedOnly) {
          const d = Math.hypot(ccx - rect.cx, ccy - rect.cy);
          if (d < bestDist) {
            bestDist = d;
            nearestRect = rect;
          }
        }

        if (nearestRect) {
          // Tangential tilt relative to the expanded box's current center & size
          const rx = (ccx - nearestRect.cx) / nearestRect.halfW;
          const ry = (ccy - nearestRect.cy) / nearestRect.halfH;
          const influence = Math.max(0, 1 - bestDist / (Math.hypot(nearestRect.halfW, nearestRect.halfH) * 1.45));
          cube.rotDeg = Math.max(-26, Math.min(26, rx * ry * 32 * (0.4 + influence)));
        }
      }
    }

    const finalCubes: FluidCube[] = cubes.map((cube) => ({
      key: cube.key,
      homeX: cube.homeX,
      homeY: cube.homeY,
      dx: cube.x - cube.homeX,
      dy: cube.y - cube.homeY,
      rotDeg: cube.rotDeg,
      currentScale: cube.currentScale,
      opacity: cube.opacity,
      swayDur: cube.swayDur,
      swayDelay: cube.swayDelay,
      rippleHit: cube.rippleHit,
    }));

    return { placedNodes: placed, fluidCubes: finalCubes };
  }, [gridMetrics, expandedIds, boxSize.width, boxSize.height, activeWave]);

  const openNode = (id: string, rx: number, ry: number) => {
    spawnDynamicRipple(rx, ry);
    setExpandedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    scheduleAutoClose(id);
  };

  const startLightsOut = () => {
    const { cols, rows } = gridMetrics;
    const initial = new Set<string>();
    const toggleAt = (set: Set<string>, c: number, r: number) => {
      const neighbors = [
        [c, r],
        [c - 1, r],
        [c + 1, r],
        [c, r - 1],
        [c, r + 1],
      ];
      for (const [nc, nr] of neighbors) {
        if (nc >= 0 && nc < cols && nr >= 0 && nr < rows) {
          const k = `${nc}-${nr}`;
          if (set.has(k)) set.delete(k);
          else set.add(k);
        }
      }
    };
    for (let i = 0; i < 8; i++) {
      toggleAt(initial, Math.floor(Math.random() * cols), Math.floor(Math.random() * rows));
    }
    setLitCells(initial);
    setGameMode(true);
  };

  const handleGameClick = (c: number, r: number) => {
    const { cols, rows } = gridMetrics;
    setLitCells((prev) => {
      const next = new Set(prev);
      const neighbors = [
        [c, r],
        [c - 1, r],
        [c + 1, r],
        [c, r - 1],
        [c, r + 1],
      ];
      for (const [nc, nr] of neighbors) {
        if (nc >= 0 && nc < cols && nr >= 0 && nr < rows) {
          const k = `${nc}-${nr}`;
          if (next.has(k)) next.delete(k);
          else next.add(k);
        }
      }
      return next;
    });
  };

  const getShimmerClasses = (isHovered: boolean) => {
    if (isHovered) return 'border-[#ff4d4d] shadow-[0_0_24px_rgba(255,77,77,0.38)]';
    return shimmerMode === 'pulse' ? 'border-[#7f1d1d] shimmer-pulse' : 'border-[#331619]';
  };

  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const dateStr = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  const { cellW, cellH, cols, rows } = gridMetrics;

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#050506] text-neutral-100 p-1.5 sm:p-2">
      {/* Subtle SVG Metaball Lava Lamp (linear off-screen-to-off-screen drift; warps only when passing close) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <svg className="w-full h-full opacity-22" preserveAspectRatio="none">
          <defs>
            <filter id="lava-goo">
              <feGaussianBlur in="SourceGraphic" stdDeviation="30" result="blur" />
              <feColorMatrix
                in="blur"
                mode="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"
                result="goo"
              />
              <feGaussianBlur in="goo" stdDeviation="14" result="softGoo" />
            </filter>
            <radialGradient id="blob-crimson" cx="45%" cy="45%" r="55%">
              <stop offset="0%" stopColor="#ff4d4d" stopOpacity="0.85" />
              <stop offset="65%" stopColor="#7f1d1d" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#450a0a" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="blob-rose" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#e11d48" stopOpacity="0.75" />
              <stop offset="70%" stopColor="#881337" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#4c0519" stopOpacity="0" />
            </radialGradient>
          </defs>
          <g filter="url(#lava-goo)">
            <circle cx="0%" cy="25%" r="15%" fill="url(#blob-crimson)" className="animate-lava-a" />
            <circle cx="0%" cy="0%" r="13%" fill="url(#blob-rose)" className="animate-lava-b" />
            <circle cx="0%" cy="0%" r="16%" fill="url(#blob-crimson)" className="animate-lava-c" />
            <circle cx="0%" cy="0%" r="12%" fill="url(#blob-rose)" className="animate-lava-d" />
          </g>
        </svg>
      </div>

      {/* Border Switcher: Pulse vs Stealth */}
      {!gameMode && (
        <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1 p-1 rounded-full bg-[#0a090b]/90 backdrop-blur-xl border border-neutral-800/90 shadow-2xl">
          <span className="px-2.5 text-[10px] font-mono uppercase tracking-wider text-neutral-500 hidden sm:inline">
            Border
          </span>
          {SHIMMER_LABELS.map((item) => {
            const active = shimmerMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setShimmerMode(item.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-mono transition-all ${
                  active
                    ? 'bg-[#ff4d4d] text-white font-semibold shadow-sm'
                    : 'text-neutral-400 hover:text-white hover:bg-neutral-800/70'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Collapse All Pill */}
      {!gameMode && expandedIds.length > 1 && (
        <div className="fixed top-3 right-3 z-50">
          <button
            type="button"
            onClick={closeAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0b0b0d]/95 backdrop-blur-md border border-neutral-800 hover:border-[#ff4d4d] text-xs font-mono text-neutral-300 hover:text-white shadow-xl transition-colors"
          >
            <X className="w-3.5 h-3.5 text-[#ff4d4d]" />
            <span>Close all ({expandedIds.length})</span>
          </button>
        </div>
      )}

      {/* Game Mode Top Bar */}
      {gameMode && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-1.5 rounded-full bg-[#0b0b0d]/95 backdrop-blur-md border border-[#ff4d4d]/40 text-xs shadow-xl">
          <span className="font-mono text-[#ff4d4d] font-semibold">
            LIGHTS OUT ({litCells.size})
          </span>
          <button
            type="button"
            onClick={startLightsOut}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-white"
          >
            <RotateCcw className="w-3 h-3" /> Reset
          </button>
          <button
            type="button"
            onClick={() => setGameMode(false)}
            className="px-2 py-0.5 rounded bg-[#ff4d4d]/20 hover:bg-[#ff4d4d]/30 text-[#ff4d4d]"
          >
            Exit
          </button>
        </div>
      )}

      {/* GPU-Accelerated Morphing & Fluid Canvas */}
      <div ref={containerRef} className="relative w-full h-full">
        {/* Dynamic Randomized Ripples (Open & Close) */}
        {ripples.map((r) => (
          <div key={r.id} className="pointer-events-none">
            {r.rings.map((ring, idx) => (
              <div
                key={idx}
                style={
                  {
                    left: r.x,
                    top: r.y,
                    width: ring.sizePx,
                    height: ring.sizePx,
                    '--ripple-dur': `${ring.durMs}ms`,
                    '--ripple-delay': `${ring.delayMs}ms`,
                    '--ripple-scale': ring.scaleTo,
                    '--ripple-alpha': ring.alpha,
                  } as React.CSSProperties
                }
                className="absolute z-30 rounded-full border border-[#ff4d4d]/60 blur-[0.5px] animate-ripple-ring"
              />
            ))}
          </div>
        ))}

        {gameMode ? (
          <div
            style={{
              gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
            }}
            className="relative z-10 w-full h-full grid gap-1"
          >
            {Array.from({ length: cols * rows }, (_, idx) => {
              const c = idx % cols;
              const r = Math.floor(idx / cols);
              const isLit = litCells.has(`${c}-${r}`);
              return (
                <button
                  key={`g-${idx}`}
                  type="button"
                  onClick={() => handleGameClick(c, r)}
                  className={`border transition-all duration-150 ${
                    isLit
                      ? 'bg-[#ff4d4d]/25 border-[#ff4d4d] shadow-[0_0_15px_rgba(255,77,77,0.3)] scale-[0.96]'
                      : 'bg-[#0b0b0d]/85 border-[#15151a] hover:border-neutral-700'
                  }`}
                />
              );
            })}
          </div>
        ) : (
          <>
            {/* Fluid Blank Cubes */}
            {fluidCubes.map((cube) => {
              const scale = cube.rippleHit ? Math.min(1.04, cube.currentScale * 1.07) : cube.currentScale;
              return (
                <div
                  key={`f-${cube.key}`}
                  style={{
                    left: cube.homeX,
                    top: cube.homeY,
                    width: cellW,
                    height: cellH,
                    opacity: cube.opacity,
                    transform: `translate3d(${cube.dx.toFixed(1)}px, ${cube.dy.toFixed(1)}px, 0) rotate(${cube.rotDeg.toFixed(1)}deg) scale(${scale.toFixed(3)})`,
                  }}
                  className="absolute z-10 will-change-transform transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                >
                  <div
                    style={
                      {
                        '--sway-dur': cube.swayDur,
                        '--sway-delay': cube.swayDelay,
                      } as React.CSSProperties
                    }
                    className={`w-full h-full border rounded-[4px] animate-cube-sway transition-colors duration-300 ${
                      cube.rippleHit
                        ? 'bg-gradient-to-br from-[#211013]/85 via-[#120b0d]/85 to-[#090708]/90 border-[#4a1c22]/75'
                        : 'bg-gradient-to-br from-[#160c0e]/85 via-[#0c0a0c]/85 to-[#070607]/90 border-[#281518]/80'
                    } shadow-[inset_0_1px_0_rgba(255,255,255,0.025)]`}
                  />
                </div>
              );
            })}

            {/* Morphing Clickable Shapes */}
            {placedNodes.map(({ node, col, row, w, h, isExpanded }, idx) => {
              const rawLeft = col * (cellW + GAP);
              const rawTop = row * (cellH + GAP);
              const rawWidth = w * cellW + (w - 1) * GAP;
              const rawHeight = h * cellH + (h - 1) * GAP;

              const padX = isExpanded ? Math.min(16, cellW * 0.22) : 0;
              const padY = isExpanded ? Math.min(16, cellH * 0.22) : 0;
              const left = rawLeft + padX;
              const top = rawTop + padY;
              const width = rawWidth - padX * 2;
              const height = rawHeight - padY * 2;

              const isLShape = !isExpanded && (node.shape === 'L-bl' || node.shape === 'L-br');
              const isHovered = hoveredId === node.id;
              const swayDur = `${4.0 + (idx % 4) * 0.5}s`;
              const swayDelay = `${-(idx * 0.45).toFixed(2)}s`;

              if (isLShape) {
                const isBL = node.shape === 'L-bl';
                const bw = rawWidth;
                const bh = rawHeight;
                const cutX = cellW + GAP * 0.5;
                const cutY = cellH + GAP * 0.5;
                const d = isBL
                  ? `M 1 1 H ${cellW} V ${cutY} H ${bw - 1} V ${bh - 1} H 1 Z`
                  : `M ${cutX} 1 H ${bw - 1} V ${bh - 1} H 1 V ${cutY} H ${cutX} Z`;

                const gradId = `l-grad-${node.id}`;
                const strokeColor = isHovered
                  ? '#ff4d4d'
                  : shimmerMode === 'pulse'
                    ? '#991b1b'
                    : '#3b1519';

                return (
                  <div
                    key={node.id}
                    style={
                      {
                        left,
                        top,
                        width,
                        height,
                        '--sway-dur': swayDur,
                        '--sway-delay': swayDelay,
                      } as React.CSSProperties
                    }
                    className="absolute z-20 pointer-events-none transition-[left,top,width,height] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  >
                    <div className="w-full h-full relative animate-cube-sway">
                      <svg
                        viewBox={`0 0 ${bw} ${bh}`}
                        className="w-full h-full overflow-visible drop-shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                      >
                        <defs>
                          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor={isHovered ? '#3b1216' : '#261013'} />
                            <stop offset="100%" stopColor={isHovered ? '#180a0c' : '#100c0e'} />
                          </linearGradient>
                        </defs>
                        <path
                          d={d}
                          onMouseEnter={() => setHoveredId(node.id)}
                          onMouseLeave={() => setHoveredId(null)}
                          onClick={() => openNode(node.id, left + bw / 2, top + bh / 2)}
                          className="pointer-events-auto cursor-pointer transition-all duration-200"
                          fill={`url(#${gradId})`}
                          stroke={strokeColor}
                          strokeWidth="1.5"
                          strokeLinejoin="round"
                        />
                      </svg>

                      <div
                        style={{
                          left: 0,
                          top: cellH + GAP,
                          width: bw,
                          height: cellH,
                        }}
                        className="pointer-events-none absolute flex items-center justify-between px-3"
                      >
                        <div className="flex items-center gap-2">
                          <NodeIcon
                            name={node.iconName}
                            className={`w-4 h-4 transition-colors ${
                              isHovered ? 'text-[#ff4d4d]' : 'text-neutral-200'
                            }`}
                          />
                          <span className="font-mono text-[10px] tracking-wider text-neutral-300">
                            {node.shortCode}
                          </span>
                        </div>
                        <span className="w-1.5 h-1.5 rounded-full bg-[#ff4d4d]" />
                      </div>

                      {isHovered && (
                        <div className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-0.5 rounded-md bg-[#ff4d4d] text-white font-mono text-[10px] font-semibold shadow-lg z-40">
                          {node.label}
                        </div>
                      )}
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={node.id}
                  style={
                    {
                      left,
                      top,
                      width,
                      height,
                      '--sway-dur': swayDur,
                      '--sway-delay': swayDelay,
                    } as React.CSSProperties
                  }
                  onMouseEnter={() => {
                    setHoveredId(node.id);
                    if (isExpanded) {
                      clearAutoClose(node.id);
                    }
                  }}
                  onMouseLeave={() => {
                    setHoveredId(null);
                    if (isExpanded) {
                      scheduleAutoClose(node.id);
                    }
                  }}
                  onClick={() => {
                    if (!isExpanded) {
                      openNode(node.id, left + width / 2, top + height / 2);
                    }
                  }}
                  className={`absolute contain-layout transition-[left,top,width,height] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isExpanded ? 'z-30' : 'z-20 cursor-pointer'
                  }`}
                >
                  <div
                    className={`w-full h-full rounded-[4px] border overflow-hidden transition-colors duration-200 ${
                      isExpanded
                        ? 'bg-gradient-to-br from-[#2a1014] via-[#150c0f] to-[#0b090b] border-[#ff4d4d] p-3 sm:p-3.5 flex flex-col justify-between shadow-[0_0_35px_rgba(255,77,77,0.22)]'
                        : `animate-cube-sway bg-gradient-to-br from-[#251013] via-[#140d10] to-[#0e0b0d] hover:from-[#361318] hover:to-[#160c0f] ${getShimmerClasses(isHovered)} flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_6px_16px_rgba(0,0,0,0.4)]`
                    }`}
                  >
                    {!isExpanded ? (
                      <>
                        <div className="flex flex-col items-center justify-center gap-1 p-1 text-center">
                          <NodeIcon
                            name={node.iconName}
                            className={`w-4 h-4 transition-colors ${
                              isHovered ? 'text-[#ff4d4d]' : 'text-neutral-200'
                            }`}
                          />
                          <span className="font-mono text-[9px] tracking-wider text-neutral-400">
                            {node.shape === '2x2' ? node.label : node.shortCode}
                          </span>
                        </div>

                        <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#ff4d4d]/85" />
                      </>
                    ) : (
                      <>
                        <div className="flex items-start justify-between gap-2 shrink-0">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="p-1.5 rounded-lg bg-[#ff4d4d]/15 text-[#ff4d4d] border border-[#ff4d4d]/30 shrink-0">
                              <NodeIcon name={node.iconName} className="w-3.5 h-3.5" />
                            </span>
                            <div className="min-w-0">
                              <h2 className="font-display text-sm font-bold text-white truncate leading-tight">
                                {node.label}
                              </h2>
                              <p className="font-mono text-[10px] text-[#ff4d4d] truncate">
                                {node.kind === 'status' ? STATUS_CYCLE[statusIdx] : node.subtitle}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              closeNode(node.id, left + width / 2, top + height / 2);
                            }}
                            className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
                            aria-label={`Collapse ${node.label}`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="my-1.5 min-h-0 flex-1 flex items-center">
                          {node.kind === 'clock' ? (
                            <div>
                              <p className="font-mono text-lg sm:text-xl font-bold text-white leading-tight">
                                {timeStr}
                              </p>
                              <p className="font-mono text-[10px] text-neutral-400">{dateStr}</p>
                            </div>
                          ) : (
                            <p className="text-[11px] sm:text-xs text-neutral-300 leading-snug line-clamp-2">
                              {node.description}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {node.kind === 'status' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setStatusIdx((prev) => (prev + 1) % STATUS_CYCLE.length);
                              }}
                              className="px-2.5 py-1 rounded-md text-[10px] font-mono font-semibold bg-[#ff4d4d] text-white hover:opacity-90"
                            >
                              Cycle Status
                            </button>
                          )}

                          {node.kind === 'game' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                startLightsOut();
                              }}
                              className="px-2.5 py-1 rounded-md text-[10px] font-mono font-semibold bg-[#ff4d4d] text-white hover:opacity-90"
                            >
                              Start Puzzle
                            </button>
                          )}

                          {node.subLinks?.map((sub) => (
                            <a
                              key={sub.label}
                              href={sub.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-mono bg-neutral-800 hover:bg-neutral-700 text-neutral-200 transition-colors"
                            >
                              <span>{sub.label}</span>
                              <ArrowUpRight className="w-3 h-3 text-[#ff4d4d]" />
                            </a>
                          ))}

                          {node.url && !node.subLinks && (
                            <a
                              href={node.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-mono font-semibold bg-[#ff4d4d] text-white hover:opacity-90 transition-opacity"
                            >
                              <span>Open Link</span>
                              <ArrowUpRight className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </>
                    )}
                  </div>

                  {!isExpanded && isHovered && (
                    <div className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-0.5 rounded-md bg-[#ff4d4d] text-white font-mono text-[10px] font-semibold shadow-lg z-40">
                      {node.label}
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
