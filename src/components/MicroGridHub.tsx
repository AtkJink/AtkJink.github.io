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
  type TileShape,
} from '../data/microGridData';
import { LavaBackground } from './LavaBackground';
import { RippleOverlay, type ShapeRippleEvent } from './RippleOverlay';

const STATUS_CYCLE = [
  'Designing v2',
  'Building cool stuff',
  'Listening to music',
  'AFK / Gaming',
];

type ShimmerMode = 'pulse' | 'stealth';
type RippleMode = 'lines' | 'cubes';
type BoxInteractionMode = 'push' | 'absorb';

/** Isolated clock so 1-second ticks never re-render the 200-cube grid */
function LiveClockReadout() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const dateStr = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

  return (
    <div>
      <p className="font-mono text-lg sm:text-xl font-bold text-white leading-tight">{timeStr}</p>
      <p className="font-mono text-[10px] text-neutral-400">{dateStr}</p>
    </div>
  );
}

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

/** Non-patterned hash in [0, 1) so random cube sizes never form repeating stripes */
function hash01(c: number, r: number): number {
  let n = (c * 374761393 + r * 668265263) ^ 0x5bf03635;
  n = (n ^ (n >>> 13)) * 1274126177;
  n = n ^ (n >>> 16);
  return (n >>> 0) / 4294967296;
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
}

interface CubeWave {
  cx: number;
  cy: number;
  startTime: number;
  duration: number;
  maxRadius: number;
}

const GAP = 5;
const AUTO_CLOSE_MS = 10000;

export function MicroGridHub() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const autoCloseTimersRef = useRef<Map<string, number>>(new Map());
  const cubeInnerRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const cubeWavesRef = useRef<CubeWave[]>([]);
  const cubeWaveRafRef = useRef<number>(0);

  const [boxSize, setBoxSize] = useState({ width: 1200, height: 720 });
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Toggleable design options
  const [shimmerMode, setShimmerMode] = useState<ShimmerMode>('pulse');
  const [rippleMode, setRippleMode] = useState<RippleMode>('lines');
  const [rippleSpeed, setRippleSpeed] = useState(0.65);
  const [interactionMode, setInteractionMode] = useState<BoxInteractionMode>('push');
  const [randomSizes, setRandomSizes] = useState(true);

  const [statusIdx, setStatusIdx] = useState(0);
  const [latestRipple, setLatestRipple] = useState<ShapeRippleEvent | null>(null);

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
    const timers = autoCloseTimersRef.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers.clear();
      if (cubeWaveRafRef.current) cancelAnimationFrame(cubeWaveRafRef.current);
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

  const gridMetrics = useMemo(() => {
    const target = boxSize.width < 640 ? 54 : 62;
    const cols = Math.max(6, Math.floor((boxSize.width + GAP) / (target + GAP)));
    const rows = Math.max(8, Math.floor((boxSize.height + GAP) / (target + GAP)));
    const cellW = (boxSize.width - GAP * (cols - 1)) / cols;
    const cellH = (boxSize.height - GAP * (rows - 1)) / rows;
    return { cols, rows, cellW, cellH };
  }, [boxSize]);

  // 60fps zero-rerender wave loop when Ripple Mode === 'cubes'
  const startCubeWaveLoop = useCallback(() => {
    if (cubeWaveRafRef.current) return;

    const tick = (t: number) => {
      const active = cubeWavesRef.current.filter((w) => t - w.startTime < w.duration);
      cubeWavesRef.current = active;

      const { cellW, cellH } = gridMetrics;

      cubeInnerRefs.current.forEach((el) => {
        const homeX = Number(el.dataset.hx || 0);
        const homeY = Number(el.dataset.hy || 0);
        const cx = homeX + cellW / 2;
        const cy = homeY + cellH / 2;

        let boost = 0;
        for (const w of active) {
          const progress = Math.max(0, (t - w.startTime) / w.duration);
          const waveR = (1 - Math.pow(1 - progress, 2)) * w.maxRadius;
          const dist = Math.hypot(cx - w.cx, cy - w.cy);
          const band = 72;
          const diff = Math.abs(dist - waveR);
          if (diff < band) {
            const strength = (1 - diff / band) * (1 - progress * 0.75);
            if (strength > boost) boost = strength;
          }
        }

        if (boost > 0.02) {
          const s = 1 + boost * 0.16;
          el.style.transform = `scale(${s.toFixed(3)})`;
          el.style.borderColor = `rgba(255, 77, 77, ${(0.25 + boost * 0.65).toFixed(2)})`;
          el.style.backgroundColor = `rgba(55, 16, 22, ${(0.45 + boost * 0.45).toFixed(2)})`;
        } else {
          el.style.transform = '';
          el.style.borderColor = '';
          el.style.backgroundColor = '';
        }
      });

      if (active.length > 0) {
        cubeWaveRafRef.current = requestAnimationFrame(tick);
      } else {
        cubeWaveRafRef.current = 0;
      }
    };

    cubeWaveRafRef.current = requestAnimationFrame(tick);
  }, [gridMetrics]);

  const triggerShapeRipple = useCallback(
    (x: number, y: number, width: number, height: number, shape: TileShape | 'rect') => {
      const id = Date.now() + Math.random();
      if (rippleMode === 'lines') {
        const rect = containerRef.current?.getBoundingClientRect();
        const offsetX = rect?.left ?? 0;
        const offsetY = rect?.top ?? 0;
        setLatestRipple({
          id,
          x: x + offsetX,
          y: y + offsetY,
          width,
          height,
          shape,
          cellW: gridMetrics.cellW,
          cellH: gridMetrics.cellH,
          gap: GAP,
        });
      } else {
        const speed = Math.max(0.15, rippleSpeed);
        cubeWavesRef.current.push({
          cx: x + width / 2,
          cy: y + height / 2,
          startTime: performance.now(),
          duration: 1350 / speed,
          maxRadius: Math.max(boxSize.width, boxSize.height) * 0.55,
        });
        startCubeWaveLoop();
      }
    },
    [rippleMode, rippleSpeed, gridMetrics.cellW, gridMetrics.cellH, boxSize.width, boxSize.height, startCubeWaveLoop]
  );

  const closeNode = useCallback(
    (node: MicroNode, col: number, row: number) => {
      clearAutoClose(node.id);
      const { cols, rows, cellW, cellH } = gridMetrics;
      const base = getShapeBaseSpan(node.shape);
      const bw = Math.min(cols, base.w);
      const bh = Math.min(rows, base.h);
      const bx = col * (cellW + GAP);
      const by = row * (cellH + GAP);
      const bWidth = bw * cellW + (bw - 1) * GAP;
      const bHeight = bh * cellH + (bh - 1) * GAP;
      triggerShapeRipple(bx, by, bWidth, bHeight, node.shape);
      setExpandedIds((prev) => prev.filter((item) => item !== node.id));
    },
    [clearAutoClose, gridMetrics, triggerShapeRipple]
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
          halfW: width / 2 + (interactionMode === 'push' ? cellW * 0.38 : 0),
          halfH: height / 2 + (interactionMode === 'push' ? cellH * 0.38 : 0),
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
      pushedByExpanded: boolean;
    }[] = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const key = `${c}-${r}`;
        if (baseOccupied.has(key)) continue;

        const rnd = hash01(c, r);
        const baseScale = randomSizes ? Number((0.44 + rnd * 0.56).toFixed(2)) : 1;

        const homeX = c * (cellW + GAP);
        const homeY = r * (cellH + GAP);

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
          swayDur: `${3.6 + Math.floor(rnd * 5) * 0.45}s`,
          swayDelay: `${-(rnd * 4.5).toFixed(2)}s`,
          pushedByExpanded: false,
        });
      }
    }

    if (expandedIds.length > 0) {
      const expandedOnly = solidRects.filter((r) => r.isExpanded);

      if (interactionMode === 'absorb') {
        // Agar.io Absorb Mode: nearby cubes get pulled inward into the expanding box and shrink to 0
        for (const cube of cubes) {
          const ccx = cube.x + cellW / 2;
          const ccy = cube.y + cellH / 2;

          for (const rect of expandedOnly) {
            const dx = rect.cx - ccx;
            const dy = rect.cy - ccy;
            const insideOrNearX = Math.abs(dx) < rect.halfW + cellW * 0.7;
            const insideOrNearY = Math.abs(dy) < rect.halfH + cellH * 0.7;

            if (insideOrNearX && insideOrNearY) {
              const insideBox = Math.abs(dx) < rect.halfW && Math.abs(dy) < rect.halfH;
              if (insideBox) {
                // Absorbed directly into the expanding shape
                cube.x += dx * 0.68;
                cube.y += dy * 0.68;
                cube.currentScale = 0.05;
                cube.opacity = 0;
                cube.rotDeg = (dx > 0 ? 1 : -1) * 28;
              } else {
                // Pulled slightly toward the perimeter like gravitational feeding
                cube.x += dx * 0.22;
                cube.y += dy * 0.22;
                cube.currentScale = Math.max(0.32, cube.baseScale * 0.75);
                cube.opacity = 0.72;
                cube.rotDeg = (dx * dy > 0 ? 1 : -1) * 10;
              }
            }
          }
        }
      } else {
        // Push Mode: non-overlapping fluid repulsion with screen clamping
        const margin = 4;
        const maxX = Math.max(margin, boxSize.width - cellW - margin);
        const maxY = Math.max(margin, boxSize.height - cellH - margin);

        for (let pass = 0; pass < 7; pass++) {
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
            const rx = (ccx - nearestRect.cx) / nearestRect.halfW;
            const ry = (ccy - nearestRect.cy) / nearestRect.halfH;
            const influence = Math.max(
              0,
              1 - bestDist / (Math.hypot(nearestRect.halfW, nearestRect.halfH) * 1.45)
            );
            cube.rotDeg = Math.max(-26, Math.min(26, rx * ry * 32 * (0.4 + influence)));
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
      rotDeg: cube.rotDeg,
      currentScale: cube.currentScale,
      opacity: cube.opacity,
      swayDur: cube.swayDur,
      swayDelay: cube.swayDelay,
    }));

    return { placedNodes: placed, fluidCubes: finalCubes };
  }, [gridMetrics, expandedIds, boxSize, interactionMode, randomSizes]);

  const openNode = (node: MicroNode, col: number, row: number) => {
    const { cols, rows, cellW, cellH } = gridMetrics;
    const ew = Math.min(cols, node.expandCols);
    const eh = Math.min(rows, node.expandRows);
    const base = getShapeBaseSpan(node.shape);
    const anchorC = Math.round(node.rx * (cols - base.w));
    const anchorR = Math.round(node.ry * (rows - base.h));
    const eCol = Math.max(0, Math.min(cols - ew, anchorC));
    const eRow = Math.max(0, Math.min(rows - eh, anchorR));
    const rawW = ew * cellW + (ew - 1) * GAP;
    const rawH = eh * cellH + (eh - 1) * GAP;
    const padX = Math.min(16, cellW * 0.22);
    const padY = Math.min(16, cellH * 0.22);
    const ex = (eCol || col) * (cellW + GAP) + padX;
    const ey = (eRow || row) * (cellH + GAP) + padY;
    triggerShapeRipple(ex, ey, rawW - padX * 2, rawH - padY * 2, 'rect');
    setExpandedIds((prev) => (prev.includes(node.id) ? prev : [...prev, node.id]));
    scheduleAutoClose(node.id);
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

  const { cellW, cellH, cols, rows } = gridMetrics;

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#050506] text-neutral-100 p-1.5 sm:p-2">
      <LavaBackground />

      {rippleMode === 'lines' && (
        <RippleOverlay latestRipple={latestRipple} speedMultiplier={rippleSpeed} />
      )}

      {/* Bottom Controls: Border, Ripple Mode + Speed, Push/Absorb, Random Sizes */}
      {!gameMode && (
        <div className="fixed bottom-3 inset-x-0 z-50 px-3 flex justify-center pointer-events-none">
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 p-1.5 px-3 rounded-2xl sm:rounded-full bg-[#0a090b]/90 backdrop-blur-xl border border-neutral-800/90 shadow-2xl">
            {/* Border Mode */}
            <div className="flex items-center gap-1">
              {(['pulse', 'stealth'] as ShimmerMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setShimmerMode(mode)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-mono capitalize transition-all ${
                    shimmerMode === mode
                      ? 'bg-[#ff4d4d] text-white font-semibold'
                      : 'text-neutral-400 hover:text-white hover:bg-neutral-800/70'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            <div className="w-px h-4 bg-neutral-800 hidden sm:block" />

            {/* Ripple Mode + Speed */}
            <div className="flex items-center gap-1.5">
              {(['lines', 'cubes'] as RippleMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setRippleMode(mode)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-mono capitalize transition-all ${
                    rippleMode === mode
                      ? 'bg-[#ff4d4d]/20 text-[#ff4d4d] border border-[#ff4d4d]/40 font-semibold'
                      : 'text-neutral-400 hover:text-white hover:bg-neutral-800/70 border border-transparent'
                  }`}
                >
                  {mode}
                </button>
              ))}
              <input
                type="range"
                min="0.15"
                max="1.5"
                step="0.05"
                value={rippleSpeed}
                onChange={(e) => setRippleSpeed(parseFloat(e.target.value))}
                className="w-16 accent-[#ff4d4d] cursor-pointer"
                title="Ripple speed"
              />
              <span className="w-8 font-mono text-[10px] text-neutral-300">
                {rippleSpeed.toFixed(2)}x
              </span>
            </div>

            <div className="w-px h-4 bg-neutral-800 hidden sm:block" />

            {/* Push vs Agar.io Absorb */}
            <div className="flex items-center gap-1">
              {(['push', 'absorb'] as BoxInteractionMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setInteractionMode(mode)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-mono capitalize transition-all ${
                    interactionMode === mode
                      ? 'bg-neutral-100 text-neutral-950 font-semibold'
                      : 'text-neutral-400 hover:text-white hover:bg-neutral-800/70'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            <div className="w-px h-4 bg-neutral-800 hidden sm:block" />

            {/* Random Cube Sizes Toggle */}
            <button
              type="button"
              onClick={() => setRandomSizes((v) => !v)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-mono transition-all ${
                randomSizes
                  ? 'bg-[#ff4d4d]/20 text-[#ff4d4d] border border-[#ff4d4d]/40 font-semibold'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-800/70 border border-transparent'
              }`}
            >
              {randomSizes ? 'Random Sizes' : 'Uniform'}
            </button>
          </div>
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
                  transform: `translate3d(${cube.dx.toFixed(1)}px, ${cube.dy.toFixed(1)}px, 0) rotate(${cube.rotDeg.toFixed(1)}deg) scale(${cube.currentScale.toFixed(3)})`,
                }}
                className="absolute z-10 will-change-transform transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
              >
                <div
                  ref={(el) => {
                    if (el) cubeInnerRefs.current.set(cube.key, el);
                    else cubeInnerRefs.current.delete(cube.key);
                  }}
                  data-hx={cube.homeX}
                  data-hy={cube.homeY}
                  style={
                    {
                      '--sway-dur': cube.swayDur,
                      '--sway-delay': cube.swayDelay,
                    } as React.CSSProperties
                  }
                  className="w-full h-full border rounded-[4px] animate-cube-sway transition-colors duration-150 bg-gradient-to-br from-[#160c0e]/85 via-[#0c0a0c]/85 to-[#070607]/90 border-[#281518]/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.025)]"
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
                    className="absolute z-20 pointer-events-none transition-[left,top,width,height] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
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
                          onClick={() => openNode(node, col, row)}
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
                      openNode(node, col, row);
                    }
                  }}
                  className={`absolute contain-layout transition-[left,top,width,height] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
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
                              closeNode(node, col, row);
                            }}
                            className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
                            aria-label={`Collapse ${node.label}`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="my-1.5 min-h-0 flex-1 flex items-center">
                          {node.kind === 'clock' ? (
                            <LiveClockReadout />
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
