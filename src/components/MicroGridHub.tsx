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
} from 'lucide-react';
import {
  getShapeBaseSpan,
  getShapeOccupiedOffsets,
  MICRO_NODES,
  type MicroNode,
} from '../data/microGridData';
import { LavaBackground } from './LavaBackground';

const STATUS_CYCLE = [
  'Designing v2',
  'Building cool stuff',
  'Listening to music',
  'AFK / Gaming',
];

const RIPPLE_SPEED = 0.65;
const GAP = 5;
const AUTO_CLOSE_MS = 5000;
const POSITIONS_STORAGE_KEY = 'atkjink_hub_positions';

/** Isolated clock so 1-second ticks never re-render the grid */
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

interface CachedCubeRef {
  el: HTMLDivElement;
  cx: number;
  cy: number;
}

interface DragSession {
  node: MicroNode;
  startX: number;
  startY: number;
  origCol: number;
  origRow: number;
  spanW: number;
  spanH: number;
  isExpanded: boolean;
  dx: number;
  dy: number;
  moved: boolean;
}

export function MicroGridHub() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const autoCloseTimersRef = useRef<Map<string, number>>(new Map());
  const cubeInnerRefs = useRef<Map<string, CachedCubeRef>>(new Map());
  const activeWaveKeysRef = useRef<Set<string>>(new Set());
  const suppressedHoverIdsRef = useRef<Set<string>>(new Set());
  const cubeWavesRef = useRef<CubeWave[]>([]);
  const cubeWaveRafRef = useRef<number>(0);
  const dragSessionRef = useRef<DragSession | null>(null);
  const justDraggedRef = useRef<boolean>(false);
  const placedNodesRef = useRef<PlacedNode[]>([]);

  const [boxSize, setBoxSize] = useState({ width: 1200, height: 720 });
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [hoverToOpen, setHoverToOpen] = useState(true);
  const [dragState, setDragState] = useState<{ id: string; dx: number; dy: number } | null>(null);
  const [statusIdx, setStatusIdx] = useState(0);

  // User-dragged resting positions persisted in localStorage
  const [customPositions, setCustomPositions] = useState<Record<string, { col: number; row: number }>>(
    () => {
      try {
        const raw = localStorage.getItem(POSITIONS_STORAGE_KEY);
        return raw ? JSON.parse(raw) : {};
      } catch {
        return {};
      }
    }
  );

  // Lights Out game mode
  const [gameMode, setGameMode] = useState(false);
  const [litCells, setLitCells] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    try {
      localStorage.setItem(POSITIONS_STORAGE_KEY, JSON.stringify(customPositions));
    } catch {
      // Ignore storage errors
    }
  }, [customPositions]);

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

  const gridMetrics = useMemo(() => {
    const target = boxSize.width < 640 ? 54 : 62;
    const cols = Math.max(6, Math.floor((boxSize.width + GAP) / (target + GAP)));
    const rows = Math.max(8, Math.floor((boxSize.height + GAP) / (target + GAP)));
    const cellW = (boxSize.width - GAP * (cols - 1)) / cols;
    const cellH = (boxSize.height - GAP * (rows - 1)) / rows;
    return { cols, rows, cellW, cellH };
  }, [boxSize]);

  // 60fps wave loop that only mutates cubes inside the wavefront
  const startCubeWaveLoop = useCallback(() => {
    if (cubeWaveRafRef.current) return;

    const tick = (t: number) => {
      const active = cubeWavesRef.current.filter((w) => t - w.startTime < w.duration);
      cubeWavesRef.current = active;

      const prevActiveKeys = activeWaveKeysRef.current;
      const nextActiveKeys = new Set<string>();

      cubeInnerRefs.current.forEach((item, key) => {
        let boost = 0;
        for (const w of active) {
          const progress = Math.max(0, Math.min(1, (t - w.startTime) / w.duration));
          const waveR = (1 - Math.pow(1 - progress, 2)) * w.maxRadius;
          const dist = Math.hypot(item.cx - w.cx, item.cy - w.cy);
          const band = 72;
          const diff = Math.abs(dist - waveR);
          if (diff < band) {
            const fadeOut = Math.pow(1 - progress, 1.8);
            const strength = (1 - diff / band) * fadeOut;
            if (strength > boost) boost = strength;
          }
        }

        if (boost > 0.015) {
          const s = 1 + boost * 0.16;
          item.el.style.transform = `scale(${s.toFixed(3)})`;
          item.el.style.borderColor = `rgba(255, 77, 77, ${(0.15 + boost * 0.7).toFixed(2)})`;
          item.el.style.backgroundColor = `rgba(55, 16, 22, ${(boost * 0.85).toFixed(2)})`;
          nextActiveKeys.add(key);
        } else if (prevActiveKeys.has(key)) {
          item.el.style.transform = '';
          item.el.style.borderColor = '';
          item.el.style.backgroundColor = '';
        }
      });

      activeWaveKeysRef.current = nextActiveKeys;

      if (active.length > 0) {
        cubeWaveRafRef.current = requestAnimationFrame(tick);
      } else {
        cubeWaveRafRef.current = 0;
      }
    };

    cubeWaveRafRef.current = requestAnimationFrame(tick);
  }, []);

  const triggerCubeRipple = useCallback(
    (x: number, y: number, width: number, height: number) => {
      cubeWavesRef.current.push({
        cx: x + width / 2,
        cy: y + height / 2,
        startTime: performance.now(),
        duration: 1350 / RIPPLE_SPEED,
        maxRadius: Math.max(boxSize.width, boxSize.height) * 0.55,
      });
      startCubeWaveLoop();
    },
    [boxSize.width, boxSize.height, startCubeWaveLoop]
  );

  const closeNode = useCallback(
    (node: MicroNode, col: number, row: number, suppressRehover = false) => {
      clearAutoClose(node.id);
      if (suppressRehover) {
        suppressedHoverIdsRef.current.add(node.id);
      }
      const { cols, rows, cellW, cellH } = gridMetrics;
      const base = getShapeBaseSpan(node.shape);
      const bw = Math.min(cols, base.w);
      const bh = Math.min(rows, base.h);
      const bx = col * (cellW + GAP);
      const by = row * (cellH + GAP);
      const bWidth = bw * cellW + (bw - 1) * GAP;
      const bHeight = bh * cellH + (bh - 1) * GAP;
      triggerCubeRipple(bx, by, bWidth, bHeight);
      setExpandedIds((prev) => prev.filter((item) => item !== node.id));
    },
    [clearAutoClose, gridMetrics, triggerCubeRipple]
  );

  const scheduleAutoClose = useCallback(
    (node: MicroNode, col: number, row: number) => {
      clearAutoClose(node.id);
      const timer = window.setTimeout(() => {
        closeNode(node, col, row);
      }, AUTO_CLOSE_MS);
      autoCloseTimersRef.current.set(node.id, timer);
    },
    [clearAutoClose, closeNode]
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

  // Global pointer listeners: smooth 60fps follow while holding, snap & overlap-check on drop
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session) return;

      const dxPx = e.clientX - session.startX;
      const dyPx = e.clientY - session.startY;
      if (!session.moved && Math.hypot(dxPx, dyPx) < 6) return;

      session.moved = true;
      session.dx = dxPx;
      session.dy = dyPx;
      setDragState({ id: session.node.id, dx: dxPx, dy: dyPx });
    };

    const onPointerUp = () => {
      const session = dragSessionRef.current;
      if (!session) return;

      if (session.moved) {
        const { cols, rows, cellW, cellH } = gridMetrics;
        const dCol = Math.round(session.dx / (cellW + GAP));
        const dRow = Math.round(session.dy / (cellH + GAP));
        const targetCol = Math.max(0, Math.min(cols - session.spanW, session.origCol + dCol));
        const targetRow = Math.max(0, Math.min(rows - session.spanH, session.origRow + dRow));

        // Build set of cells occupied by all OTHER boxes
        const otherCells = new Set<string>();
        for (const p of placedNodesRef.current) {
          if (p.node.id === session.node.id) continue;
          const offs = getShapeOccupiedOffsets(p.node.shape, p.isExpanded, p.w, p.h);
          for (const [ox, oy] of offs) {
            otherCells.add(`${p.col + ox}-${p.row + oy}`);
          }
        }

        const myOffs = getShapeOccupiedOffsets(
          session.node.shape,
          session.isExpanded,
          session.spanW,
          session.spanH
        );
        const fitsAt = (c: number, r: number) => {
          if (c < 0 || r < 0 || c + session.spanW > cols || r + session.spanH > rows) return false;
          for (const [ox, oy] of myOffs) {
            if (otherCells.has(`${c + ox}-${r + oy}`)) return false;
          }
          return true;
        };

        let dropCol: number | null = fitsAt(targetCol, targetRow) ? targetCol : null;
        let dropRow: number | null = dropCol !== null ? targetRow : null;

        // If overlapping another box, find nearest non-overlapping cell
        if (dropCol === null) {
          for (let rad = 1; rad <= 6 && dropCol === null; rad++) {
            for (let dr = -rad; dr <= rad && dropCol === null; dr++) {
              for (let dc = -rad; dc <= rad && dropCol === null; dc++) {
                if (Math.abs(dr) !== rad && Math.abs(dc) !== rad) continue;
                const cc = targetCol + dc;
                const rr = targetRow + dr;
                if (fitsAt(cc, rr)) {
                  dropCol = cc;
                  dropRow = rr;
                }
              }
            }
          }
        }

        if (dropCol !== null && dropRow !== null) {
          setCustomPositions((prev) => ({
            ...prev,
            [session.node.id]: { col: dropCol, row: dropRow },
          }));
        }

        justDraggedRef.current = true;
        window.setTimeout(() => {
          justDraggedRef.current = false;
        }, 60);
      }

      dragSessionRef.current = null;
      setDragState(null);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [gridMetrics]);

  const startDrag = (
    e: React.PointerEvent,
    node: MicroNode,
    col: number,
    row: number,
    w: number,
    h: number,
    isExpanded: boolean
  ) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('a, button') && isExpanded) return;
    dragSessionRef.current = {
      node,
      startX: e.clientX,
      startY: e.clientY,
      origCol: col,
      origRow: row,
      spanW: w,
      spanH: h,
      isExpanded,
      dx: 0,
      dy: 0,
      moved: false,
    };
  };

  // Compute resting positions, then push non-overlapping boxes away from opened boxes
  const { placedNodes, fluidCubes } = useMemo(() => {
    const { cols, rows, cellW, cellH } = gridMetrics;

    const placed: PlacedNode[] = MICRO_NODES.map((node) => {
      const isExpanded = expandedIds.includes(node.id);
      const base = getShapeBaseSpan(node.shape);
      const w = isExpanded ? Math.min(cols, node.expandCols) : Math.min(cols, base.w);
      const h = isExpanded ? Math.min(rows, node.expandRows) : Math.min(rows, base.h);

      const saved = customPositions[node.id];
      const anchorC = saved ? saved.col : Math.round(node.rx * (cols - base.w));
      const anchorR = saved ? saved.row : Math.round(node.ry * (rows - base.h));
      const col = Math.max(0, Math.min(cols - w, anchorC));
      const row = Math.max(0, Math.min(rows - h, anchorR));

      return { node, col, row, w, h, isExpanded };
    });

    // Push other boxes away when any box is open (returns cleanly when all close)
    if (expandedIds.length > 0) {
      for (let pass = 0; pass < 6; pass++) {
        for (let i = 0; i < placed.length; i++) {
          const a = placed[i];
          for (let j = i + 1; j < placed.length; j++) {
            const b = placed[j];
            if (!a.isExpanded && !b.isExpanded) continue;

            const overlapX = Math.min(a.col + a.w, b.col + b.w) - Math.max(a.col, b.col);
            const overlapY = Math.min(a.row + a.h, b.row + b.h) - Math.max(a.row, b.row);

            if (overlapX > 0 && overlapY > 0) {
              const aCenterX = a.col + a.w / 2;
              const aCenterY = a.row + a.h / 2;
              const bCenterX = b.col + b.w / 2;
              const bCenterY = b.row + b.h / 2;

              // Prefer pushing the unexpanded box; if both expanded, push both equally
              const pushA = !a.isExpanded ? 1 : b.isExpanded ? 0.5 : 0;
              const pushB = !b.isExpanded ? 1 : a.isExpanded ? 0.5 : 0;

              if (overlapX <= overlapY) {
                const dir = bCenterX >= aCenterX ? 1 : -1;
                a.col = Math.max(0, Math.min(cols - a.w, a.col - dir * Math.ceil(overlapX * pushA)));
                b.col = Math.max(0, Math.min(cols - b.w, b.col + dir * Math.ceil(overlapX * pushB)));
              } else {
                const dir = bCenterY >= aCenterY ? 1 : -1;
                a.row = Math.max(0, Math.min(rows - a.h, a.row - dir * Math.ceil(overlapY * pushA)));
                b.row = Math.max(0, Math.min(rows - b.h, b.row + dir * Math.ceil(overlapY * pushB)));
              }
            }
          }
        }
      }
    }

    placedNodesRef.current = placed;

    // Reserve occupied cells from the final placed positions (except a currently dragged piece,
    // whose vacated cells fill back in as it moves away, while its live carried position absorbs cubes below it)
    const occupiedCells = new Set<string>();
    const absorbRects: {
      cx: number;
      cy: number;
      halfW: number;
      halfH: number;
    }[] = [];

    for (const p of placed) {
      const isBeingDragged = dragState?.id === p.node.id;
      const offsets = getShapeOccupiedOffsets(p.node.shape, p.isExpanded, p.w, p.h);

      if (!isBeingDragged) {
        for (const [dx, dy] of offsets) {
          occupiedCells.add(`${p.col + dx}-${p.row + dy}`);
        }
      } else if (dragState) {
        for (const [dx, dy] of offsets) {
          const cx = (p.col + dx) * (cellW + GAP) + cellW / 2 + dragState.dx;
          const cy = (p.row + dy) * (cellH + GAP) + cellH / 2 + dragState.dy;
          absorbRects.push({
            cx,
            cy,
            halfW: cellW * 0.62,
            halfH: cellH * 0.62,
          });
        }
      }

      if (p.isExpanded && !isBeingDragged) {
        const left = p.col * (cellW + GAP);
        const top = p.row * (cellH + GAP);
        const width = p.w * cellW + (p.w - 1) * GAP;
        const height = p.h * cellH + (p.h - 1) * GAP;
        absorbRects.push({
          cx: left + width / 2,
          cy: top + height / 2,
          halfW: width / 2,
          halfH: height / 2,
        });
      }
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
    }[] = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const key = `${c}-${r}`;
        if (occupiedCells.has(key)) continue;

        const rnd = hash01(c, r);
        const baseScale = Number((0.44 + rnd * 0.56).toFixed(2));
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
        });
      }
    }

    if (absorbRects.length > 0) {
      for (const cube of cubes) {
        const ccx = cube.x + cellW / 2;
        const ccy = cube.y + cellH / 2;

        for (const rect of absorbRects) {
          const dx = rect.cx - ccx;
          const dy = rect.cy - ccy;
          if (Math.abs(dx) < rect.halfW && Math.abs(dy) < rect.halfH) {
            cube.x += dx * 0.68;
            cube.y += dy * 0.68;
            cube.currentScale = 0.05;
            cube.opacity = 0;
            cube.rotDeg = (dx > 0 ? 1 : -1) * 28;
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
  }, [gridMetrics, expandedIds, customPositions, dragState]);

  const openNode = (node: MicroNode, col: number, row: number) => {
    if (dragState || justDraggedRef.current) return;
    const { cols, rows, cellW, cellH } = gridMetrics;
    const ew = Math.min(cols, node.expandCols);
    const eh = Math.min(rows, node.expandRows);
    const eCol = Math.max(0, Math.min(cols - ew, col));
    const eRow = Math.max(0, Math.min(rows - eh, row));
    const rawW = ew * cellW + (ew - 1) * GAP;
    const rawH = eh * cellH + (eh - 1) * GAP;
    const padX = Math.min(16, cellW * 0.22);
    const padY = Math.min(16, cellH * 0.22);
    const ex = eCol * (cellW + GAP) + padX;
    const ey = eRow * (cellH + GAP) + padY;
    triggerCubeRipple(ex, ey, rawW - padX * 2, rawH - padY * 2);
    setExpandedIds((prev) => (prev.includes(node.id) ? prev : [...prev, node.id]));
    scheduleAutoClose(node, eCol, eRow);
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

  const { cellW, cellH, cols, rows } = gridMetrics;
  const hasCustomPositions = Object.keys(customPositions).length > 0;

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#050506] text-neutral-100 p-1.5 sm:p-2 select-none">
      <LavaBackground />

      {/* Bottom Toggle: Hover-to-Open vs Click-to-Open + Reset Layout */}
      {!gameMode && (
        <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1 p-1 rounded-full bg-[#0a090b]/90 backdrop-blur-xl border border-neutral-800/90 shadow-2xl">
          <button
            type="button"
            onClick={() => setHoverToOpen((v) => !v)}
            className={`px-3 py-1 rounded-full text-[11px] font-mono transition-all ${
              hoverToOpen
                ? 'bg-[#ff4d4d] text-white font-semibold shadow-sm'
                : 'text-neutral-300 hover:text-white hover:bg-neutral-800/70'
            }`}
          >
            {hoverToOpen ? 'Open: Hover' : 'Open: Click'}
          </button>

          {hasCustomPositions && (
            <button
              type="button"
              onClick={() => setCustomPositions({})}
              className="px-2.5 py-1 rounded-full text-[11px] font-mono text-neutral-400 hover:text-white hover:bg-neutral-800/70 transition-colors"
              title="Reset dragged pieces to default positions"
            >
              Reset Layout
            </button>
          )}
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
                className="absolute z-10 transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
              >
                <div
                  ref={(el) => {
                    if (el) {
                      cubeInnerRefs.current.set(cube.key, {
                        el,
                        cx: cube.homeX + cellW / 2,
                        cy: cube.homeY + cellH / 2,
                      });
                    } else {
                      cubeInnerRefs.current.delete(cube.key);
                    }
                  }}
                  style={
                    {
                      '--sway-dur': cube.swayDur,
                      '--sway-delay': cube.swayDelay,
                    } as React.CSSProperties
                  }
                  className="w-full h-full border rounded-[4px] animate-cube-sway bg-[#0d090b]/88 border-[#261418]/80"
                />
              </div>
            ))}

            {/* Morphing & Draggable Clickable Shapes */}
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
              const isDragging = dragState?.id === node.id;
              const dragTransform = isDragging
                ? `translate3d(${dragState.dx}px, ${dragState.dy}px, 0)`
                : undefined;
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
                        transform: dragTransform,
                        '--sway-dur': swayDur,
                        '--sway-delay': swayDelay,
                      } as React.CSSProperties
                    }
                    className={`group absolute pointer-events-none ${
                      isDragging
                        ? 'z-50 transition-none'
                        : 'z-20 transition-[left,top,width,height] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]'
                    }`}
                  >
                    <div className="w-full h-full relative animate-cube-sway">
                      <svg
                        viewBox={`0 0 ${bw} ${bh}`}
                        className="w-full h-full overflow-visible"
                      >
                        <defs>
                          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#261013" />
                            <stop offset="100%" stopColor="#100c0e" />
                          </linearGradient>
                        </defs>
                        <path
                          d={d}
                          onPointerDown={(e) => startDrag(e, node, col, row, w, h, false)}
                          onMouseEnter={() => {
                            if (hoverToOpen && !suppressedHoverIdsRef.current.has(node.id)) {
                              openNode(node, col, row);
                            }
                          }}
                          onMouseLeave={() => {
                            suppressedHoverIdsRef.current.delete(node.id);
                          }}
                          onClick={() => {
                            if (justDraggedRef.current) return;
                            if (!hoverToOpen) openNode(node, col, row);
                          }}
                          className={`pointer-events-auto cursor-grab active:cursor-grabbing stroke-[#991b1b] transition-colors duration-200 ${
                            hoverToOpen ? '' : 'group-hover:stroke-[#ff4d4d]'
                          }`}
                          fill={`url(#${gradId})`}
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
                            className={`w-4 h-4 text-neutral-200 transition-colors ${
                              hoverToOpen ? '' : 'group-hover:text-[#ff4d4d]'
                            }`}
                          />
                          <span className="font-mono text-[10px] tracking-wider text-neutral-300">
                            {node.shortCode}
                          </span>
                        </div>
                        <span className="w-1.5 h-1.5 rounded-full bg-[#ff4d4d]" />
                      </div>

                      {!hoverToOpen && !isDragging && (
                        <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-0.5 rounded-md bg-[#ff4d4d] text-white font-mono text-[10px] font-semibold shadow-lg z-40">
                          {node.label}
                        </div>
                      )}
                    </div>
                  </div>
                );
              }

              const isDirectOneByOne = node.shape === '1x1';

              if (isDirectOneByOne) {
                const hoverText =
                  node.kind === 'status' ? `${node.label}: ${STATUS_CYCLE[statusIdx]}` : node.label;

                const innerCube = (
                  <div className="w-full h-full animate-cube-sway">
                    <div className="w-full h-full rounded-[4px] border overflow-hidden transition-colors duration-200 bg-gradient-to-br from-[#251013] via-[#140d10] to-[#0e0b0d] group-hover:from-[#361318] group-hover:to-[#160c0f] border-[#7f1d1d] shimmer-pulse group-hover:border-[#ff4d4d] flex items-center justify-center">
                      <div className="flex flex-col items-center justify-center gap-1 p-1 text-center">
                        <NodeIcon
                          name={node.iconName}
                          className="w-4 h-4 text-neutral-200 group-hover:text-[#ff4d4d] transition-colors"
                        />
                        <span className="font-mono text-[9px] tracking-wider text-neutral-400">
                          {node.shortCode}
                        </span>
                      </div>
                      <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#ff4d4d]/85" />
                    </div>
                  </div>
                );

                const commonStyle = {
                  left,
                  top,
                  width,
                  height,
                  transform: dragTransform,
                  '--sway-dur': swayDur,
                  '--sway-delay': swayDelay,
                } as React.CSSProperties;

                if (node.kind === 'link' && node.url) {
                  return (
                    <a
                      key={node.id}
                      href={node.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      draggable={false}
                      style={commonStyle}
                      onPointerDown={(e) => startDrag(e, node, col, row, w, h, false)}
                      onClick={(e) => {
                        if (justDraggedRef.current) {
                          e.preventDefault();
                          return;
                        }
                        triggerCubeRipple(left, top, width, height);
                      }}
                      className={`group absolute cursor-grab active:cursor-grabbing ${
                        isDragging
                          ? 'z-50 transition-none'
                          : 'z-20 transition-[left,top] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
                      }`}
                    >
                      {innerCube}
                      {!isDragging && (
                        <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-0.5 rounded-md bg-[#ff4d4d] text-white font-mono text-[10px] font-semibold shadow-lg z-40">
                          {hoverText}
                        </div>
                      )}
                    </a>
                  );
                }

                return (
                  <button
                    key={node.id}
                    type="button"
                    style={commonStyle}
                    onPointerDown={(e) => startDrag(e, node, col, row, w, h, false)}
                    onClick={() => {
                      if (justDraggedRef.current) return;
                      triggerCubeRipple(left, top, width, height);
                      if (node.kind === 'status') {
                        setStatusIdx((prev) => (prev + 1) % STATUS_CYCLE.length);
                      } else if (node.kind === 'game') {
                        startLightsOut();
                      }
                    }}
                    className={`group absolute cursor-grab active:cursor-grabbing text-left ${
                      isDragging
                        ? 'z-50 transition-none'
                        : 'z-20 transition-[left,top] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
                    }`}
                  >
                    {innerCube}
                    {!isDragging && (
                      <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-0.5 rounded-md bg-[#ff4d4d] text-white font-mono text-[10px] font-semibold shadow-lg z-40">
                        {hoverText}
                      </div>
                    )}
                  </button>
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
                      transform: dragTransform,
                      '--sway-dur': swayDur,
                      '--sway-delay': swayDelay,
                    } as React.CSSProperties
                  }
                  onPointerDown={(e) => startDrag(e, node, col, row, w, h, isExpanded)}
                  onMouseEnter={() => {
                    if (isExpanded) {
                      clearAutoClose(node.id);
                    } else if (hoverToOpen && !suppressedHoverIdsRef.current.has(node.id)) {
                      openNode(node, col, row);
                    }
                  }}
                  onMouseLeave={() => {
                    suppressedHoverIdsRef.current.delete(node.id);
                    if (isExpanded) scheduleAutoClose(node, col, row);
                  }}
                  onClick={() => {
                    if (justDraggedRef.current) return;
                    if (isExpanded) {
                      closeNode(node, col, row, true);
                    } else if (!hoverToOpen) {
                      openNode(node, col, row);
                    }
                  }}
                  className={`group absolute contain-layout ${
                    isDragging
                      ? 'z-50 cursor-grabbing transition-none'
                      : `transition-[left,top,width,height] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isExpanded ? 'z-30 cursor-grab' : 'z-20 cursor-grab'
                        }`
                  }`}
                >
                  <div className={`w-full h-full ${isExpanded ? '' : 'animate-cube-sway'}`}>
                    <div
                      className={`w-full h-full rounded-[4px] border overflow-hidden transition-colors duration-200 ${
                        isExpanded
                          ? 'bg-gradient-to-br from-[#2a1014] via-[#150c0f] to-[#0b090b] border-[#ff4d4d] p-3 sm:p-3.5 flex flex-col justify-between shadow-[0_0_25px_rgba(255,77,77,0.18)]'
                          : `bg-gradient-to-br from-[#251013] via-[#140d10] to-[#0e0b0d] border-[#7f1d1d] shimmer-pulse ${
                              hoverToOpen
                                ? ''
                                : 'group-hover:from-[#361318] group-hover:to-[#160c0f] group-hover:border-[#ff4d4d]'
                            } flex items-center justify-center`
                      }`}
                    >
                      {!isExpanded ? (
                        <>
                          <div className="flex flex-col items-center justify-center gap-1 p-1 text-center">
                            <NodeIcon
                              name={node.iconName}
                              className={`w-4 h-4 text-neutral-200 transition-colors ${
                                hoverToOpen ? '' : 'group-hover:text-[#ff4d4d]'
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
                  </div>

                  {!isExpanded && !hoverToOpen && !isDragging && (
                    <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-0.5 rounded-md bg-[#ff4d4d] text-white font-mono text-[10px] font-semibold shadow-lg z-40">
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
