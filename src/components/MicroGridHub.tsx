import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Clock,
  Compass,
  Copy,
  Cpu,
  Gamepad2,
  GripHorizontal,
  Image,
  Music,
  Palette,
  Play,
  Settings,
  Sparkles,
  Tv,
  User,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import {
  getShapeBaseSpan,
  getShapeOccupiedOffsets,
  MICRO_NODES,
  SUB_HUBS,
  type MicroNode,
  type SubHubId,
} from '../data/microGridData';
import { LavaBackground } from './LavaBackground';

type DragFxMode = 'ghost' | 'halo' | 'tilt';
type SubHubTriggerMode = 'bar' | 'hold' | 'double-tap' | 'instant';
type GridDensityMode = 'compact' | 'default' | 'large';
type AccentPresetId = 'crimson' | 'cyan' | 'emerald' | 'violet' | 'amber';

export interface HubSettings {
  dragFx: DragFxMode;
  subHubTrigger: SubHubTriggerMode;
  portalLabel: string;
  showSubLinks: boolean;
  autoCloseMs: number;
  lockLayout: boolean;
  cubeSway: boolean;
  cubeShimmer: boolean;
  showTooltips: boolean;
  lavaBackdrop: boolean;
  gridDensity: GridDensityMode;
  clock24h: boolean;
  clockSeconds: boolean;
  accentColor: AccentPresetId;
}

const HUB_SETTINGS_KEY = 'atkjink_hub_settings';

const DEFAULT_HUB_SETTINGS: HubSettings = {
  dragFx: 'ghost',
  subHubTrigger: 'bar',
  portalLabel: 'Enter Hub',
  showSubLinks: true,
  autoCloseMs: 5000,
  lockLayout: false,
  cubeSway: true,
  cubeShimmer: true,
  showTooltips: true,
  lavaBackdrop: true,
  gridDensity: 'default',
  clock24h: false,
  clockSeconds: true,
  accentColor: 'crimson',
};

function loadHubSettings(): HubSettings {
  try {
    const raw = localStorage.getItem(HUB_SETTINGS_KEY);
    if (!raw) return DEFAULT_HUB_SETTINGS;
    return { ...DEFAULT_HUB_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_HUB_SETTINGS;
  }
}

function saveHubSettings(settings: HubSettings) {
  try {
    localStorage.setItem(HUB_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

const DRAG_FX_OPTIONS: { id: DragFxMode; label: string }[] = [
  { id: 'ghost', label: 'Ghost' },
  { id: 'halo', label: 'Halo' },
  { id: 'tilt', label: 'Tilt' },
];

const TRIGGER_MODE_OPTIONS: { id: SubHubTriggerMode; label: string; hint: string }[] = [
  { id: 'bar', label: 'Portal Bar', hint: 'Full-width CTA bar inside expanded cards' },
  { id: 'hold', label: 'Hold Warp', hint: 'Press & hold button for 450ms to enter' },
  { id: 'double-tap', label: 'Double-Tap', hint: 'Double-click any tile to warp directly' },
  { id: 'instant', label: 'Instant', hint: 'Single-click collapsed tiles to warp immediately' },
];

const PORTAL_LABEL_OPTIONS = ['Enter Hub', 'Launch', 'Explore', 'Dive In'];

const AUTO_CLOSE_OPTIONS = [
  { value: 0, label: 'Off' },
  { value: 3000, label: '3s' },
  { value: 5000, label: '5s' },
  { value: 10000, label: '10s' },
];

const DENSITY_OPTIONS: { id: GridDensityMode; label: string; desktop: number; mobile: number }[] = [
  { id: 'compact', label: 'Compact', desktop: 52, mobile: 46 },
  { id: 'default', label: 'Default', desktop: 62, mobile: 54 },
  { id: 'large', label: 'Large', desktop: 74, mobile: 62 },
];

const ACCENT_PRESETS: Record<AccentPresetId, { label: string; hex: string; hueRotate: number }> = {
  crimson: { label: 'Crimson', hex: '#ff4d4d', hueRotate: 0 },
  cyan: { label: 'Cyan', hex: '#06b6d4', hueRotate: 185 },
  emerald: { label: 'Emerald', hex: '#10b981', hueRotate: 155 },
  violet: { label: 'Violet', hex: '#8b5cf6', hueRotate: 265 },
  amber: { label: 'Amber', hex: '#f59e0b', hueRotate: 38 },
};

const RIPPLE_SPEED = 0.65;
const GAP = 5;

function getInitialBoxSize() {
  if (typeof window === 'undefined') return { width: 1200, height: 720 };
  const pad = window.innerWidth < 640 ? 12 : 16;
  return {
    width: Math.max(320, window.innerWidth - pad),
    height: Math.max(320, window.innerHeight - pad),
  };
}
function getPositionsStorageKey(view: 'main' | 'subhub', subHubId?: SubHubId): string {
  if (view === 'subhub' && subHubId) {
    return subHubId === 'workshop' ? 'atkjink_workshop_positions' : `atkjink_subhub_${subHubId}_positions`;
  }
  return 'atkjink_hub_positions';
}

function readStoredPositions(key: string): Record<string, { col: number; row: number }> {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

/** Isolated clock so 1-second ticks never re-render the grid */
function LiveClockReadout({ hour12 = true, showSeconds = true }: { hour12?: boolean; showSeconds?: boolean }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const timeStr = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: showSeconds ? '2-digit' : undefined,
    hour12,
  });
  const dateStr = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

  return (
    <div>
      <p className="font-mono text-lg sm:text-xl font-bold text-white leading-tight">{timeStr}</p>
      <p className="font-mono text-[10px] text-neutral-400">{dateStr}</p>
    </div>
  );
}

/** Tactile hold-to-warp CTA button */
function HoldToWarpButton({
  label,
  shortCode,
  onTrigger,
}: {
  label: string;
  shortCode: string;
  onTrigger: (origin: { x: number; y: number }) => void;
}) {
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number>(0);
  const startRef = useRef<number>(0);
  const triggeredRef = useRef(false);
  const HOLD_MS = 450;

  const cancelHold = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    setProgress(0);
  };

  useEffect(() => cancelHold, []);

  const startHold = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    triggeredRef.current = false;
    startRef.current = performance.now();
    const origin = { x: e.clientX, y: e.clientY };

    const tick = (now: number) => {
      const p = Math.min(1, (now - startRef.current) / HOLD_MS);
      setProgress(p);
      if (p >= 1 && !triggeredRef.current) {
        triggeredRef.current = true;
        cancelHold();
        onTrigger(origin);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  return (
    <button
      type="button"
      onPointerDown={startHold}
      onPointerUp={(e) => {
        e.stopPropagation();
        cancelHold();
      }}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onClick={(e) => e.stopPropagation()}
      className="relative w-full overflow-hidden rounded-lg border border-[#ff4d4d]/60 bg-[#1c0c0f] px-3 py-1.5 text-left transition-colors hover:border-[#ff4d4d] select-none"
    >
      <span
        style={{ width: `${Math.round(progress * 100)}%` }}
        className="pointer-events-none absolute inset-y-0 left-0 bg-[#ff4d4d]/80 transition-none"
      />
      <span className="relative z-10 flex items-center justify-between gap-2 font-mono text-[11px] font-semibold text-white">
        <span>{progress > 0 ? 'Warping...' : `Hold: ${label}`}</span>
        <span className="rounded bg-black/40 px-1.5 py-0.5 text-[9px] text-[#ff4d4d]">/{shortCode}</span>
      </span>
    </button>
  );
}

function NodeIcon({ name, className }: { name: MicroNode['iconName']; className?: string }) {
  switch (name) {
    case 'user':
      return <User className={className} />;
    case 'clock':
      return <Clock className={className} />;
    case 'wrench':
      return <Wrench className={className} />;
    case 'users':
      return <Users className={className} />;
    case 'play':
      return <Play className={className} />;
    case 'gamepad':
      return <Gamepad2 className={className} />;
    case 'tv':
      return <Tv className={className} />;
    case 'music':
      return <Music className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'palette':
      return <Palette className={className} />;
    case 'image':
      return <Image className={className} />;
    case 'cpu':
      return <Cpu className={className} />;
    case 'arrow-left':
      return <ArrowLeft className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'settings':
    default:
      return <Settings className={className} />;
  }
}

function SubHubStageContent({
  subHubId,
  categoryId,
  onNavigate,
  onClose,
}: {
  subHubId: SubHubId;
  categoryId: string;
  onNavigate?: (route: string, origin?: { x: number; y: number }) => void;
  onClose?: () => void;
}) {
  const hub = SUB_HUBS[subHubId];
  const category = hub.categories[categoryId] ?? hub.categories[hub.defaultCategory];
  const [selectedItemId, setSelectedItemId] = useState<string>(category.items[0]?.id ?? '');

  useEffect(() => {
    setSelectedItemId(category.items[0]?.id ?? '');
  }, [category]);

  const activeItem = category.items.find((it) => it.id === selectedItemId) ?? category.items[0];

  return (
    <div className="flex flex-col h-full gap-3">
      {/* Stage Header */}
      <div className="flex items-start justify-between gap-3 shrink-0 border-b border-white/10 pb-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="px-1.5 py-0.5 rounded bg-[#ff4d4d]/15 border border-[#ff4d4d]/40 font-mono text-[10px] font-semibold text-[#ff4d4d]">
              {category.shortCode}
            </span>
            <h2 className="font-display text-base sm:text-lg font-bold text-white truncate">
              {category.title}
            </h2>
          </div>
          <p className="font-mono text-[10px] sm:text-[11px] text-neutral-400 truncate mt-0.5">
            {category.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/[0.04] border border-white/10 font-mono text-[10px] text-neutral-400">
            <GripHorizontal className="w-3 h-3 text-[#ff4d4d]" />
            Drag
          </span>
          {onNavigate && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onNavigate('#/', { x: e.clientX, y: e.clientY });
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-mono bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 hover:border-[#ff4d4d] text-neutral-200 transition-colors"
            >
              <ArrowLeft className="w-3 h-3 text-[#ff4d4d]" />
              <span>Hub</span>
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              aria-label="Minimize showcase"
              className="p-1 rounded-md bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 hover:border-[#ff4d4d] text-neutral-300 hover:text-white transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Featured / Selected Placeholder Preview */}
      {activeItem && (
        <div className="rounded-lg border border-[#ff4d4d]/30 bg-gradient-to-br from-[#1b0d10] via-[#110b0d] to-[#0a090b] p-3 shrink-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#ff4d4d]">
              {activeItem.tag} Â· {activeItem.meta}
            </span>
            <div className="flex items-center gap-2">
              {activeItem.aspect && (
                <span className="font-mono text-[10px] text-neutral-500">{activeItem.aspect}</span>
              )}
              {activeItem.url && (
                <a
                  href={activeItem.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#ff4d4d] text-white font-mono text-[10px] font-semibold hover:opacity-90 transition-opacity"
                >
                  <span>{activeItem.actionLabel ?? 'Visit'}</span>
                  <ArrowUpRight className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
          <h3 className="font-display text-sm font-semibold text-white">{activeItem.title}</h3>
          <p className="text-xs text-neutral-300 mt-1 leading-relaxed">{activeItem.summary}</p>
        </div>
      )}

      {/* Placeholder Gallery Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 min-h-0 flex-1 overflow-y-auto pr-0.5">
        {category.items.map((item) => {
          const isSelected = activeItem?.id === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedItemId(item.id);
              }}
              className={`text-left rounded-lg border p-2.5 transition-all flex flex-col justify-between gap-1.5 ${
                isSelected
                  ? 'border-[#ff4d4d] bg-[#2a1014]/85 shadow-[0_0_16px_rgba(255,77,77,0.16)]'
                  : 'border-white/10 bg-white/[0.03] hover:border-[#ff4d4d]/50 hover:bg-white/[0.06]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold text-white truncate">
                  {item.title}
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#ff4d4d] shrink-0" />
              </div>
              <p className="text-[11px] text-neutral-400 line-clamp-2 leading-snug">
                {item.summary}
              </p>
              <div className="flex items-center justify-between pt-1 border-t border-white/5">
                <span className="font-mono text-[9px] text-neutral-500">{item.tag}</span>
                <span className="font-mono text-[9px] text-[#ff4d4d]">{item.meta}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

const YOUTUBE_VIDEOS = [
  {
    id: 'yt-1',
    channel: 'Main',
    title: 'Channel Trailer / Featured Edit',
    duration: '04:18',
    meta: 'Placeholder Â· 4K60',
    summary: 'Flagship showcase edit highlighting recent projects, games, and visual experiments.',
    url: 'https://youtube.com',
  },
  {
    id: 'yt-2',
    channel: 'Main',
    title: 'Micro-Grid Hub Devlog #01',
    duration: '12:40',
    meta: 'Placeholder Â· Devlog',
    summary: 'Building the interactive cube grid, ripple wipe transitions, and custom sub-hubs.',
    url: 'https://youtube.com',
  },
  {
    id: 'yt-3',
    channel: 'VODs',
    title: 'Late-Night Coding & Shader Stream',
    duration: '2:15:09',
    meta: 'Placeholder Â· VOD',
    summary: 'Full unedited stream replay tweaking layouts, colors, and transitions.',
    url: 'https://youtube.com',
  },
  {
    id: 'yt-4',
    channel: 'VODs',
    title: 'Co-Op & Rhythm Game Session',
    duration: '1:48:32',
    meta: 'Placeholder Â· VOD',
    summary: 'Full multiplayer highlights and osu! warm-up maps.',
    url: 'https://youtube.com',
  },
];

function SubHubPanelContent({
  panelId,
  ytSelectedId,
  onSelectYt,
  onNavigate,
}: {
  panelId: string;
  ytSelectedId: string;
  onSelectYt: (id: string) => void;
  onNavigate?: (route: string, origin?: { x: number; y: number }) => void;
}) {
  const [ytFilter, setYtFilter] = useState<'All' | 'Main' | 'VODs'>('All');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1600);
  };

  // --- GAMING COMMAND CONSOLE PANELS ---
  if (panelId === 'gaming-banner') {
    return (
      <div className="flex items-center justify-between gap-3 h-full">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#ff4d4d]/15 border border-[#ff4d4d]/40 flex items-center justify-center shrink-0">
            <Gamepad2 className="w-4 h-4 text-[#ff4d4d]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <h2 className="font-display text-sm sm:text-base font-bold text-white truncate">
                Gaming Command Console
              </h2>
            </div>
            <p className="font-mono text-[10px] text-neutral-400 truncate">
              AtkJink Â· PC / Rhythm / Co-Op Â· Modular Telemetry Grid
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <a
            href="https://store.steampowered.com"
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-mono bg-white/[0.06] hover:bg-[#ff4d4d] text-neutral-200 hover:text-white border border-white/10 transition-colors"
          >
            <span>Steam</span>
            <ArrowUpRight className="w-3 h-3" />
          </a>
          <a
            href="https://osu.ppy.sh"
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-mono bg-white/[0.06] hover:bg-[#ff4d4d] text-neutral-200 hover:text-white border border-white/10 transition-colors"
          >
            <span>osu!</span>
            <ArrowUpRight className="w-3 h-3" />
          </a>
          {onNavigate && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onNavigate('#/', { x: e.clientX, y: e.clientY });
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-mono bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 hover:border-[#ff4d4d] text-neutral-200 transition-colors"
            >
              <ArrowLeft className="w-3 h-3 text-[#ff4d4d]" />
              <span>Hub</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  if (panelId === 'gaming-steam') {
    const games = [
      { title: 'Indie Roguelike Slot', status: 'Playing', hours: '142h' },
      { title: 'Co-Op FPS / Tactical', status: 'Squad', hours: '310h' },
      { title: '100% Campaign Clear', status: 'Perfected', hours: '68h' },
    ];
    return (
      <div className="flex flex-col justify-between h-full gap-2">
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
          <div>
            <span className="font-mono text-[9px] uppercase tracking-wider text-[#ff4d4d]">PC Â· Library</span>
            <h3 className="font-display text-sm font-bold text-white">Steam Profile</h3>
          </div>
          <a
            href="https://store.steampowered.com"
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#ff4d4d] text-white font-mono text-[10px] font-semibold hover:opacity-90"
          >
            <span>Open</span>
            <ArrowUpRight className="w-3 h-3" />
          </a>
        </div>
        <div className="grid grid-cols-3 gap-1.5 text-center">
          <div className="rounded-md bg-white/[0.04] border border-white/10 py-1.5">
            <p className="font-mono text-xs font-bold text-white">--</p>
            <p className="font-mono text-[9px] text-neutral-500">Level</p>
          </div>
          <div className="rounded-md bg-white/[0.04] border border-white/10 py-1.5">
            <p className="font-mono text-xs font-bold text-white">3</p>
            <p className="font-mono text-[9px] text-neutral-500">Rotation</p>
          </div>
          <div className="rounded-md bg-white/[0.04] border border-white/10 py-1.5">
            <p className="font-mono text-xs font-bold text-[#ff4d4d]">100%</p>
            <p className="font-mono text-[9px] text-neutral-500">Ribbons</p>
          </div>
        </div>
        <div className="space-y-1 overflow-y-auto min-h-0 flex-1">
          {games.map((g) => (
            <div
              key={g.title}
              className="flex items-center justify-between gap-2 rounded-md bg-white/[0.03] border border-white/5 px-2.5 py-1.5"
            >
              <span className="font-mono text-[10px] text-neutral-200 truncate">{g.title}</span>
              <span className="font-mono text-[9px] text-[#ff4d4d] shrink-0">
                {g.status} Â· {g.hours}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (panelId === 'gaming-osu') {
    const metrics = [
      { label: 'Accuracy', value: '98.4%', pct: 98 },
      { label: 'Consistency', value: '6â˜…â€“7â˜…', pct: 82 },
    ];
    return (
      <div className="flex flex-col justify-between h-full gap-2">
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
          <div>
            <span className="font-mono text-[9px] uppercase tracking-wider text-[#ff4d4d]">Rhythm Â· Std</span>
            <h3 className="font-display text-sm font-bold text-white">osu! Telemetry</h3>
          </div>
          <a
            href="https://osu.ppy.sh"
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#ff4d4d] text-white font-mono text-[10px] font-semibold hover:opacity-90"
          >
            <span>Open</span>
            <ArrowUpRight className="w-3 h-3" />
          </a>
        </div>
        <div className="space-y-2">
          {metrics.map((m) => (
            <div key={m.label}>
              <div className="flex justify-between font-mono text-[10px] mb-1">
                <span className="text-neutral-400">{m.label}</span>
                <span className="text-white font-semibold">{m.value}</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div style={{ width: `${m.pct}%` }} className="h-full rounded-full bg-[#ff4d4d]" />
              </div>
            </div>
          ))}
        </div>
        <div className="rounded-md bg-white/[0.03] border border-white/10 p-2 flex items-center justify-between">
          <span className="font-mono text-[10px] text-neutral-300">Active Skin: Coral Minimal</span>
          <span className="font-mono text-[9px] text-[#ff4d4d]">Tablet</span>
        </div>
      </div>
    );
  }

  if (panelId === 'gaming-loadout') {
    const specs = [
      { k: 'Mouse', v: 'Wireless Â· 800 DPI' },
      { k: 'Board', v: 'Custom Mechanical' },
      { k: 'Display', v: '240Hz Primary' },
      { k: 'Audio', v: 'IEMs + Mic Chain' },
    ];
    return (
      <div className="flex flex-col justify-between h-full gap-2">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xs font-bold text-white">Setup & Peripherals</h3>
          <span className="font-mono text-[9px] text-[#ff4d4d]">DESK RIG</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5 flex-1 min-h-0">
          {specs.map((s) => (
            <div key={s.k} className="rounded-md bg-white/[0.04] border border-white/10 p-2 flex flex-col justify-center">
              <span className="font-mono text-[9px] text-neutral-500">{s.k}</span>
              <span className="font-mono text-[10px] text-neutral-200 truncate">{s.v}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (panelId === 'gaming-clips') {
    const clips = [
      { title: 'Clutch Highlight #01', tag: '1080p60', len: '0:34' },
      { title: 'PB / Boss Clear Run', tag: 'Archive', len: '2:18' },
    ];
    return (
      <div className="flex flex-col justify-between h-full gap-2">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xs font-bold text-white">Clips & Runs</h3>
          <span className="font-mono text-[9px] text-[#ff4d4d]">SAVED</span>
        </div>
        <div className="space-y-1.5 flex-1 min-h-0">
          {clips.map((c) => (
            <div
              key={c.title}
              className="flex items-center justify-between gap-2 rounded-md bg-white/[0.04] border border-white/10 px-2.5 py-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Play className="w-3 h-3 text-[#ff4d4d] shrink-0" />
                <span className="font-mono text-[10px] text-neutral-200 truncate">{c.title}</span>
              </div>
              <span className="font-mono text-[9px] text-neutral-400 shrink-0">
                {c.tag} Â· {c.len}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // --- YOUTUBE STUDIO MONITOR PANELS ---
  if (panelId === 'youtube-player') {
    const activeVideo = YOUTUBE_VIDEOS.find((v) => v.id === ytSelectedId) ?? YOUTUBE_VIDEOS[0];
    return (
      <div className="flex flex-col h-full gap-2.5">
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#ff4d4d]/20 border border-[#ff4d4d]/50 font-mono text-[9px] font-semibold text-[#ff4d4d]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#ff4d4d] animate-pulse" />
              {activeVideo.channel.toUpperCase()}
            </span>
            <h2 className="font-display text-sm sm:text-base font-bold text-white truncate">
              {activeVideo.title}
            </h2>
          </div>
          {onNavigate && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onNavigate('#/', { x: e.clientX, y: e.clientY });
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-mono bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 hover:border-[#ff4d4d] text-neutral-200 shrink-0"
            >
              <ArrowLeft className="w-3 h-3 text-[#ff4d4d]" />
              <span>Hub</span>
            </button>
          )}
        </div>

        {/* Widescreen 16:9-style Monitor Stage */}
        <div className="relative flex-1 min-h-0 rounded-lg border border-[#ff4d4d]/35 bg-gradient-to-br from-[#1d0c10] via-[#0c090b] to-[#060507] flex flex-col items-center justify-center p-4 text-center overflow-hidden">
          <div className="w-12 h-12 rounded-full bg-[#ff4d4d]/20 border border-[#ff4d4d] flex items-center justify-center mb-2 shadow-[0_0_24px_rgba(255,77,77,0.28)]">
            <Play className="w-5 h-5 text-[#ff4d4d] ml-0.5" />
          </div>
          <p className="font-mono text-xs font-semibold text-white max-w-md">{activeVideo.title}</p>
          <p className="text-[11px] text-neutral-400 mt-1 max-w-md line-clamp-2">{activeVideo.summary}</p>
          <span className="mt-2 px-2 py-0.5 rounded bg-black/50 border border-white/10 font-mono text-[10px] text-neutral-300">
            {activeVideo.meta} Â· {activeVideo.duration}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 shrink-0">
          <span className="font-mono text-[10px] text-neutral-500">
            Select a video from the Upload Queue â†’
          </span>
          <a
            href={activeVideo.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-[#ff4d4d] text-white font-mono text-[10px] font-semibold hover:opacity-90"
          >
            <span>Watch on YouTube</span>
            <ArrowUpRight className="w-3 h-3" />
          </a>
        </div>
      </div>
    );
  }

  if (panelId === 'youtube-queue') {
    const filtered = YOUTUBE_VIDEOS.filter((v) => ytFilter === 'All' || v.channel === ytFilter);
    return (
      <div className="flex flex-col h-full gap-2.5">
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2 shrink-0">
          <h3 className="font-display text-sm font-bold text-white">Upload Queue</h3>
          <div className="flex items-center gap-1">
            {(['All', 'Main', 'VODs'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setYtFilter(tab);
                }}
                className={`px-2 py-0.5 rounded text-[10px] font-mono transition-colors ${
                  ytFilter === tab
                    ? 'bg-[#ff4d4d] text-white font-semibold'
                    : 'bg-neutral-900 text-neutral-400 hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-1.5 overflow-y-auto min-h-0 flex-1 pr-0.5">
          {filtered.map((vid) => {
            const isSel = vid.id === ytSelectedId;
            return (
              <button
                key={vid.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectYt(vid.id);
                }}
                className={`w-full text-left rounded-lg border p-2.5 transition-colors ${
                  isSel
                    ? 'border-[#ff4d4d] bg-[#2a1014]/85'
                    : 'border-white/10 bg-white/[0.03] hover:border-[#ff4d4d]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-white truncate">
                    {vid.title}
                  </span>
                  <span className="font-mono text-[9px] text-[#ff4d4d] shrink-0">{vid.duration}</span>
                </div>
                <p className="text-[10px] text-neutral-400 line-clamp-1 mt-0.5">{vid.summary}</p>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (panelId === 'youtube-dock') {
    return (
      <div className="flex items-center justify-between gap-3 h-full">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#ff4d4d]">Channels</p>
          <p className="font-display text-xs sm:text-sm font-bold text-white">
            Main Uploads & Full Stream VODs
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href="https://youtube.com"
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#ff4d4d] text-white font-mono text-[10px] font-semibold hover:opacity-90"
          >
            <span>Main Channel</span>
            <ArrowUpRight className="w-3 h-3" />
          </a>
          <a
            href="https://youtube.com"
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-neutral-200 font-mono text-[10px]"
          >
            <span>VOD Archive</span>
            <ArrowUpRight className="w-3 h-3 text-[#ff4d4d]" />
          </a>
        </div>
      </div>
    );
  }

  // --- SOCIALS CONNECT DECK PANELS ---
  if (panelId === 'socials-bio') {
    return (
      <div className="flex items-center justify-between gap-3 h-full">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <h2 className="font-display text-sm sm:text-base font-bold text-white truncate">
              Socials & Direct Connect
            </h2>
          </div>
          <p className="font-mono text-[10px] text-neutral-400 truncate mt-0.5">
            Copy a handle or launch any platform card below
          </p>
        </div>
        {onNavigate && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate('#/', { x: e.clientX, y: e.clientY });
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-mono bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 hover:border-[#ff4d4d] text-neutral-200 shrink-0"
          >
            <ArrowLeft className="w-3 h-3 text-[#ff4d4d]" />
            <span>Hub</span>
          </button>
        )}
      </div>
    );
  }

  const socialCards: Record<
    string,
    { title: string; tag: string; handle: string; desc: string; url: string; cta: string }
  > = {
    'socials-discord': {
      title: 'Discord',
      tag: 'Chat & Server',
      handle: '@atkjink',
      desc: 'Best place for quick chats, dev updates, or hopping into voice.',
      url: 'https://discord.com',
      cta: 'Open Discord',
    },
    'socials-github': {
      title: 'GitHub',
      tag: 'Code & Repos',
      handle: 'github.com/AtkJink',
      desc: 'Source code for this hub, experiments, and open-source tools.',
      url: 'https://github.com/AtkJink',
      cta: 'Open GitHub',
    },
    'socials-twitch': {
      title: 'Twitch',
      tag: 'Livestreams',
      handle: 'twitch.tv/atkjink',
      desc: 'Weekend & late-night gaming, art, and coding streams.',
      url: 'https://twitch.tv',
      cta: 'Open Twitch',
    },
    'socials-email': {
      title: 'Direct Email',
      tag: 'Inquiries',
      handle: 'hello@example.com',
      desc: 'Reach out directly for collaborations or longer messages.',
      url: 'mailto:hello@example.com',
      cta: 'Send Email',
    },
  };

  const card = socialCards[panelId];
  if (card) {
    const isCopied = copiedKey === panelId;
    return (
      <div className="flex flex-col justify-between h-full gap-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="font-mono text-[9px] uppercase tracking-wider text-[#ff4d4d]">{card.tag}</span>
            <h3 className="font-display text-sm font-bold text-white">{card.title}</h3>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleCopy(panelId, card.handle);
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 font-mono text-[10px] text-neutral-200 transition-colors"
          >
            {isCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-[#ff4d4d]" />}
            <span>{isCopied ? 'Copied!' : card.handle}</span>
          </button>
        </div>
        <p className="text-[11px] text-neutral-300 leading-snug line-clamp-2">{card.desc}</p>
        <a
          href={card.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#ff4d4d]/15 hover:bg-[#ff4d4d] border border-[#ff4d4d]/50 text-white font-mono text-[10px] font-semibold transition-colors"
        >
          <span>{card.cta}</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </a>
      </div>
    );
  }

  return null;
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
  outer: HTMLDivElement;
  inner: HTMLDivElement;
  cx: number;
  cy: number;
  baseScale: number;
  baseOpacity: number;
}

interface DragSession {
  node: MicroNode;
  startX: number;
  startY: number;
  lastX: number;
  origCol: number;
  origRow: number;
  spanW: number;
  spanH: number;
  isExpanded: boolean;
  dx: number;
  dy: number;
  tiltDeg: number;
  moved: boolean;
}

export interface MicroGridHubProps {
  view?: 'main' | 'subhub';
  subHubId?: SubHubId;
  subHubCategory?: string;
  expandedIds?: string[];
  onExpandedIdsChange?: (next: string[] | ((prev: string[]) => string[])) => void;
  onNavigate?: (route: string, origin?: { x: number; y: number }) => void;
}

function findOptionIdForCategory(nodes: MicroNode[], categoryId?: string): string | null {
  if (!categoryId) return null;
  const match = nodes.find((n) => n.kind === 'option' && n.categoryId === categoryId);
  return match?.id ?? null;
}

export function MicroGridHub({
  view = 'main',
  subHubId = 'workshop',
  subHubCategory,
  expandedIds: controlledExpandedIds,
  onExpandedIdsChange,
  onNavigate,
}: MicroGridHubProps) {
  const activeSubHub = view === 'subhub' ? SUB_HUBS[subHubId] : null;
  const nodes = activeSubHub ? activeSubHub.nodes : MICRO_NODES;
  const storageKey = getPositionsStorageKey(view, subHubId);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const autoCloseTimersRef = useRef<Map<string, number>>(new Map());
  const cubeRefs = useRef<Map<string, CachedCubeRef>>(new Map());
  const nodeElRefs = useRef<Map<string, HTMLElement>>(new Map());
  const ghostElRef = useRef<HTMLDivElement | null>(null);
  const ghostRectRef = useRef<HTMLDivElement | null>(null);
  const ghostSvgRef = useRef<SVGSVGElement | null>(null);
  const ghostPathRef = useRef<SVGPathElement | null>(null);

  const activeWaveKeysRef = useRef<Set<string>>(new Set());
  const absorbedDragKeysRef = useRef<Set<string>>(new Set());
  const cubeWavesRef = useRef<CubeWave[]>([]);
  const cubeWaveRafRef = useRef<number>(0);
  const dragSessionRef = useRef<DragSession | null>(null);
  const dragRafRef = useRef<number>(0);
  const justDraggedRef = useRef<boolean>(false);
  const placedNodesRef = useRef<PlacedNode[]>([]);

  const [boxSize, setBoxSize] = useState(getInitialBoxSize);
  const [internalExpandedIds, setInternalExpandedIds] = useState<string[]>([]);
  const expandedIds = controlledExpandedIds ?? internalExpandedIds;
  const setExpandedIds = useCallback(
    (next: string[] | ((prev: string[]) => string[])) => {
      if (onExpandedIdsChange) {
        onExpandedIdsChange(next);
      } else {
        setInternalExpandedIds(next);
      }
    },
    [onExpandedIdsChange]
  );
  const [subHubOpenId, setSubHubOpenId] = useState<string | null>(() =>
    activeSubHub
      ? findOptionIdForCategory(activeSubHub.nodes, subHubCategory ?? activeSubHub.defaultCategory)
      : null
  );
  const [ytSelectedId, setYtSelectedId] = useState<string>(YOUTUBE_VIDEOS[0].id);
  const [hubSettings, setHubSettings] = useState<HubSettings>(() => loadHubSettings());
  const dragFx = hubSettings.dragFx;
  const updateSetting = useCallback(<K extends keyof HubSettings>(key: K, value: HubSettings[K]) => {
    setHubSettings((prev) => {
      const next = { ...prev, [key]: value };
      saveHubSettings(next);
      return next;
    });
  }, []);
  const resetAllSettings = useCallback(() => {
    setHubSettings(DEFAULT_HUB_SETTINGS);
    saveHubSettings(DEFAULT_HUB_SETTINGS);
  }, []);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [customPositions, setCustomPositions] = useState<Record<string, { col: number; row: number }>>(
    () => readStoredPositions(storageKey)
  );

  useEffect(() => {
    setCustomPositions(readStoredPositions(storageKey));
    setSettingsOpen(false);
    autoCloseTimersRef.current.forEach((t) => window.clearTimeout(t));
    autoCloseTimersRef.current.clear();
  }, [storageKey]);

  useEffect(() => {
    if (activeSubHub) {
      setSubHubOpenId(
        findOptionIdForCategory(activeSubHub.nodes, subHubCategory ?? activeSubHub.defaultCategory)
      );
    } else {
      setSubHubOpenId(null);
    }
  }, [activeSubHub, subHubCategory]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(customPositions));
    } catch {
      // Ignore storage errors
    }
  }, [customPositions, storageKey]);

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
      if (dragRafRef.current) cancelAnimationFrame(dragRafRef.current);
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
    const density = DENSITY_OPTIONS.find((d) => d.id === hubSettings.gridDensity) ?? DENSITY_OPTIONS[1];
    const target = boxSize.width < 640 ? density.mobile : density.desktop;
    const cols = Math.max(6, Math.floor((boxSize.width + GAP) / (target + GAP)));
    const rows = Math.max(8, Math.floor((boxSize.height + GAP) / (target + GAP)));
    const cellW = (boxSize.width - GAP * (cols - 1)) / cols;
    const cellH = (boxSize.height - GAP * (rows - 1)) / rows;
    return { cols, rows, cellW, cellH };
  }, [boxSize, hubSettings.gridDensity]);

  // 60fps wave loop through filler cubes
  const startCubeWaveLoop = useCallback(() => {
    if (cubeWaveRafRef.current) return;

    const tick = (t: number) => {
      const active = cubeWavesRef.current.filter((w) => t - w.startTime < w.duration);
      cubeWavesRef.current = active;

      const prevActiveKeys = activeWaveKeysRef.current;
      const nextActiveKeys = new Set<string>();

      cubeRefs.current.forEach((item, key) => {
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
          item.inner.style.transform = `scale(${s.toFixed(3)})`;
          item.inner.style.borderColor = `rgba(255, 77, 77, ${(0.15 + boost * 0.7).toFixed(2)})`;
          item.inner.style.backgroundColor = `rgba(55, 16, 22, ${(boost * 0.85).toFixed(2)})`;
          nextActiveKeys.add(key);
        } else if (prevActiveKeys.has(key)) {
          item.inner.style.transform = '';
          item.inner.style.borderColor = '';
          item.inner.style.backgroundColor = '';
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
      triggerCubeRipple(bx, by, bWidth, bHeight);
      setExpandedIds((prev) => prev.filter((item) => item !== node.id));
    },
    [clearAutoClose, gridMetrics, triggerCubeRipple]
  );

  const scheduleAutoClose = useCallback(
    (node: MicroNode, col: number, row: number) => {
      clearAutoClose(node.id);
      if (hubSettings.autoCloseMs <= 0) return;
      const timer = window.setTimeout(() => {
        closeNode(node, col, row);
      }, hubSettings.autoCloseMs);
      autoCloseTimersRef.current.set(node.id, timer);
    },
    [clearAutoClose, closeNode, hubSettings.autoCloseMs]
  );

  const closeAll = useCallback(() => {
    autoCloseTimersRef.current.forEach((t) => window.clearTimeout(t));
    autoCloseTimersRef.current.clear();
    setExpandedIds([]);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (settingsOpen) setSettingsOpen(false);
        if (expandedIds.length > 0) closeAll();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expandedIds.length, closeAll, settingsOpen]);

  const findDropCell = useCallback(
    (session: DragSession) => {
      const { cols, rows, cellW, cellH } = gridMetrics;
      const dCol = Math.round(session.dx / (cellW + GAP));
      const dRow = Math.round(session.dy / (cellH + GAP));
      const targetCol = Math.max(0, Math.min(cols - session.spanW, session.origCol + dCol));
      const targetRow = Math.max(0, Math.min(rows - session.spanH, session.origRow + dRow));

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

      if (fitsAt(targetCol, targetRow)) return { col: targetCol, row: targetRow };

      for (let rad = 1; rad <= 6; rad++) {
        for (let dr = -rad; dr <= rad; dr++) {
          for (let dc = -rad; dc <= rad; dc++) {
            if (Math.abs(dr) !== rad && Math.abs(dc) !== rad) continue;
            const cc = targetCol + dc;
            const rr = targetRow + dr;
            if (fitsAt(cc, rr)) return { col: cc, row: rr };
          }
        }
      }
      return { col: session.origCol, row: session.origRow };
    },
    [gridMetrics]
  );

  // Zero-rerender 60fps pointer drag: direct DOM transform + live filler absorption + ghost preview
  useEffect(() => {
    const updateDragVisuals = () => {
      dragRafRef.current = 0;
      const session = dragSessionRef.current;
      if (!session || !session.moved) return;

      const el = nodeElRefs.current.get(session.node.id);
      if (el) {
        const scale = dragFx === 'halo' || dragFx === 'tilt' ? 1.05 : 1;
        const rot = dragFx === 'tilt' ? session.tiltDeg : 0;
        el.style.transform = `translate3d(${session.dx}px, ${session.dy}px, 0) rotate(${rot.toFixed(1)}deg) scale(${scale})`;
      }

      if (dragFx === 'ghost' && ghostElRef.current) {
        const { cellW, cellH } = gridMetrics;
        const drop = findDropCell(session);
        const gx = drop.col * (cellW + GAP);
        const gy = drop.row * (cellH + GAP);
        const gw = session.spanW * cellW + (session.spanW - 1) * GAP;
        const gh = session.spanH * cellH + (session.spanH - 1) * GAP;
        ghostElRef.current.style.opacity = '1';
        ghostElRef.current.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;
        ghostElRef.current.style.width = `${gw}px`;
        ghostElRef.current.style.height = `${gh}px`;

        const isL = !session.isExpanded && (session.node.shape === 'L-bl' || session.node.shape === 'L-br');
        if (ghostRectRef.current && ghostSvgRef.current && ghostPathRef.current) {
          if (isL) {
            ghostRectRef.current.style.display = 'none';
            ghostSvgRef.current.style.display = 'block';
            ghostSvgRef.current.setAttribute('viewBox', `0 0 ${gw} ${gh}`);
            const cutX = cellW + GAP * 0.5;
            const cutY = cellH + GAP * 0.5;
            const d =
              session.node.shape === 'L-bl'
                ? `M 1 1 H ${cellW} V ${cutY} H ${gw - 1} V ${gh - 1} H 1 Z`
                : `M ${cutX} 1 H ${gw - 1} V ${gh - 1} H 1 V ${cutY} H ${cutX} Z`;
            ghostPathRef.current.setAttribute('d', d);
          } else {
            ghostRectRef.current.style.display = 'block';
            ghostSvgRef.current.style.display = 'none';
          }
        }
      }

      const { cellW, cellH } = gridMetrics;
      const offs = getShapeOccupiedOffsets(
        session.node.shape,
        session.isExpanded,
        session.spanW,
        session.spanH
      );
      const cellCenters = offs.map(([ox, oy]) => ({
        cx: (session.origCol + ox) * (cellW + GAP) + cellW / 2 + session.dx,
        cy: (session.origRow + oy) * (cellH + GAP) + cellH / 2 + session.dy,
      }));
      const halfW = cellW * 0.62;
      const halfH = cellH * 0.62;

      const prevAbsorbed = absorbedDragKeysRef.current;
      const nextAbsorbed = new Set<string>();

      cubeRefs.current.forEach((item, key) => {
        let hitDx = 0;
        let hitDy = 0;
        let isHit = false;
        for (const c of cellCenters) {
          const dx = c.cx - item.cx;
          const dy = c.cy - item.cy;
          if (Math.abs(dx) < halfW && Math.abs(dy) < halfH) {
            hitDx = dx;
            hitDy = dy;
            isHit = true;
            break;
          }
        }

        if (isHit) {
          const rot = (hitDx > 0 ? 1 : -1) * 28;
          item.outer.style.transform = `translate3d(${(hitDx * 0.68).toFixed(1)}px, ${(hitDy * 0.68).toFixed(1)}px, 0) rotate(${rot}deg) scale(0.05)`;
          item.outer.style.opacity = '0';
          nextAbsorbed.add(key);
        } else if (prevAbsorbed.has(key)) {
          item.outer.style.transform = `translate3d(0px, 0px, 0) rotate(0deg) scale(${item.baseScale})`;
          item.outer.style.opacity = `${item.baseOpacity}`;
        }
      });

      absorbedDragKeysRef.current = nextAbsorbed;
    };

    const onPointerMove = (e: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session) return;

      const dxPx = e.clientX - session.startX;
      const dyPx = e.clientY - session.startY;
      if (!session.moved && Math.hypot(dxPx, dyPx) < 6) return;

      if (!session.moved) {
        session.moved = true;
        setDraggingId(session.node.id);
      }

      const vx = e.clientX - session.lastX;
      session.lastX = e.clientX;
      session.dx = dxPx;
      session.dy = dyPx;
      session.tiltDeg = Math.max(-9, Math.min(9, vx * 0.55));

      if (!dragRafRef.current) {
        dragRafRef.current = requestAnimationFrame(updateDragVisuals);
      }
    };

    const onPointerUp = () => {
      const session = dragSessionRef.current;
      if (!session) return;

      if (dragRafRef.current) {
        cancelAnimationFrame(dragRafRef.current);
        dragRafRef.current = 0;
      }

      if (ghostElRef.current) {
        ghostElRef.current.style.opacity = '0';
      }

      absorbedDragKeysRef.current.forEach((key) => {
        const item = cubeRefs.current.get(key);
        if (item) {
          item.outer.style.transform = `translate3d(0px, 0px, 0) rotate(0deg) scale(${item.baseScale})`;
          item.outer.style.opacity = `${item.baseOpacity}`;
        }
      });
      absorbedDragKeysRef.current.clear();

      if (session.moved) {
        const { cellW, cellH } = gridMetrics;
        const drop = findDropCell(session);

        const el = nodeElRefs.current.get(session.node.id);
        const residualX = (session.origCol - drop.col) * (cellW + GAP) + session.dx;
        const residualY = (session.origRow - drop.row) * (cellH + GAP) + session.dy;

        const posKey =
          session.node.kind === 'option' && session.isExpanded
            ? `${session.node.id}:open`
            : session.node.id;
        setCustomPositions((prev) => ({
          ...prev,
          [posKey]: { col: drop.col, row: drop.row },
        }));

        if (el) {
          el.style.transition = 'none';
          el.style.transform = `translate3d(${residualX}px, ${residualY}px, 0)`;
          requestAnimationFrame(() => {
            el.style.transition = 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)';
            el.style.transform = 'translate3d(0px, 0px, 0)';
            window.setTimeout(() => {
              el.style.transition = '';
              el.style.transform = '';
            }, 240);
          });
        }

        justDraggedRef.current = true;
        window.setTimeout(() => {
          justDraggedRef.current = false;
        }, 60);
      }

      dragSessionRef.current = null;
      setDraggingId(null);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [gridMetrics, dragFx, findDropCell]);

  const startDrag = (
    e: React.PointerEvent,
    node: MicroNode,
    col: number,
    row: number,
    w: number,
    h: number,
    isExpanded: boolean
  ) => {
    if (hubSettings.lockLayout) return;
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('a, button') && isExpanded) return;
    dragSessionRef.current = {
      node,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      origCol: col,
      origRow: row,
      spanW: w,
      spanH: h,
      isExpanded,
      dx: 0,
      dy: 0,
      tiltDeg: 0,
      moved: false,
    };
  };

  // Compute resting positions, then cascade-push ALL overlapping boxes with guaranteed zero overlap
  const { placedNodes, fluidCubes } = useMemo(() => {
    const { cols, rows, cellW, cellH } = gridMetrics;

    const placed: PlacedNode[] = nodes.map((node) => {
      const isOptionExpanded = node.kind === 'option' && subHubOpenId === node.id;
      const isPanel = node.kind === 'panel';
      const isExpanded = isPanel || isOptionExpanded || expandedIds.includes(node.id);
      const base = getShapeBaseSpan(node.shape);
      const w = isOptionExpanded
        ? Math.max(4, Math.min(node.expandCols, cols - 4))
        : isExpanded
          ? Math.min(cols, node.expandCols)
          : Math.min(cols, base.w);
      const h = isOptionExpanded
        ? Math.max(4, Math.min(node.expandRows, rows - 2))
        : isExpanded
          ? Math.min(rows, node.expandRows)
          : Math.min(rows, base.h);

      const posKey = isOptionExpanded ? `${node.id}:open` : node.id;
      const saved = customPositions[posKey];
      const anchorC = saved
        ? saved.col
        : isOptionExpanded
          ? Math.round((cols - w) / 2)
          : isPanel
            ? Math.round(node.rx * Math.max(0, cols - w))
            : Math.round(node.rx * (cols - base.w));
      const anchorR = saved
        ? saved.row
        : isOptionExpanded
          ? Math.round((rows - h) / 2)
          : isPanel
            ? Math.round(node.ry * Math.max(0, rows - h))
            : Math.round(node.ry * (rows - base.h));
      const col = Math.max(0, Math.min(cols - w, anchorC));
      const row = Math.max(0, Math.min(rows - h, anchorR));

      return { node, col, row, w, h, isExpanded };
    });

    if (expandedIds.length > 0 || subHubOpenId !== null || nodes.some((n) => n.kind === 'panel')) {
      for (let pass = 0; pass < 10; pass++) {
        for (let i = 0; i < placed.length; i++) {
          const a = placed[i];
          for (let j = i + 1; j < placed.length; j++) {
            const b = placed[j];

            const overlapX = Math.min(a.col + a.w, b.col + b.w) - Math.max(a.col, b.col);
            const overlapY = Math.min(a.row + a.h, b.row + b.h) - Math.max(a.row, b.row);

            if (overlapX > 0 && overlapY > 0) {
              const aCenterX = a.col + a.w / 2;
              const aCenterY = a.row + a.h / 2;
              const bCenterX = b.col + b.w / 2;
              const bCenterY = b.row + b.h / 2;

              const pushA = !a.isExpanded && !b.isExpanded ? 0.5 : !a.isExpanded ? 1 : b.isExpanded ? 0.5 : 0;
              const pushB = !a.isExpanded && !b.isExpanded ? 0.5 : !b.isExpanded ? 1 : a.isExpanded ? 0.5 : 0;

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

      const usedCells = new Set<string>();
      const fitsInGrid = (p: PlacedNode, c: number, r: number) => {
        if (c < 0 || r < 0 || c + p.w > cols || r + p.h > rows) return false;
        const offs = getShapeOccupiedOffsets(p.node.shape, p.isExpanded, p.w, p.h);
        for (const [ox, oy] of offs) {
          if (usedCells.has(`${c + ox}-${r + oy}`)) return false;
        }
        return true;
      };
      const markUsed = (p: PlacedNode) => {
        const offs = getShapeOccupiedOffsets(p.node.shape, p.isExpanded, p.w, p.h);
        for (const [ox, oy] of offs) {
          usedCells.add(`${p.col + ox}-${p.row + oy}`);
        }
      };

      const maxRad = Math.max(cols, rows);
      const resolvePlacement = (p: PlacedNode) => {
        if (!fitsInGrid(p, p.col, p.row)) {
          let found = false;
          for (let rad = 1; rad <= maxRad && !found; rad++) {
            for (let dr = -rad; dr <= rad && !found; dr++) {
              for (let dc = -rad; dc <= rad && !found; dc++) {
                if (Math.abs(dr) !== rad && Math.abs(dc) !== rad) continue;
                const cc = p.col + dc;
                const rr = p.row + dr;
                if (fitsInGrid(p, cc, rr)) {
                  p.col = cc;
                  p.row = rr;
                  found = true;
                }
              }
            }
          }
        }
        markUsed(p);
      };

      for (const p of placed) {
        if (p.isExpanded) resolvePlacement(p);
      }
      for (const p of placed) {
        if (!p.isExpanded) resolvePlacement(p);
      }
    }

    const occupiedCells = new Set<string>();
    const expandedRects: {
      cx: number;
      cy: number;
      halfW: number;
      halfH: number;
    }[] = [];

    for (const p of placed) {
      const isBeingDragged = draggingId === p.node.id;
      const offsets = getShapeOccupiedOffsets(p.node.shape, p.isExpanded, p.w, p.h);

      if (!isBeingDragged) {
        for (const [dx, dy] of offsets) {
          occupiedCells.add(`${p.col + dx}-${p.row + dy}`);
        }
      }

      if (p.isExpanded && !isBeingDragged) {
        const left = p.col * (cellW + GAP);
        const top = p.row * (cellH + GAP);
        const width = p.w * cellW + (p.w - 1) * GAP;
        const height = p.h * cellH + (p.h - 1) * GAP;
        expandedRects.push({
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
        const isOccupied = occupiedCells.has(key);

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
          currentScale: isOccupied ? 0.05 : baseScale,
          opacity: isOccupied ? 0 : baseScale < 0.6 ? 0.78 : 1,
          swayDur: `${3.6 + Math.floor(rnd * 5) * 0.45}s`,
          swayDelay: `${-(rnd * 4.5).toFixed(2)}s`,
        });
      }
    }

    if (expandedRects.length > 0) {
      for (const cube of cubes) {
        const ccx = cube.x + cellW / 2;
        const ccy = cube.y + cellH / 2;

        for (const rect of expandedRects) {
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
  }, [gridMetrics, expandedIds, customPositions, draggingId, nodes, subHubOpenId]);

  useEffect(() => {
    placedNodesRef.current = placedNodes;
  }, [placedNodes]);

  const openNode = (node: MicroNode, col: number, row: number) => {
    if (draggingId || justDraggedRef.current) return;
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

  const getDragLiftClasses = (isDragging: boolean) => {
    if (!isDragging) return '';
    switch (dragFx) {
      case 'halo':
        return 'shadow-[0_18px_45px_rgba(255,77,77,0.38)] ring-2 ring-[#ff4d4d]/80';
      case 'tilt':
        return 'shadow-[0_16px_38px_rgba(0,0,0,0.65)] ring-1 ring-[#ff4d4d]/60';
      case 'ghost':
      default:
        return '';
    }
  };

  const { cellW, cellH } = gridMetrics;
  const hasCustomPositions = Object.keys(customPositions).length > 0;
  const activeAccent = ACCENT_PRESETS[hubSettings.accentColor];
  const activeTriggerHint =
    TRIGGER_MODE_OPTIONS.find((t) => t.id === hubSettings.subHubTrigger)?.hint ?? '';

  return (
    <div
      style={activeAccent.hueRotate ? { filter: `hue-rotate(${activeAccent.hueRotate}deg)` } : undefined}
      className="relative w-full h-screen overflow-hidden bg-[#050506] text-neutral-100 p-1.5 sm:p-2 select-none"
    >
      {hubSettings.lavaBackdrop && <LavaBackground />}

      {/* Settings Popover */}
      {settingsOpen && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed bottom-14 right-4 z-50 w-80 sm:w-96 max-h-[78vh] overflow-y-auto rounded-2xl bg-[#0b0a0d]/95 backdrop-blur-xl border border-[#ff4d4d]/40 p-4 shadow-2xl space-y-4"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <div>
              <span className="font-mono text-xs font-semibold text-white">Hub Settings</span>
              <p className="font-mono text-[10px] text-neutral-500">
                {activeSubHub ? `${activeSubHub.title} Sub-Hub` : 'Main Hub'} Â· Saved locally
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10"
              aria-label="Close settings"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Section: Sub-Hub Navigation */}
          <div className="space-y-2.5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#ff4d4d]">
              Sub-Hub Buttons & Triggers
            </p>

            <div>
              <p className="font-mono text-[10px] text-neutral-400 mb-1">Trigger Mode</p>
              <div className="grid grid-cols-2 gap-1">
                {TRIGGER_MODE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateSetting('subHubTrigger', opt.id)}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-mono transition-colors ${
                      hubSettings.subHubTrigger === opt.id
                        ? 'bg-[#ff4d4d] text-white font-semibold'
                        : 'bg-neutral-900 text-neutral-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="font-mono text-[9px] text-neutral-500 mt-1">{activeTriggerHint}</p>
            </div>

            <div>
              <p className="font-mono text-[10px] text-neutral-400 mb-1">Button Label</p>
              <div className="grid grid-cols-4 gap-1">
                {PORTAL_LABEL_OPTIONS.map((lbl) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => updateSetting('portalLabel', lbl)}
                    className={`py-1 px-1 rounded-lg text-[10px] font-mono truncate transition-colors ${
                      hubSettings.portalLabel === lbl
                        ? 'bg-[#ff4d4d] text-white font-semibold'
                        : 'bg-neutral-900 text-neutral-400 hover:text-white'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="font-mono text-[10px] text-neutral-400 mb-1">Auto-Close Expanded Cards</p>
              <div className="flex items-center gap-1">
                {AUTO_CLOSE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updateSetting('autoCloseMs', opt.value)}
                    className={`flex-1 py-1 rounded-lg text-[10px] font-mono transition-colors ${
                      hubSettings.autoCloseMs === opt.value
                        ? 'bg-[#ff4d4d] text-white font-semibold'
                        : 'bg-neutral-900 text-neutral-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between gap-2 py-1 cursor-pointer">
              <span className="font-mono text-[11px] text-neutral-300">Show Quick Sub-Links</span>
              <input
                type="checkbox"
                checked={hubSettings.showSubLinks}
                onChange={(e) => updateSetting('showSubLinks', e.target.checked)}
                className="accent-[#ff4d4d] w-3.5 h-3.5"
              />
            </label>
          </div>

          {/* Section: Grid & Interaction */}
          <div className="space-y-2.5 border-t border-white/10 pt-3">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#ff4d4d]">
              Grid & Interaction
            </p>

            <div>
              <p className="font-mono text-[10px] text-neutral-400 mb-1">Carry Effect</p>
              <div className="flex items-center gap-1">
                {DRAG_FX_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateSetting('dragFx', opt.id)}
                    className={`flex-1 py-1 rounded-lg text-[11px] font-mono transition-colors ${
                      dragFx === opt.id
                        ? 'bg-[#ff4d4d] text-white font-semibold'
                        : 'bg-neutral-900 text-neutral-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="font-mono text-[10px] text-neutral-400 mb-1">Grid Density</p>
              <div className="flex items-center gap-1">
                {DENSITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateSetting('gridDensity', opt.id)}
                    className={`flex-1 py-1 rounded-lg text-[11px] font-mono transition-colors ${
                      hubSettings.gridDensity === opt.id
                        ? 'bg-[#ff4d4d] text-white font-semibold'
                        : 'bg-neutral-900 text-neutral-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-0.5">
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="font-mono text-[10px] text-neutral-300">Lock Positions</span>
                <input
                  type="checkbox"
                  checked={hubSettings.lockLayout}
                  onChange={(e) => updateSetting('lockLayout', e.target.checked)}
                  className="accent-[#ff4d4d] w-3.5 h-3.5"
                />
              </label>
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="font-mono text-[10px] text-neutral-300">Hover Tooltips</span>
                <input
                  type="checkbox"
                  checked={hubSettings.showTooltips}
                  onChange={(e) => updateSetting('showTooltips', e.target.checked)}
                  className="accent-[#ff4d4d] w-3.5 h-3.5"
                />
              </label>
            </div>
          </div>

          {/* Section: Visuals & Clock */}
          <div className="space-y-2.5 border-t border-white/10 pt-3">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#ff4d4d]">
              Visuals & Clock
            </p>

            <div>
              <p className="font-mono text-[10px] text-neutral-400 mb-1">Accent Theme</p>
              <div className="flex items-center gap-1.5">
                {(Object.keys(ACCENT_PRESETS) as AccentPresetId[]).map((presetKey) => {
                  const preset = ACCENT_PRESETS[presetKey];
                  const isActive = hubSettings.accentColor === presetKey;
                  return (
                    <button
                      key={presetKey}
                      type="button"
                      onClick={() => updateSetting('accentColor', presetKey)}
                      title={preset.label}
                      className={`flex-1 py-1 rounded-lg text-[10px] font-mono border transition-colors ${
                        isActive
                          ? 'bg-white/15 border-white text-white font-semibold'
                          : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-0.5">
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="font-mono text-[10px] text-neutral-300">Cube Sway</span>
                <input
                  type="checkbox"
                  checked={hubSettings.cubeSway}
                  onChange={(e) => updateSetting('cubeSway', e.target.checked)}
                  className="accent-[#ff4d4d] w-3.5 h-3.5"
                />
              </label>
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="font-mono text-[10px] text-neutral-300">Cube Shimmer</span>
                <input
                  type="checkbox"
                  checked={hubSettings.cubeShimmer}
                  onChange={(e) => updateSetting('cubeShimmer', e.target.checked)}
                  className="accent-[#ff4d4d] w-3.5 h-3.5"
                />
              </label>
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="font-mono text-[10px] text-neutral-300">Lava Backdrop</span>
                <input
                  type="checkbox"
                  checked={hubSettings.lavaBackdrop}
                  onChange={(e) => updateSetting('lavaBackdrop', e.target.checked)}
                  className="accent-[#ff4d4d] w-3.5 h-3.5"
                />
              </label>
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="font-mono text-[10px] text-neutral-300">24h Clock</span>
                <input
                  type="checkbox"
                  checked={hubSettings.clock24h}
                  onChange={(e) => updateSetting('clock24h', e.target.checked)}
                  className="accent-[#ff4d4d] w-3.5 h-3.5"
                />
              </label>
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="font-mono text-[10px] text-neutral-300">Clock Seconds</span>
                <input
                  type="checkbox"
                  checked={hubSettings.clockSeconds}
                  onChange={(e) => updateSetting('clockSeconds', e.target.checked)}
                  className="accent-[#ff4d4d] w-3.5 h-3.5"
                />
              </label>
            </div>
          </div>

          {/* Section: Reset Actions */}
          <div className="flex items-center gap-2 border-t border-white/10 pt-3">
            {hasCustomPositions && (
              <button
                type="button"
                onClick={() => setCustomPositions({})}
                className="flex-1 py-1.5 rounded-lg text-[10px] font-mono bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-800 transition-colors"
              >
                Reset Positions
              </button>
            )}
            <button
              type="button"
              onClick={resetAllSettings}
              className="flex-1 py-1.5 rounded-lg text-[10px] font-mono bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-800 transition-colors"
            >
              Reset Settings
            </button>
          </div>
        </div>
      )}

      {/* Collapse All Pill */}
      {expandedIds.length > 1 && (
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

      {/* GPU-Accelerated Morphing & Fluid Canvas */}
      <div ref={containerRef} className="relative w-full h-full">
        {/* Ghost drop target preview (rect or L-shape) */}
        <div
          ref={ghostElRef}
          aria-hidden="true"
          style={{ opacity: 0 }}
          className="pointer-events-none absolute top-0 left-0 z-15 transition-opacity duration-100"
        >
          <div
            ref={ghostRectRef}
            className="w-full h-full rounded-[4px] border-2 border-dashed border-[#ff4d4d]/75 bg-[#ff4d4d]/10"
          />
          <svg
            ref={ghostSvgRef}
            style={{ display: 'none' }}
            className="w-full h-full overflow-visible"
          >
            <path
              ref={ghostPathRef}
              fill="rgba(255, 77, 77, 0.1)"
              stroke="rgba(255, 77, 77, 0.75)"
              strokeWidth="2"
              strokeDasharray="6 4"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Fluid Blank Cubes */}
        {fluidCubes.map((cube) => (
          <div
            key={`f-${cube.key}`}
            ref={(outer) => {
              const existing = cubeRefs.current.get(cube.key);
              if (outer && existing) {
                existing.outer = outer;
                existing.baseScale = cube.currentScale;
                existing.baseOpacity = cube.opacity;
              }
            }}
            style={{
              left: cube.homeX,
              top: cube.homeY,
              width: cellW,
              height: cellH,
              opacity: cube.opacity,
              transform: `translate3d(${cube.dx.toFixed(1)}px, ${cube.dy.toFixed(1)}px, 0) rotate(${cube.rotDeg.toFixed(1)}deg) scale(${cube.currentScale.toFixed(3)})`,
            }}
            className="absolute z-10 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          >
            <div
              ref={(inner) => {
                if (inner) {
                  const prev = cubeRefs.current.get(cube.key);
                  cubeRefs.current.set(cube.key, {
                    outer: prev?.outer ?? (inner.parentElement as HTMLDivElement),
                    inner,
                    cx: cube.homeX + cellW / 2,
                    cy: cube.homeY + cellH / 2,
                    baseScale: cube.currentScale,
                    baseOpacity: cube.opacity,
                  });
                } else {
                  cubeRefs.current.delete(cube.key);
                }
              }}
              style={
                {
                  '--sway-dur': cube.swayDur,
                  '--sway-delay': cube.swayDelay,
                } as React.CSSProperties
              }
              className={`w-full h-full border rounded-[4px] bg-[#0d090b]/88 border-[#261418]/80 ${
                hubSettings.cubeSway ? 'animate-cube-sway' : ''
              }`}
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
          const isDragging = draggingId === node.id;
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
                ref={(el) => {
                  if (el) nodeElRefs.current.set(node.id, el);
                  else nodeElRefs.current.delete(node.id);
                }}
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
                className={`group absolute pointer-events-none ${
                  isDragging
                    ? 'z-50'
                    : 'z-20 transition-[left,top,width,height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]'
                }`}
              >
                <div className={`w-full h-full relative ${hubSettings.cubeSway ? 'animate-cube-sway' : ''}`}>
                  <svg viewBox={`0 0 ${bw} ${bh}`} className="w-full h-full overflow-visible">
                    <defs>
                      <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#261013" />
                        <stop offset="100%" stopColor="#100c0e" />
                      </linearGradient>
                    </defs>
                    <path
                      d={d}
                      onPointerDown={(e) => startDrag(e, node, col, row, w, h, false)}
                      onClick={(e) => {
                        if (justDraggedRef.current) return;
                        if (hubSettings.subHubTrigger === 'instant' && node.route && onNavigate) {
                          triggerCubeRipple(left, top, width, height);
                          onNavigate(node.route, { x: e.clientX, y: e.clientY });
                          return;
                        }
                        openNode(node, col, row);
                      }}
                      onDoubleClick={(e) => {
                        if (hubSettings.subHubTrigger === 'double-tap' && node.route && onNavigate) {
                          triggerCubeRipple(left, top, width, height);
                          onNavigate(node.route, { x: e.clientX, y: e.clientY });
                        }
                      }}
                      className={`pointer-events-auto cursor-grab active:cursor-grabbing stroke-[#991b1b] transition-colors duration-200 ${
                        isDragging ? 'stroke-[#ff4d4d]' : 'group-hover:stroke-[#ff4d4d]'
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
                        className="w-4 h-4 text-neutral-200 group-hover:text-[#ff4d4d] transition-colors"
                      />
                      <span className="font-mono text-[10px] tracking-wider text-neutral-300">
                        {node.shortCode}
                      </span>
                    </div>
                    <span className="w-1.5 h-1.5 rounded-full bg-[#ff4d4d]" />
                  </div>

                  {!isDragging && hubSettings.showTooltips && (
                    <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-0.5 rounded-md bg-[#ff4d4d] text-white font-mono text-[10px] font-semibold shadow-lg z-40">
                      {node.label}
                    </div>
                  )}
                </div>
              </div>
            );
          }

          if (node.shape === '1x1' && (node.kind === 'settings' || node.kind === 'nav' || (node.kind === 'link' && node.url && !node.route))) {
            const innerCube = (
              <div className={`w-full h-full ${hubSettings.cubeSway ? 'animate-cube-sway' : ''}`}>
                <div
                  className={`w-full h-full rounded-[4px] border overflow-hidden transition-colors duration-200 bg-gradient-to-br from-[#251013] via-[#140d10] to-[#0e0b0d] group-hover:from-[#361318] group-hover:to-[#160c0f] border-[#7f1d1d] ${
                    hubSettings.cubeShimmer ? 'shimmer-pulse' : ''
                  } group-hover:border-[#ff4d4d] flex items-center justify-center ${getDragLiftClasses(
                    isDragging
                  )}`}
                >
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
              '--sway-dur': swayDur,
              '--sway-delay': swayDelay,
            } as React.CSSProperties;

            if (node.kind === 'link' && node.url) {
              return (
                <a
                  key={node.id}
                  ref={(el) => {
                    if (el) nodeElRefs.current.set(node.id, el);
                    else nodeElRefs.current.delete(node.id);
                  }}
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
                      ? 'z-50'
                      : 'z-20 transition-[left,top] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
                  }`}
                >
                  {innerCube}
                  {!isDragging && hubSettings.showTooltips && (
                    <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-0.5 rounded-md bg-[#ff4d4d] text-white font-mono text-[10px] font-semibold shadow-lg z-40">
                      {node.label}
                    </div>
                  )}
                </a>
              );
            }

            return (
              <button
                key={node.id}
                ref={(el) => {
                  if (el) nodeElRefs.current.set(node.id, el);
                  else nodeElRefs.current.delete(node.id);
                }}
                type="button"
                style={commonStyle}
                onPointerDown={(e) => startDrag(e, node, col, row, w, h, false)}
                onClick={(e) => {
                  if (justDraggedRef.current) return;
                  triggerCubeRipple(left, top, width, height);
                  if (node.kind === 'settings') {
                    setSettingsOpen((v) => !v);
                  } else if (node.kind === 'nav' && node.route && onNavigate) {
                    onNavigate(node.route, { x: e.clientX, y: e.clientY });
                  }
                }}
                className={`group absolute cursor-grab active:cursor-grabbing text-left ${
                  isDragging
                    ? 'z-50'
                    : 'z-20 transition-[left,top] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
                }`}
              >
                {innerCube}
                {!isDragging && hubSettings.showTooltips && (
                  <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-0.5 rounded-md bg-[#ff4d4d] text-white font-mono text-[10px] font-semibold shadow-lg z-40">
                    {node.label}
                  </div>
                )}
              </button>
            );
          }

          const isOption = node.kind === 'option';
          const isPanel = node.kind === 'panel';
          const isOptionExpanded = isOption && isExpanded;

          return (
            <div
              key={node.id}
              ref={(el) => {
                if (el) nodeElRefs.current.set(node.id, el);
                else nodeElRefs.current.delete(node.id);
              }}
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
              onPointerDown={(e) => startDrag(e, node, col, row, w, h, isExpanded)}
              onMouseEnter={() => {
                if (isExpanded && !isOptionExpanded && !isPanel) clearAutoClose(node.id);
              }}
              onMouseLeave={() => {
                if (isExpanded && !isOptionExpanded && !isPanel) scheduleAutoClose(node, col, row);
              }}
              onClick={(e) => {
                if (justDraggedRef.current) return;
                if (isOptionExpanded || isPanel) return;
                if (isOption && node.categoryId && activeSubHub) {
                  triggerCubeRipple(left, top, width, height);
                  setSubHubOpenId(node.id);
                  onNavigate?.(`#/${activeSubHub.id}/${node.categoryId}`, { x: e.clientX, y: e.clientY });
                  return;
                }
                if (!isExpanded && hubSettings.subHubTrigger === 'instant' && node.route && onNavigate) {
                  triggerCubeRipple(left, top, width, height);
                  onNavigate(node.route, { x: e.clientX, y: e.clientY });
                  return;
                }
                if (isExpanded) {
                  closeNode(node, col, row);
                } else {
                  openNode(node, col, row);
                }
              }}
              onDoubleClick={(e) => {
                if (justDraggedRef.current || isOptionExpanded) return;
                if (hubSettings.subHubTrigger === 'double-tap' && node.route && onNavigate) {
                  e.stopPropagation();
                  triggerCubeRipple(left, top, width, height);
                  onNavigate(node.route, { x: e.clientX, y: e.clientY });
                }
              }}
              className={`group absolute contain-layout ${
                isDragging
                  ? 'z-50 cursor-grabbing'
                  : isExpanded
                    ? 'z-30 cursor-grab transition-[left,top,width,height] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]'
                    : 'z-20 cursor-grab transition-[left,top,width,height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]'
              }`}
            >
              <div className={`w-full h-full ${!isExpanded && hubSettings.cubeSway ? 'animate-cube-sway' : ''}`}>
                <div
                  className={`w-full h-full rounded-[4px] border overflow-hidden transition-colors duration-200 ${getDragLiftClasses(
                    isDragging
                  )} ${
                    isExpanded
                      ? 'bg-gradient-to-br from-[#2a1014] via-[#150c0f] to-[#0b090b] border-[#ff4d4d] p-3 sm:p-4 flex flex-col justify-between shadow-[0_0_25px_rgba(255,77,77,0.18)]'
                      : `bg-gradient-to-br from-[#251013] via-[#140d10] to-[#0e0b0d] group-hover:from-[#361318] group-hover:to-[#160c0f] border-[#7f1d1d] ${
                          hubSettings.cubeShimmer ? 'shimmer-pulse' : ''
                        } group-hover:border-[#ff4d4d] flex items-center justify-center`
                  }`}
                >
                  {isPanel && node.panelId ? (
                    <SubHubPanelContent
                      panelId={node.panelId}
                      ytSelectedId={ytSelectedId}
                      onSelectYt={setYtSelectedId}
                      onNavigate={onNavigate}
                    />
                  ) : isOptionExpanded && node.categoryId && activeSubHub ? (
                    <SubHubStageContent
                      subHubId={activeSubHub.id}
                      categoryId={node.categoryId}
                      onNavigate={onNavigate}
                      onClose={() => setSubHubOpenId(null)}
                    />
                  ) : !isExpanded ? (
                    <>
                      <div className="flex flex-col items-center justify-center gap-1 p-1 text-center">
                        <NodeIcon
                          name={node.iconName}
                          className="w-4 h-4 text-neutral-200 group-hover:text-[#ff4d4d] transition-colors"
                        />
                        <span className="font-mono text-[9px] tracking-wider text-neutral-300">
                          {node.shape === '2x2' || isOption ? node.label : node.shortCode}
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
                              {node.subtitle}
                            </p>
                          </div>
                        </div>

                        {node.route && (
                          <span className="px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/10 font-mono text-[9px] text-neutral-400 shrink-0">
                            /{node.shortCode}
                          </span>
                        )}
                      </div>

                      <div className="my-1.5 min-h-0 flex-1 flex items-center">
                        {node.kind === 'clock' ? (
                          <LiveClockReadout
                            hour12={!hubSettings.clock24h}
                            showSeconds={hubSettings.clockSeconds}
                          />
                        ) : (
                          <p className="text-[11px] sm:text-xs text-neutral-300 leading-snug line-clamp-2">
                            {node.description}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col gap-1.5 shrink-0">
                        {hubSettings.showSubLinks && node.subLinks && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {node.subLinks.map((sub) =>
                              sub.route && onNavigate ? (
                                <button
                                  key={sub.label}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onNavigate(sub.route!, { x: e.clientX, y: e.clientY });
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-mono bg-neutral-800/90 hover:bg-neutral-700 text-neutral-200 transition-colors"
                                >
                                  <span>{sub.label}</span>
                                  <ArrowUpRight className="w-3 h-3 text-[#ff4d4d]" />
                                </button>
                              ) : (
                                <a
                                  key={sub.label}
                                  href={sub.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-mono bg-neutral-800/90 hover:bg-neutral-700 text-neutral-200 transition-colors"
                                >
                                  <span>{sub.label}</span>
                                  <ArrowUpRight className="w-3 h-3 text-[#ff4d4d]" />
                                </a>
                              )
                            )}
                          </div>
                        )}

                        {node.route && onNavigate && (
                          <div className="w-full">
                            {hubSettings.subHubTrigger === 'hold' ? (
                              <HoldToWarpButton
                                label={hubSettings.portalLabel}
                                shortCode={node.shortCode}
                                onTrigger={(origin) => onNavigate(node.route!, origin)}
                              />
                            ) : hubSettings.subHubTrigger === 'double-tap' ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onNavigate(node.route!, { x: e.clientX, y: e.clientY });
                                }}
                                className="w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-[#ff4d4d]/20 border border-dashed border-[#ff4d4d]/45 text-[10px] font-mono text-neutral-200 transition-colors"
                              >
                                <span>Double-click tile to {hubSettings.portalLabel}</span>
                                <ArrowUpRight className="w-3.5 h-3.5 text-[#ff4d4d]" />
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onNavigate(node.route!, { x: e.clientX, y: e.clientY });
                                }}
                                className="w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-[#ff4d4d]/15 hover:bg-[#ff4d4d] border border-[#ff4d4d]/50 text-white font-mono text-[11px] font-semibold transition-colors group/cta"
                              >
                                <span>
                                  {hubSettings.portalLabel} Â· {node.label}
                                </span>
                                <ArrowUpRight className="w-3.5 h-3.5 text-[#ff4d4d] group-hover/cta:text-white transition-colors" />
                              </button>
                            )}
                          </div>
                        )}

                        {node.url && !node.subLinks && !node.route && (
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

              {!isExpanded && !isDragging && hubSettings.showTooltips && (
                <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-0.5 rounded-md bg-[#ff4d4d] text-white font-mono text-[10px] font-semibold shadow-lg z-40">
                  {node.label}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
