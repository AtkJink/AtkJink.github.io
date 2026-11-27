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
  Search,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { MICRO_NODES, type MicroNode } from '../data/microGridData';
import type { FeatureFlags } from './FeatureToggleBar';

interface MicroGridHubProps {
  features: FeatureFlags;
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

function playTactileClick(pitch = 520) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.045);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.055);
  } catch {
    // Ignore audio errors
  }
}

export function MicroGridHub({ features }: MicroGridHubProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  const [gridDims, setGridDims] = useState({ cols: 16, rows: 10 });
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusIdx, setStatusIdx] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [pulseCell, setPulseCell] = useState<number | null>(null);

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
      const cols = Math.max(5, Math.floor(w / targetSize));
      const rows = Math.max(7, Math.floor(h / targetSize));
      setGridDims({ cols, rows });
    };

    updateDims();
    const observer = new ResizeObserver(updateDims);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Live clock
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Subtle ambient pulse on random empty cube
  useEffect(() => {
    if (!features.ambientPulse || gameMode) {
      setPulseCell(null);
      return;
    }
    const interval = setInterval(() => {
      const total = gridDims.cols * gridDims.rows;
      setPulseCell(Math.floor(Math.random() * total));
    }, 1800);
    return () => clearInterval(interval);
  }, [features.ambientPulse, gameMode, gridDims]);

  // '/' shortcut for quick search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (expandedId) setExpandedId(null);
        if (searchQuery) setSearchQuery('');
      } else if (
        e.key === '/' &&
        features.quickSearch &&
        document.activeElement?.tagName !== 'INPUT'
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expandedId, searchQuery, features.quickSearch]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!features.cursorGlow) return;
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  // Map each MicroNode to a unique linear cell index on the current viewport grid
  const nodeCellMap = useMemo(() => {
    const { cols, rows } = gridDims;
    const used = new Set<number>();
    const map = new Map<number, MicroNode>();

    for (const node of MICRO_NODES) {
      let c = Math.min(cols - 1, Math.max(0, Math.round(node.rx * (cols - 1))));
      let r = Math.min(rows - 1, Math.max(0, Math.round(node.ry * (rows - 1))));
      let idx = r * cols + c;

      // Avoid collisions on smaller screens
      while (used.has(idx) && used.size < cols * rows) {
        idx = (idx + 1) % (cols * rows);
      }
      used.add(idx);
      map.set(idx, node);
    }
    return map;
  }, [gridDims]);

  // Calculate how many empty 1x1 filler cells to render so the grid stays full
  const expandedNode = MICRO_NODES.find((n) => n.id === expandedId) ?? null;
  const extraSpanCells = expandedNode
    ? Math.min(gridDims.cols, expandedNode.expandCols) *
        Math.min(gridDims.rows - 1, expandedNode.expandRows) -
      1
    : 0;
  const totalCells = Math.max(0, gridDims.cols * gridDims.rows - extraSpanCells);

  const normalizedQuery = features.quickSearch ? searchQuery.trim().toLowerCase() : '';

  const startLightsOut = () => {
    if (features.tactileSound) playTactileClick(620);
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
    setExpandedId(null);
    setGameMode(true);
  };

  const handleGameClick = (c: number, r: number) => {
    if (features.tactileSound) playTactileClick(460);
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
      {/* Optional Quick Search Overlay */}
      {features.quickSearch && !gameMode && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-40 w-[min(90vw,300px)]">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter cubes ( / )..."
              className="w-full pl-8 pr-8 py-1.5 rounded-xl bg-[#0b0b0d]/90 backdrop-blur-md border border-neutral-800 text-xs text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-[#ff4d4d]/70"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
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
            gridAutoFlow: 'dense',
          } as React.CSSProperties
        }
        className="relative w-full h-full grid gap-1"
      >
        {/* Cursor Proximity Glow */}
        {features.cursorGlow && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
            style={{
              background:
                'radial-gradient(240px circle at var(--mx) var(--my), rgba(255, 77, 77, 0.14), transparent 70%)',
            }}
          />
        )}

        {gameMode
          ? Array.from({ length: gridDims.cols * gridDims.rows }, (_, idx) => {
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
          : Array.from({ length: totalCells }, (_, idx) => {
              const node = nodeCellMap.get(idx);

              if (!node) {
                const isPulsing = features.ambientPulse && pulseCell === idx;
                return (
                  <div
                    key={`empty-${idx}`}
                    onClick={() => {
                      if (expandedId) setExpandedId(null);
                    }}
                    className={`relative z-10 border transition-colors duration-700 ${
                      isPulsing
                        ? 'bg-[#160d0e] border-[#ff4d4d]/40'
                        : 'bg-[#0b0b0d] border-[#141418]'
                    }`}
                  />
                );
              }

              const isExpanded = expandedId === node.id;
              const isDimmed =
                normalizedQuery.length > 0 &&
                !node.label.toLowerCase().includes(normalizedQuery) &&
                !node.subtitle.toLowerCase().includes(normalizedQuery) &&
                !node.description.toLowerCase().includes(normalizedQuery);

              const spanCols = isExpanded ? Math.min(gridDims.cols, node.expandCols) : 1;
              const spanRows = isExpanded ? Math.min(gridDims.rows - 1, node.expandRows) : 1;

              return (
                <div
                  key={node.id}
                  style={{
                    gridColumn: `span ${spanCols} / span ${spanCols}`,
                    gridRow: `span ${spanRows} / span ${spanRows}`,
                  }}
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className={`relative z-10 border transition-all duration-200 ${
                    isExpanded
                      ? 'z-20 bg-[#141113] border-[#ff4d4d] p-3.5 sm:p-4 flex flex-col justify-between shadow-[0_0_30px_rgba(255,77,77,0.16)]'
                      : `bg-[#111114] border-neutral-800/90 hover:border-[#ff4d4d] hover:bg-[#181113] flex items-center justify-center cursor-pointer active:scale-95 ${
                          isDimmed ? 'opacity-20' : 'opacity-100'
                        }`
                  }`}
                  onClick={() => {
                    if (!isExpanded) {
                      if (features.tactileSound) playTactileClick(560);
                      setExpandedId(node.id);
                    }
                  }}
                >
                  {!isExpanded ? (
                    <>
                      {/* Compact Micro-Cube View */}
                      <div className="flex flex-col items-center justify-center gap-0.5 text-neutral-300 group-hover:text-[#ff4d4d]">
                        <NodeIcon
                          name={node.iconName}
                          className={`w-4 h-4 transition-colors ${
                            hoveredId === node.id ? 'text-[#ff4d4d]' : 'text-neutral-300'
                          }`}
                        />
                        <span className="font-mono text-[9px] tracking-wider opacity-60">
                          {node.shortCode}
                        </span>
                      </div>

                      {/* Tiny coral dot indicator */}
                      <span className="absolute top-1.5 right-1.5 w-1 h-1 rounded-full bg-[#ff4d4d]/70" />

                      {/* Optional Hover Label Tooltip */}
                      {features.hoverLabels && hoveredId === node.id && (
                        <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-0.5 rounded-md bg-[#ff4d4d] text-white font-mono text-[10px] font-semibold shadow-lg z-30">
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
                            if (features.tactileSound) playTactileClick(380);
                            setExpandedId(null);
                          }}
                          className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition-colors"
                          aria-label="Collapse cube"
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

                      {/* Sub-links or Action Button */}
                      <div className="flex flex-wrap items-center gap-2">
                        {node.kind === 'status' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (features.tactileSound) playTactileClick(580);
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
      </div>
    </div>
  );
}
