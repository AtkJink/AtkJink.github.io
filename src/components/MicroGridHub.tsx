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
import type { VisualEffects } from './VisualLabBar';

interface MicroGridHubProps {
  effects: VisualEffects;
}

const STATUS_CYCLE = [
  'Designing v2',
  'Building cool stuff',
  'Listening to music',
  'AFK / Gaming',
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
  baseScale: number;
  currentScale: number;
  opacity: number;
  swayDur: string;
  swayDelay: string;
}

interface RippleWave {
  id: number;
  x: number;
  y: number;
}

const GAP = 5;
const AUTO_CLOSE_MS = 10000;

export function MicroGridHub({ effects }: MicroGridHubProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const autoCloseTimersRef = useRef<Map<string, number>>(new Map());

  const [boxSize, setBoxSize] = useState({ width: 1200, height: 720 });
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [statusIdx, setStatusIdx] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [ripples, setRipples] = useState<RippleWave[]>([]);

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

  // Cleanup all auto-close timers on unmount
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

  const closeNode = useCallback(
    (id: string) => {
      clearAutoClose(id);
      setExpandedIds((prev) => prev.filter((item) => item !== id));
    },
    [clearAutoClose]
  );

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

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!effects.cursorGlow) return;
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const spawnRipple = (x: number, y: number) => {
    if (!effects.clickRipple) return;
    const id = Date.now() + Math.random();
    setRipples((prev) => [...prev.slice(-4), { id, x, y }]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 750);
  };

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

    const expandedRects: {
      cx: number;
      cy: number;
      halfW: number;
      halfH: number;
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
        expandedRects.push({
          cx: left + width / 2,
          cy: top + height / 2,
          halfW: width / 2 + cellW * 0.35,
          halfH: height / 2 + cellH * 0.35,
        });
      }

      placed.push({ node, col, row, w, h, isExpanded });
    }

    const cubes: {
      key: string;
      homeX: number;
      homeY: number;
      x: number;
      y: number;
      baseScale: number;
      currentScale: number;
      opacity: number;
      swayDur: string;
      swayDelay: string;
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
        cubes.push({
          key,
          homeX,
          homeY,
          x: homeX,
          y: homeY,
          baseScale,
          currentScale: baseScale,
          opacity: baseScale < 0.6 ? 0.78 : 1,
          swayDur: `${3.6 + (seed % 5) * 0.45}s`,
          swayDelay: `${-(seed * 0.32).toFixed(2)}s`,
        });
      }
    }

    if (expandedRects.length > 0) {
      const minDist = Math.min(cellW, cellH) * 0.92;

      for (let pass = 0; pass < 4; pass++) {
        for (const cube of cubes) {
          const ccx = cube.x + cellW / 2;
          const ccy = cube.y + cellH / 2;

          for (const rect of expandedRects) {
            const dx = ccx - rect.cx;
            const dy = ccy - rect.cy;
            const overlapX = rect.halfW + (cellW * cube.baseScale) / 2 - Math.abs(dx);
            const overlapY = rect.halfH + (cellH * cube.baseScale) / 2 - Math.abs(dy);

            if (overlapX > 0 && overlapY > 0) {
              if (overlapX < overlapY) {
                cube.x += (dx >= 0 ? 1 : -1) * overlapX * 0.85;
              } else {
                cube.y += (dy >= 0 ? 1 : -1) * overlapY * 0.85;
              }
              cube.currentScale = Math.min(cube.baseScale, 0.72);
              cube.opacity = 0.65;
            }
          }
        }

        for (let i = 0; i < cubes.length; i++) {
          const a = cubes[i];
          for (let j = i + 1; j < cubes.length; j++) {
            const b = cubes[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const distSq = dx * dx + dy * dy;
            if (distSq > 0.01 && distSq < minDist * minDist) {
              const dist = Math.sqrt(distSq);
              const push = ((minDist - dist) / dist) * 0.28;
              const px = dx * push;
              const py = dy * push;
              a.x -= px;
              a.y -= py;
              b.x += px;
              b.y += py;
            }
          }
        }
      }
    }

    const finalCubes: FluidCube[] = cubes.map((cube) => ({
      key: cube.key,
      homeX: cube.homeX,
      homeY: cube.homeY,
      dx: cube.x - cube.homeX,
      dy: cube.y - cube.homeY,
      baseScale: cube.baseScale,
      currentScale: cube.currentScale,
      opacity: cube.opacity,
      swayDur: cube.swayDur,
      swayDelay: cube.swayDelay,
    }));

    return { placedNodes: placed, fluidCubes: finalCubes };
  }, [gridMetrics, expandedIds]);

  const openNode = (id: string, rippleX?: number, rippleY?: number) => {
    if (rippleX !== undefined && rippleY !== undefined) {
      spawnRipple(rippleX, rippleY);
    }
    setExpandedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    // Cursor is usually hovering when clicked; timer will also arm onMouseLeave,
    // and arm immediately in case of touch/keyboard activation.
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

  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const dateStr = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  const { cellW, cellH, cols, rows } = gridMetrics;

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#050506] text-neutral-100 p-1.5 sm:p-2">
      {/* 1. Lava Lamp Organic Red/Crimson Blobs */}
      {effects.lavaLamp && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          <div
            className="animate-lava-a absolute -top-24 -left-24 w-[42vw] h-[42vw] min-w-[320px] min-h-[320px] opacity-35 blur-3xl"
            style={{
              background:
                'radial-gradient(circle at 40% 40%, rgba(255, 77, 77, 0.65), rgba(153, 27, 27, 0.35) 55%, transparent 78%)',
            }}
          />
          <div
            className="animate-lava-b absolute -bottom-28 -right-20 w-[46vw] h-[46vw] min-w-[340px] min-h-[340px] opacity-30 blur-3xl"
            style={{
              background:
                'radial-gradient(circle at 60% 55%, rgba(244, 63, 94, 0.6), rgba(127, 29, 29, 0.35) 55%, transparent 78%)',
            }}
          />
          <div
            className="animate-lava-c absolute top-1/3 left-1/3 w-[34vw] h-[34vw] min-w-[260px] min-h-[260px] opacity-25 blur-3xl"
            style={{
              background:
                'radial-gradient(circle at 50% 50%, rgba(255, 107, 77, 0.55), rgba(185, 28, 28, 0.28) 55%, transparent 78%)',
            }}
          />
        </div>
      )}

      {/* 3. Sweeping Red Aurora Sheen */}
      {effects.auroraSweep && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          <div
            className="animate-aurora-sweep w-[65vw] h-[180vh] opacity-20 blur-3xl"
            style={{
              background:
                'linear-gradient(90deg, transparent, rgba(255, 77, 77, 0.5), rgba(220, 38, 38, 0.35), transparent)',
            }}
          />
        </div>
      )}

      {/* 5. Ember Edge Vignette */}
      {effects.emberVignette && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, transparent 45%, rgba(153, 27, 27, 0.24) 85%, rgba(255, 77, 77, 0.2) 100%)',
          }}
        />
      )}

      {/* Collapse All Pill when multiple are open */}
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
      <div
        ref={containerRef}
        onMouseMove={handleMouseMove}
        style={
          {
            '--mx': '-999px',
            '--my': '-999px',
          } as React.CSSProperties
        }
        className="relative w-full h-full"
      >
        {/* 4. Cursor Proximity Coral Glow */}
        {effects.cursorGlow && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
            style={{
              background:
                'radial-gradient(260px circle at var(--mx) var(--my), rgba(255, 77, 77, 0.2), transparent 70%)',
            }}
          />
        )}

        {/* 6. Click Ripple Waves */}
        {effects.clickRipple &&
          ripples.map((r) => (
            <div
              key={r.id}
              aria-hidden="true"
              style={{ left: r.x, top: r.y }}
              className="pointer-events-none absolute z-30 w-56 h-56 rounded-full border-2 border-[#ff4d4d]/70 animate-ripple-ring"
            />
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
            {fluidCubes.map((cube) => (
              <div
                key={`f-${cube.key}`}
                style={{
                  left: cube.homeX,
                  top: cube.homeY,
                  width: cellW,
                  height: cellH,
                  opacity: cube.opacity,
                  transform: `translate3d(${cube.dx.toFixed(1)}px, ${cube.dy.toFixed(1)}px, 0) scale(${cube.currentScale})`,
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
                  className={`w-full h-full border rounded-[4px] animate-cube-sway ${
                    effects.cubeGradients
                      ? 'bg-gradient-to-br from-[#160c0e]/85 via-[#0c0a0c]/85 to-[#070607]/90 border-[#281518]/80'
                      : 'bg-gradient-to-b from-[#0f0f13]/85 to-[#09090b]/90 border-[#17171d]'
                  } shadow-[inset_0_1px_0_rgba(255,255,255,0.025)]`}
                />
              </div>
            ))}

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
                        {effects.cubeGradients && (
                          <defs>
                            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stopColor={isHovered ? '#3b1216' : '#261013'} />
                              <stop offset="100%" stopColor={isHovered ? '#180a0c' : '#100c0e'} />
                            </linearGradient>
                          </defs>
                        )}
                        <path
                          d={d}
                          onMouseEnter={() => setHoveredId(node.id)}
                          onMouseLeave={() => setHoveredId(null)}
                          onClick={() => openNode(node.id, left + bw / 2, top + bh / 2)}
                          className="pointer-events-auto cursor-pointer transition-all duration-200"
                          fill={
                            effects.cubeGradients
                              ? `url(#${gradId})`
                              : isHovered
                                ? '#1a1214'
                                : '#121216'
                          }
                          stroke={
                            isHovered
                              ? '#ff4d4d'
                              : effects.borderShimmer
                                ? '#7f1d1d'
                                : '#2a2a32'
                          }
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
                        ? `${
                            effects.cubeGradients
                              ? 'bg-gradient-to-br from-[#2a1014] via-[#150c0f] to-[#0b090b]'
                              : 'bg-gradient-to-br from-[#171214] to-[#0f0d0f]'
                          } border-[#ff4d4d] p-3 sm:p-3.5 flex flex-col justify-between shadow-[0_0_35px_rgba(255,77,77,0.22)]`
                        : `animate-cube-sway ${
                            effects.cubeGradients
                              ? 'bg-gradient-to-br from-[#251013] via-[#140d10] to-[#0e0b0d] border-[#451a20] hover:border-[#ff4d4d] hover:from-[#361318] hover:to-[#160c0f]'
                              : 'bg-gradient-to-b from-[#17171c] to-[#101014] border-neutral-700/70 hover:border-[#ff4d4d] hover:from-[#1f1315] hover:to-[#140e10]'
                          } ${effects.borderShimmer ? 'animate-border-shimmer' : ''} flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_6px_16px_rgba(0,0,0,0.4)]`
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
                              closeNode(node.id);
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
