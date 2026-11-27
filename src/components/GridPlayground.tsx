import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Code2,
  Compass,
  FolderGit2,
  Gamepad2,
  Mail,
  MessageSquare,
  Music,
  Play,
  RotateCcw,
  Sparkles,
  ArrowUpRight,
} from 'lucide-react';
import {
  GRID_COLS,
  GRID_ROWS,
  TILES,
  type GridTileItem,
  type PresetConfig,
} from '../data/gridPresets';

interface GridPlaygroundProps {
  preset: PresetConfig;
}

const STATUS_CYCLE = [
  'Designing v2',
  'Building cool stuff',
  'Listening to music',
  'AFK / Gaming',
];

const TONE_BADGE: Record<GridTileItem['tone'], string> = {
  amber: 'text-amber-400 bg-amber-500/15 border-amber-500/30',
  coral: 'text-rose-400 bg-rose-500/15 border-rose-500/30',
  sage: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30',
  sky: 'text-sky-400 bg-sky-500/15 border-sky-500/30',
  rose: 'text-pink-400 bg-pink-500/15 border-pink-500/30',
  sand: 'text-orange-300 bg-orange-400/15 border-orange-400/30',
};

function TileIcon({ name, className }: { name?: GridTileItem['iconName']; className?: string }) {
  switch (name) {
    case 'github':
      return <Code2 className={className} />;
    case 'youtube':
      return <Play className={className} />;
    case 'discord':
      return <MessageSquare className={className} />;
    case 'music':
      return <Music className={className} />;
    case 'gamepad':
      return <Gamepad2 className={className} />;
    case 'folder':
      return <FolderGit2 className={className} />;
    case 'mail':
      return <Mail className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'sparkles':
    default:
      return <Sparkles className={className} />;
  }
}

function colLetter(col: number): string {
  return String.fromCharCode(64 + col);
}

export function GridPlayground({ preset }: GridPlaygroundProps) {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [statusIdx, setStatusIdx] = useState(0);
  const [rippleOrigin, setRippleOrigin] = useState<{ col: number; row: number; key: number } | null>(null);

  // Easter egg: Lights Out game state on the 8x5 grid
  const [gameMode, setGameMode] = useState(false);
  const [litCells, setLitCells] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const occupiedCells = useMemo(() => {
    const map = new Map<string, GridTileItem>();
    for (const tile of TILES) {
      for (let r = tile.rowStart; r < tile.rowStart + tile.rowSpan; r++) {
        for (let c = tile.colStart; c < tile.colStart + tile.colSpan; c++) {
          map.set(`${c}-${r}`, tile);
        }
      }
    }
    return map;
  }, []);

  const emptyCells = useMemo(() => {
    const cells: { col: number; row: number; id: string }[] = [];
    for (let r = 1; r <= GRID_ROWS; r++) {
      for (let c = 1; c <= GRID_COLS; c++) {
        const key = `${c}-${r}`;
        if (!occupiedCells.has(key)) {
          cells.push({ col: c, row: r, id: key });
        }
      }
    }
    return cells;
  }, [occupiedCells]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = boardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const triggerRipple = (col: number, row: number) => {
    setRippleOrigin({ col, row, key: Date.now() });
  };

  const startLightsOut = () => {
    const initial = new Set<string>();
    // Seed a solvable pattern by simulating 6 random clicks
    const toggleAt = (set: Set<string>, c: number, r: number) => {
      const neighbors = [
        [c, r],
        [c - 1, r],
        [c + 1, r],
        [c, r - 1],
        [c, r + 1],
      ];
      for (const [nc, nr] of neighbors) {
        if (nc >= 1 && nc <= GRID_COLS && nr >= 1 && nr <= GRID_ROWS) {
          const k = `${nc}-${nr}`;
          if (set.has(k)) set.delete(k);
          else set.add(k);
        }
      }
    };
    for (let i = 0; i < 6; i++) {
      toggleAt(
        initial,
        Math.floor(Math.random() * GRID_COLS) + 1,
        Math.floor(Math.random() * GRID_ROWS) + 1
      );
    }
    setLitCells(initial);
    setGameMode(true);
  };

  const handleGameCellClick = (c: number, r: number) => {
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
        if (nc >= 1 && nc <= GRID_COLS && nr >= 1 && nr <= GRID_ROWS) {
          const k = `${nc}-${nr}`;
          if (next.has(k)) next.delete(k);
          else next.add(k);
        }
      }
      return next;
    });
  };

  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

  return (
    <div className="w-full flex flex-col items-center justify-center px-4 py-8 sm:py-12">
      {/* Game Mode Banner */}
      {gameMode && (
        <div className="mb-4 flex items-center gap-3 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-xs">
          <span className="font-mono text-amber-400 font-semibold">
            LIGHTS OUT ({litCells.size} lit)
          </span>
          <span className="text-neutral-400">Turn off all tiles to win</span>
          <button
            type="button"
            onClick={startLightsOut}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white"
          >
            <RotateCcw className="w-3 h-3" /> Reset
          </button>
          <button
            type="button"
            onClick={() => setGameMode(false)}
            className="px-2 py-0.5 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-300"
          >
            Exit Game
          </button>
        </div>
      )}

      {/* Interactive Grid Board */}
      <div
        ref={boardRef}
        onMouseMove={handleMouseMove}
        style={
          {
            '--mx': '-999px',
            '--my': '-999px',
          } as React.CSSProperties
        }
        className={`relative overflow-hidden ${preset.boardClass}`}
      >
        {/* Cursor proximity radial flashlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
          style={{
            background: `radial-gradient(280px circle at var(--mx) var(--my), rgba(${preset.glowRgb}, 0.14), transparent 70%)`,
          }}
        />

        {/* Desktop 8x5 Grid / Mobile Responsive Grid */}
        {gameMode ? (
          <div className="relative z-10 grid grid-cols-4 sm:grid-cols-8 gap-1.5 sm:gap-2">
            {Array.from({ length: GRID_ROWS }, (_, rIdx) =>
              Array.from({ length: GRID_COLS }, (_, cIdx) => {
                const c = cIdx + 1;
                const r = rIdx + 1;
                const key = `${c}-${r}`;
                const isLit = litCells.has(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleGameCellClick(c, r)}
                    className={`aspect-square border transition-all duration-200 flex items-center justify-center font-mono text-[10px] ${
                      isLit
                        ? 'bg-amber-400/25 border-amber-400 text-amber-200 shadow-[0_0_20px_rgba(245,158,11,0.35)] scale-[0.98]'
                        : `${preset.emptyTileClass} text-neutral-600 hover:border-white/20`
                    }`}
                  >
                    {colLetter(c)}
                    {r}
                  </button>
                );
              })
            )}
          </div>
        ) : (
          <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 lg:grid-rows-5 gap-1.5 sm:gap-2">
            {/* Empty background tiles (visible on desktop lg+) */}
            {emptyCells.map((cell) => {
              const dist = rippleOrigin
                ? Math.hypot(cell.col - rippleOrigin.col, cell.row - rippleOrigin.row)
                : 99;
              const isRippling = rippleOrigin && dist > 0 && dist <= 2.6;
              return (
                <div
                  key={`${cell.id}-${isRippling ? rippleOrigin.key : 'idle'}`}
                  style={{
                    gridColumnStart: cell.col,
                    gridRowStart: cell.row,
                    animationDelay: isRippling ? `${Math.round(dist * 65)}ms` : undefined,
                  }}
                  className={`hidden lg:flex aspect-square border transition-colors duration-300 relative items-end justify-end p-2 ${preset.emptyTileClass} ${
                    isRippling ? 'animate-pulse border-white/25' : ''
                  }`}
                >
                  {preset.showCoordinates && (
                    <span className="font-mono text-[9px] text-slate-600/70 select-none">
                      {colLetter(cell.col)}
                      {cell.row}
                    </span>
                  )}
                </div>
              );
            })}

            {/* Interactive Tiles */}
            {TILES.map((tile) => {
              const posStyle = {
                '--c-start': tile.colStart,
                '--c-span': tile.colSpan,
                '--r-start': tile.rowStart,
                '--r-span': tile.rowSpan,
              } as React.CSSProperties;

              if (tile.kind === 'hero') {
                return (
                  <div
                    key={tile.id}
                    style={posStyle}
                    className={`grid-tile-pos border p-5 flex flex-col justify-between transition-all duration-200 ${preset.activeTileClass}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] uppercase tracking-widest opacity-60">
                        {preset.showCoordinates ? tile.coord : 'HUB // V2'}
                      </span>
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: preset.accentColor }}
                      />
                    </div>
                    <div>
                      <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
                        {tile.label}
                      </h1>
                      <p className="mt-2 text-xs sm:text-sm opacity-70 leading-relaxed">
                        {tile.subtitle}
                      </p>
                    </div>
                  </div>
                );
              }

              if (tile.kind === 'clock') {
                return (
                  <div
                    key={tile.id}
                    style={posStyle}
                    onClick={() => triggerRipple(tile.colStart, tile.rowStart)}
                    className={`grid-tile-pos border p-4 flex items-center justify-between cursor-pointer transition-all duration-200 ${preset.activeTileClass}`}
                  >
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider opacity-50">
                        {dateStr}
                      </p>
                      <p className="font-mono text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">
                        {timeStr}
                      </p>
                    </div>
                    {preset.showCoordinates && (
                      <span className="font-mono text-[10px] opacity-40 self-start">
                        {tile.coord}
                      </span>
                    )}
                  </div>
                );
              }

              if (tile.kind === 'status') {
                return (
                  <button
                    key={tile.id}
                    type="button"
                    style={posStyle}
                    onClick={() => {
                      setStatusIdx((prev) => (prev + 1) % STATUS_CYCLE.length);
                      triggerRipple(tile.colStart, tile.rowStart);
                    }}
                    className={`grid-tile-pos aspect-square border p-3.5 flex flex-col justify-between text-left transition-all duration-200 cursor-pointer ${preset.activeTileClass}`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className={`p-1.5 rounded-lg border ${TONE_BADGE[tile.tone]}`}>
                        <TileIcon name={tile.iconName} className="w-3.5 h-3.5" />
                      </span>
                      <span className="font-mono text-[9px] opacity-40">TAP</span>
                    </div>
                    <div>
                      <p className="font-mono text-[10px] opacity-50">{tile.label}</p>
                      <p className="text-xs font-semibold truncate mt-0.5">
                        {STATUS_CYCLE[statusIdx]}
                      </p>
                    </div>
                  </button>
                );
              }

              if (tile.kind === 'game') {
                return (
                  <button
                    key={tile.id}
                    type="button"
                    style={posStyle}
                    onClick={startLightsOut}
                    className={`grid-tile-pos aspect-square border p-3.5 flex flex-col justify-between text-left transition-all duration-200 cursor-pointer group ${preset.activeTileClass}`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className={`p-1.5 rounded-lg border ${TONE_BADGE[tile.tone]}`}>
                        <TileIcon name={tile.iconName} className="w-3.5 h-3.5" />
                      </span>
                      <span className="font-mono text-[9px] opacity-50 group-hover:opacity-100">
                        PLAY
                      </span>
                    </div>
                    <div>
                      <p className="text-xs font-semibold">{tile.label}</p>
                      <p className="text-[11px] opacity-55">{tile.subtitle}</p>
                    </div>
                  </button>
                );
              }

              // Standard link tile (1x1 or 2x1)
              const isWide = tile.colSpan > 1;
              return (
                <a
                  key={tile.id}
                  href={tile.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={posStyle}
                  onClick={() => triggerRipple(tile.colStart, tile.rowStart)}
                  className={`grid-tile-pos group ${
                    isWide ? '' : 'aspect-square'
                  } border p-3.5 flex flex-col justify-between transition-all duration-200 ${preset.activeTileClass}`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`p-1.5 rounded-lg border transition-colors ${
                        preset.revealOnHover
                          ? 'text-neutral-300 bg-neutral-800/70 border-neutral-700 group-hover:text-[#ff4d4d] group-hover:border-[#ff4d4d]/50 group-hover:bg-[#ff4d4d]/10'
                          : TONE_BADGE[tile.tone]
                      }`}
                    >
                      <TileIcon name={tile.iconName} className="w-4 h-4" />
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-80 group-hover:translate-x-0 transition-all" />
                  </div>

                  <div
                    className={
                      preset.revealOnHover
                        ? 'opacity-40 group-hover:opacity-100 transition-opacity'
                        : ''
                    }
                  >
                    <p className="text-xs sm:text-sm font-semibold truncate">{tile.label}</p>
                    {tile.subtitle && (
                      <p className="text-[11px] opacity-55 truncate">{tile.subtitle}</p>
                    )}
                  </div>
                </a>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
