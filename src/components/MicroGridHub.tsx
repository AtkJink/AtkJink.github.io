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

export function MicroGridHub() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [gridDims, setGridDims] = useState({ cols: 18, rows: 10 });
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [statusIdx, setStatusIdx] = useState(0);
  const [now, setNow] = useState(() => new Date());

  // Lights Out game mode
  const [gameMode, setGameMode] = useState(false);
  const [litCells, setLitCells] = useState<Set<string>>(() => new Set());

  // Measure viewport so small cubes (~62px) fill edge-to-edge cleanly
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateDims = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const targetSize = w < 640 ? 54 : 62;
      const cols = Math.max(6, Math.floor(w / targetSize));
      const rows = Math.max(8, Math.floor(h / targetSize));
      setGridDims({ cols, rows });
    };

    updateDims();
    const observer = new ResizeObserver(updateDims);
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

  // Compute stagnant anchor positions for all clickable nodes, and fill every remaining cell with blank cubes
  const { placedNodes, fillerCells } = useMemo(() => {
    const { cols, rows } = gridDims;
    const occupied = new Set<string>();
    const placed: PlacedNode[] = [];

    for (const node of MICRO_NODES) {
      const isExpanded = expandedIds.includes(node.id);
      const base = getShapeBaseSpan(node.shape);
      const w = isExpanded ? Math.min(cols, node.expandCols) : Math.min(cols, base.w);
      const h = isExpanded ? Math.min(rows, node.expandRows) : Math.min(rows, base.h);

      // Anchor stays fixed at its relative coordinate; clamp only so it never clips off the right/bottom edge
      const anchorC = Math.round(node.rx * (cols - base.w));
      const anchorR = Math.round(node.ry * (rows - base.h));
      const col = Math.max(0, Math.min(cols - w, anchorC));
      const row = Math.max(0, Math.min(rows - h, anchorR));

      const offsets = getShapeOccupiedOffsets(node.shape, isExpanded, w, h);
      for (const [dx, dy] of offsets) {
        occupied.add(`${col + dx}-${row + dy}`);
      }

      placed.push({ node, col, row, w, h, isExpanded });
    }

    const fillers: { col: number; row: number; key: string }[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const key = `${c}-${r}`;
        if (!occupied.has(key)) {
          fillers.push({ col: c, row: r, key });
        }
      }
    }

    return { placedNodes: placed, fillerCells: fillers };
  }, [gridDims, expandedIds]);

  const openNode = (id: string) => {
    setExpandedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const closeNode = (id: string) => {
    setExpandedIds((prev) => prev.filter((item) => item !== id));
  };

  const startLightsOut = () => {
    const { cols, rows } = gridDims;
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
    const { cols, rows } = gridDims;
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

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#050506] text-neutral-100 p-1.5 sm:p-2">
      {/* Optional Collapse All Pill when multiple are open */}
      {!gameMode && expandedIds.length > 1 && (
        <div className="fixed bottom-4 right-4 z-40">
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
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 px-4 py-1.5 rounded-full bg-[#0b0b0d]/95 backdrop-blur-md border border-[#ff4d4d]/40 text-xs shadow-xl">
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

      {/* Edge-to-Edge Micro-Grid */}
      <div
        ref={containerRef}
        onMouseMove={handleMouseMove}
        style={
          {
            '--mx': '-999px',
            '--my': '-999px',
            gridTemplateColumns: `repeat(${gridDims.cols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${gridDims.rows}, minmax(0, 1fr))`,
          } as React.CSSProperties
        }
        className="relative w-full h-full grid gap-1"
      >
        {/* Cursor Proximity Coral Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
          style={{
            background:
              'radial-gradient(240px circle at var(--mx) var(--my), rgba(255, 77, 77, 0.14), transparent 70%)',
          }}
        />

        {gameMode ? (
          Array.from({ length: gridDims.cols * gridDims.rows }, (_, idx) => {
            const c = idx % gridDims.cols;
            const r = Math.floor(idx / gridDims.cols);
            const isLit = litCells.has(`${c}-${r}`);
            return (
              <button
                key={`g-${idx}`}
                type="button"
                onClick={() => handleGameClick(c, r)}
                className={`relative z-10 border transition-all duration-150 ${
                  isLit
                    ? 'bg-[#ff4d4d]/25 border-[#ff4d4d] shadow-[0_0_15px_rgba(255,77,77,0.3)] scale-[0.96]'
                    : 'bg-[#0b0b0d] border-[#15151a] hover:border-neutral-700'
                }`}
              />
            );
          })
        ) : (
          <>
            {/* Blank Filler Cubes (dynamically fill around stagnant & expanded nodes) */}
            {fillerCells.map((cell) => (
              <div
                key={`f-${cell.key}`}
                style={{
                  gridColumn: `${cell.col + 1} / span 1`,
                  gridRow: `${cell.row + 1} / span 1`,
                }}
                className="relative z-10 border bg-[#0b0b0d] border-[#141418] transition-colors duration-300"
              />
            ))}

            {/* Stagnant Clickable Shapes (1x1, 2x1, 1x2, 2x2, L-shapes) */}
            {placedNodes.map(({ node, col, row, w, h, isExpanded }) => {
              const isLShape = !isExpanded && (node.shape === 'L-bl' || node.shape === 'L-br');
              const isHovered = hoveredId === node.id;

              // L-shape at rest uses a transparent 2x2 wrapper with pointer-events-none so the open corner remains a real filler cube
              if (isLShape) {
                const isBL = node.shape === 'L-bl';
                return (
                  <div
                    key={node.id}
                    style={{
                      gridColumn: `${col + 1} / span 2`,
                      gridRow: `${row + 1} / span 2`,
                    }}
                    className="relative z-20 pointer-events-none grid grid-cols-2 grid-rows-2 gap-1"
                  >
                    {/* Top arm */}
                    <div
                      onMouseEnter={() => setHoveredId(node.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      onClick={() => openNode(node.id)}
                      style={{ gridColumn: isBL ? 1 : 2, gridRow: 1 }}
                      className={`pointer-events-auto cursor-pointer border border-b-0 flex items-center justify-center transition-colors ${
                        isHovered
                          ? 'bg-[#181113] border-[#ff4d4d]'
                          : 'bg-[#111114] border-neutral-800/90'
                      }`}
                    >
                      <NodeIcon
                        name={node.iconName}
                        className={`w-4 h-4 transition-colors ${
                          isHovered ? 'text-[#ff4d4d]' : 'text-neutral-300'
                        }`}
                      />
                    </div>

                    {/* Bottom full bar */}
                    <div
                      onMouseEnter={() => setHoveredId(node.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      onClick={() => openNode(node.id)}
                      style={{ gridColumn: '1 / span 2', gridRow: 2 }}
                      className={`pointer-events-auto cursor-pointer border flex items-center justify-between px-2.5 transition-colors ${
                        isHovered
                          ? 'bg-[#181113] border-[#ff4d4d]'
                          : 'bg-[#111114] border-neutral-800/90'
                      }`}
                    >
                      <span className="font-mono text-[10px] tracking-wider text-neutral-300">
                        {node.shortCode}
                      </span>
                      <span className="w-1.5 h-1.5 rounded-full bg-[#ff4d4d]/75" />
                    </div>

                    {/* Hover Label */}
                    {isHovered && (
                      <div className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded-md bg-[#ff4d4d] text-white font-mono text-[10px] font-semibold shadow-lg z-40">
                        {node.label}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <div
                  key={node.id}
                  style={{
                    gridColumn: `${col + 1} / span ${w}`,
                    gridRow: `${row + 1} / span ${h}`,
                  }}
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => {
                    if (!isExpanded) openNode(node.id);
                  }}
                  className={`relative border transition-all duration-200 ${
                    isExpanded
                      ? 'z-30 bg-[#141113] border-[#ff4d4d] p-3.5 sm:p-4 flex flex-col justify-between shadow-[0_0_30px_rgba(255,77,77,0.18)]'
                      : 'z-20 bg-[#111114] border-neutral-800/90 hover:border-[#ff4d4d] hover:bg-[#181113] flex items-center justify-center cursor-pointer active:scale-[0.97]'
                  }`}
                >
                  {!isExpanded ? (
                    <>
                      <div className="flex flex-col items-center justify-center gap-1 p-1 text-center">
                        <NodeIcon
                          name={node.iconName}
                          className={`w-4 h-4 transition-colors ${
                            isHovered ? 'text-[#ff4d4d]' : 'text-neutral-300'
                          }`}
                        />
                        <span className="font-mono text-[9px] tracking-wider text-neutral-400">
                          {node.shape === '2x2' ? node.label : node.shortCode}
                        </span>
                      </div>

                      <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#ff4d4d]/75" />

                      {/* Hover Label */}
                      {isHovered && (
                        <div className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded-md bg-[#ff4d4d] text-white font-mono text-[10px] font-semibold shadow-lg z-40">
                          {node.label}
                        </div>
                      )}
                    </>
                  ) : (
                    /* Expanded Bento Card View */
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="p-1.5 rounded-lg bg-[#ff4d4d]/15 text-[#ff4d4d] border border-[#ff4d4d]/30 shrink-0">
                            <NodeIcon name={node.iconName} className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <h2 className="font-display text-sm sm:text-base font-bold text-white truncate">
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
                          className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition-colors"
                          aria-label={`Collapse ${node.label}`}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="my-2">
                        {node.kind === 'clock' ? (
                          <div>
                            <p className="font-mono text-xl sm:text-2xl font-bold text-white">
                              {timeStr}
                            </p>
                            <p className="font-mono text-[11px] text-neutral-400">{dateStr}</p>
                          </div>
                        ) : (
                          <p className="text-xs text-neutral-300 leading-relaxed line-clamp-3">
                            {node.description}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {node.kind === 'status' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setStatusIdx((prev) => (prev + 1) % STATUS_CYCLE.length);
                            }}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold bg-[#ff4d4d] text-white hover:opacity-90"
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
                            className="px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold bg-[#ff4d4d] text-white hover:opacity-90"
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
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-mono bg-neutral-800 hover:bg-neutral-700 text-neutral-200 transition-colors"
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
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-[11px] font-mono font-semibold bg-[#ff4d4d] text-white hover:opacity-90 transition-opacity"
                          >
                            <span>Open Link</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </>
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
