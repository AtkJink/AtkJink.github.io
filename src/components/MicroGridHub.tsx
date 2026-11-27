import { useEffect, useMemo, useRef, useState } from 'react';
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

const GAP = 5;

export function MicroGridHub() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [boxSize, setBoxSize] = useState({ width: 1200, height: 720 });
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [statusIdx, setStatusIdx] = useState(0);
  const [now, setNow] = useState(() => new Date());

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
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && expandedIds.length > 0) {
        setExpandedIds([]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expandedIds]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  // Compute exact cell dimensions for smooth absolute morphing
  const gridMetrics = useMemo(() => {
    const target = boxSize.width < 640 ? 54 : 62;
    const cols = Math.max(6, Math.floor((boxSize.width + GAP) / (target + GAP)));
    const rows = Math.max(8, Math.floor((boxSize.height + GAP) / (target + GAP)));
    const cellW = (boxSize.width - GAP * (cols - 1)) / cols;
    const cellH = (boxSize.height - GAP * (rows - 1)) / rows;
    return { cols, rows, cellW, cellH };
  }, [boxSize]);

  // Compute stagnant anchor positions & filler cells with half-square breathing gap around expanded cards
  const { placedNodes, fillerCells } = useMemo(() => {
    const { cols, rows } = gridMetrics;
    const occupied = new Set<string>();
    const expandedBoxes: { minC: number; maxC: number; minR: number; maxR: number }[] = [];
    const placed: PlacedNode[] = [];

    for (const node of MICRO_NODES) {
      const isExpanded = expandedIds.includes(node.id);
      const base = getShapeBaseSpan(node.shape);
      const w = isExpanded ? Math.min(cols, node.expandCols) : Math.min(cols, base.w);
      const h = isExpanded ? Math.min(rows, node.expandRows) : Math.min(rows, base.h);

      const anchorC = Math.round(node.rx * (cols - base.w));
      const anchorR = Math.round(node.ry * (rows - base.h));
      const col = Math.max(0, Math.min(cols - w, anchorC));
      const row = Math.max(0, Math.min(rows - h, anchorR));

      const offsets = getShapeOccupiedOffsets(node.shape, isExpanded, w, h);
      for (const [dx, dy] of offsets) {
        occupied.add(`${col + dx}-${row + dy}`);
      }

      if (isExpanded) {
        expandedBoxes.push({
          minC: col,
          maxC: col + w - 1,
          minR: row,
          maxR: row + h - 1,
        });
      }

      placed.push({ node, col, row, w, h, isExpanded });
    }

    const fillers: {
      col: number;
      row: number;
      key: string;
      pushX: number;
      pushY: number;
      swayDur: string;
      swayDelay: string;
    }[] = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const key = `${c}-${r}`;
        if (occupied.has(key)) continue;

        // Calculate half-square push away from any adjacent expanded card
        let pushX = 0;
        let pushY = 0;
        for (const box of expandedBoxes) {
          const nearCols = c >= box.minC - 1 && c <= box.maxC + 1;
          const nearRows = r >= box.minR - 1 && r <= box.maxR + 1;
          if (nearCols && nearRows) {
            if (c === box.minC - 1) pushX = -0.35;
            else if (c === box.maxC + 1) pushX = 0.35;
            if (r === box.minR - 1) pushY = -0.35;
            else if (r === box.maxR + 1) pushY = 0.35;
          }
        }

        // Deterministic organic sway timing per cell
        const seed = (c * 31 + r * 17) % 19;
        fillers.push({
          col: c,
          row: r,
          key,
          pushX,
          pushY,
          swayDur: `${3.8 + (seed % 5) * 0.45}s`,
          swayDelay: `${-(seed * 0.35).toFixed(2)}s`,
        });
      }
    }

    return { placedNodes: placed, fillerCells: fillers };
  }, [gridMetrics, expandedIds]);

  const openNode = (id: string) => {
    setExpandedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const closeNode = (id: string) => {
    setExpandedIds((prev) => prev.filter((item) => item !== id));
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
      {/* Subtle ambient background vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(circle at 18% 20%, rgba(255, 77, 77, 0.06), transparent 45%), radial-gradient(circle at 82% 80%, rgba(255, 77, 77, 0.05), transparent 45%)',
        }}
      />

      {/* Collapse All Pill when multiple are open */}
      {!gameMode && expandedIds.length > 1 && (
        <div className="fixed bottom-4 right-4 z-50">
          <button
            type="button"
            onClick={() => setExpandedIds([])}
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

      {/* Absolute-Positioned Morphing Canvas */}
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
        {/* Cursor Proximity Coral Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
          style={{
            background:
              'radial-gradient(250px circle at var(--mx) var(--my), rgba(255, 77, 77, 0.16), transparent 70%)',
          }}
        />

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
                      : 'bg-[#0b0b0d] border-[#15151a] hover:border-neutral-700'
                  }`}
                />
              );
            })}
          </div>
        ) : (
          <>
            {/* Blank Filler Cubes with subtle individual sway & half-square push around open boxes */}
            {fillerCells.map((cell) => {
              const left = cell.col * (cellW + GAP) + cell.pushX * (cellW * 0.45);
              const top = cell.row * (cellH + GAP) + cell.pushY * (cellH * 0.45);
              const isPushed = cell.pushX !== 0 || cell.pushY !== 0;

              return (
                <div
                  key={`f-${cell.key}`}
                  style={
                    {
                      left,
                      top,
                      width: cellW,
                      height: cellH,
                      '--sway-dur': cell.swayDur,
                      '--sway-delay': cell.swayDelay,
                    } as React.CSSProperties
                  }
                  className="absolute z-10 transition-[left,top,opacity] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)]"
                >
                  <div
                    className={`w-full h-full border rounded-[3px] animate-cube-sway transition-colors duration-300 ${
                      isPushed ? 'opacity-45 scale-90' : 'opacity-100'
                    } bg-gradient-to-b from-[#0e0e11] to-[#09090b] border-[#16161b] shadow-[inset_0_1px_0_rgba(255,255,255,0.02)]`}
                  />
                </div>
              );
            })}

            {/* Morphing Clickable Shapes (1x1, 2x1, 1x2, 2x2, and seamless L-shapes) */}
            {placedNodes.map(({ node, col, row, w, h, isExpanded }, idx) => {
              const rawLeft = col * (cellW + GAP);
              const rawTop = row * (cellH + GAP);
              const rawWidth = w * cellW + (w - 1) * GAP;
              const rawHeight = h * cellH + (h - 1) * GAP;

              // Leave half-square breathing gap around expanded Bento card
              const padX = isExpanded ? Math.min(18, cellW * 0.25) : 0;
              const padY = isExpanded ? Math.min(18, cellH * 0.25) : 0;
              const left = rawLeft + padX;
              const top = rawTop + padY;
              const width = rawWidth - padX * 2;
              const height = rawHeight - padY * 2;

              const isLShape = !isExpanded && (node.shape === 'L-bl' || node.shape === 'L-br');
              const isHovered = hoveredId === node.id;
              const swayDur = `${4.0 + (idx % 4) * 0.5}s`;
              const swayDelay = `${-(idx * 0.45).toFixed(2)}s`;

              // Seamless joined L-shape rendered via SVG path
              if (isLShape) {
                const isBL = node.shape === 'L-bl';
                const bw = rawWidth;
                const bh = rawHeight;
                const cutX = cellW + GAP * 0.5;
                const cutY = cellH + GAP * 0.5;

                // Continuous L polygon path
                const d = isBL
                  ? `M 1 1 H ${cellW} V ${cutY} H ${bw - 1} V ${bh - 1} H 1 Z`
                  : `M ${cutX} 1 H ${bw - 1} V ${bh - 1} H 1 V ${cutY} H ${cutX} Z`;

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
                    className="absolute z-20 pointer-events-none transition-[left,top,width,height] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  >
                    <div className="w-full h-full relative animate-cube-sway">
                      <svg
                        viewBox={`0 0 ${bw} ${bh}`}
                        className="w-full h-full overflow-visible drop-shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                      >
                        <path
                          d={d}
                          onMouseEnter={() => setHoveredId(node.id)}
                          onMouseLeave={() => setHoveredId(null)}
                          onClick={() => openNode(node.id)}
                          className="pointer-events-auto cursor-pointer transition-all duration-200"
                          fill={isHovered ? '#1a1214' : '#121216'}
                          stroke={isHovered ? '#ff4d4d' : '#2a2a32'}
                          strokeWidth="1.5"
                          strokeLinejoin="round"
                        />
                      </svg>

                      {/* Icon & ShortCode placed cleanly inside the bottom bar of the L */}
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
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => {
                    if (!isExpanded) openNode(node.id);
                  }}
                  className={`absolute transition-[left,top,width,height,border-color,box-shadow,background-color] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isExpanded ? 'z-30' : 'z-20 cursor-pointer'
                  }`}
                >
                  <div
                    className={`w-full h-full rounded-[4px] border overflow-hidden transition-all duration-200 ${
                      isExpanded
                        ? 'bg-gradient-to-br from-[#171214] to-[#0f0d0f] border-[#ff4d4d] p-3 sm:p-3.5 flex flex-col justify-between shadow-[0_0_35px_rgba(255,77,77,0.22)]'
                        : `animate-cube-sway bg-gradient-to-b from-[#17171c] to-[#101014] border-neutral-700/70 hover:border-[#ff4d4d] hover:from-[#1f1315] hover:to-[#140e10] flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_6px_16px_rgba(0,0,0,0.4)]`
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
                      /* Expanded Bento Card View (compact, overflow-safe) */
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

                  {/* Hover Label */}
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
