export type PresetId = 'mosaic' | 'launchpad' | 'monochrome' | 'blueprint';

export interface PresetConfig {
  id: PresetId;
  name: string;
  tagline: string;
  bgClass: string;
  boardClass: string;
  emptyTileClass: string;
  activeTileClass: string;
  accentColor: string;
  glowRgb: string;
  showCoordinates?: boolean;
  isFramedBoard?: boolean;
  revealOnHover?: boolean;
}

export interface GridTileItem {
  id: string;
  kind: 'hero' | 'clock' | 'link' | 'status' | 'game';
  label: string;
  subtitle?: string;
  url?: string;
  /** Desktop 8-col grid placement */
  colStart: number;
  rowStart: number;
  colSpan: number;
  rowSpan: number;
  /** Color key for launchpad/mosaic accents */
  tone: 'amber' | 'coral' | 'sage' | 'sky' | 'rose' | 'sand';
  coord?: string;
  iconName?:
    | 'github'
    | 'youtube'
    | 'discord'
    | 'music'
    | 'gamepad'
    | 'folder'
    | 'sparkles'
    | 'mail'
    | 'compass';
}

export const PRESETS: PresetConfig[] = [
  {
    id: 'mosaic',
    name: '1. Warm Obsidian Mosaic',
    tagline: 'Seamless dark tile grid • Cursor proximity glow • Warm amber & rose accents',
    bgClass: 'bg-[#070709] text-stone-100',
    boardClass: 'max-w-5xl w-full',
    emptyTileClass: 'bg-[#0e0e12] border-[#18181f]',
    activeTileClass:
      'bg-[#131318] border-amber-500/30 hover:border-amber-400/80 shadow-[0_0_25px_rgba(245,158,11,0.08)]',
    accentColor: '#f59e0b',
    glowRgb: '245, 158, 11',
  },
  {
    id: 'launchpad',
    name: '2. Hardware Launchpad',
    tagline: 'Framed tactile pad • Mechanical press & ripple • Muted pastel LEDs',
    bgClass: 'bg-[#0b0b0e] text-zinc-100',
    boardClass:
      'max-w-4xl w-full p-4 sm:p-5 rounded-3xl bg-[#121217] border border-zinc-800/90 shadow-[0_25px_70px_rgba(0,0,0,0.75)]',
    emptyTileClass:
      'bg-[#18181f] border-[#22222b] rounded-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]',
    activeTileClass:
      'bg-[#1c1c24] border-zinc-700/80 rounded-xl shadow-[0_6px_0_#09090c,0_10px_20px_rgba(0,0,0,0.4)] active:translate-y-[3px] active:shadow-[0_2px_0_#09090c]',
    accentColor: '#a78bfa',
    glowRgb: '167, 139, 250',
    isFramedBoard: true,
  },
  {
    id: 'monochrome',
    name: '3. Monochrome + Coral Pop',
    tagline: 'Pure matte charcoal • Whisper-quiet at rest • Bold coral reveal on hover',
    bgClass: 'bg-[#050506] text-neutral-100',
    boardClass: 'max-w-5xl w-full',
    emptyTileClass: 'bg-[#0b0b0d] border-[#141418]',
    activeTileClass:
      'bg-[#111114] border-neutral-800 hover:border-[#ff4d4d] hover:bg-[#181113]',
    accentColor: '#ff4d4d',
    glowRgb: '255, 77, 77',
    revealOnHover: true,
  },
  {
    id: 'blueprint',
    name: '4. Blueprint Coordinates',
    tagline: 'Etched grid coordinates • Geometric markers • Warm gold & sand highlights',
    bgClass: 'bg-[#090a0d] text-slate-100',
    boardClass: 'max-w-5xl w-full',
    emptyTileClass: 'bg-[#0f1117] border-[#1a1d26]',
    activeTileClass:
      'bg-[#141720] border-amber-400/25 hover:border-amber-300/75',
    accentColor: '#eab308',
    glowRgb: '234, 179, 8',
    showCoordinates: true,
  },
];

/**
 * 8 columns × 5 rows desktop layout with generous negative-space tiles.
 */
export const GRID_COLS = 8;
export const GRID_ROWS = 5;

export const TILES: GridTileItem[] = [
  {
    id: 'hero',
    kind: 'hero',
    label: 'AtkJink',
    subtitle: 'Personal web hub — projects, socials & experiments.',
    colStart: 2,
    rowStart: 2,
    colSpan: 2,
    rowSpan: 2,
    tone: 'amber',
    coord: 'B2',
  },
  {
    id: 'clock',
    kind: 'clock',
    label: 'Local Time',
    colStart: 5,
    rowStart: 2,
    colSpan: 2,
    rowSpan: 1,
    tone: 'sand',
    coord: 'E2',
  },
  {
    id: 'status',
    kind: 'status',
    label: 'Currently',
    subtitle: 'Designing v2',
    colStart: 7,
    rowStart: 2,
    colSpan: 1,
    rowSpan: 1,
    tone: 'sage',
    coord: 'G2',
    iconName: 'sparkles',
  },
  {
    id: 'proj-1',
    kind: 'link',
    label: 'Projects',
    subtitle: 'Featured builds',
    url: 'https://github.com/AtkJink?tab=repositories',
    colStart: 4,
    rowStart: 3,
    colSpan: 2,
    rowSpan: 1,
    tone: 'coral',
    coord: 'D3',
    iconName: 'folder',
  },
  {
    id: 'github',
    kind: 'link',
    label: 'GitHub',
    subtitle: '@AtkJink',
    url: 'https://github.com/AtkJink',
    colStart: 6,
    rowStart: 3,
    colSpan: 1,
    rowSpan: 1,
    tone: 'sky',
    coord: 'F3',
    iconName: 'github',
  },
  {
    id: 'youtube',
    kind: 'link',
    label: 'YouTube',
    subtitle: 'Videos & edits',
    url: 'https://youtube.com',
    colStart: 7,
    rowStart: 3,
    colSpan: 1,
    rowSpan: 1,
    tone: 'rose',
    coord: 'G3',
    iconName: 'youtube',
  },
  {
    id: 'discord',
    kind: 'link',
    label: 'Discord',
    subtitle: 'Hangout',
    url: 'https://discord.com',
    colStart: 2,
    rowStart: 4,
    colSpan: 1,
    rowSpan: 1,
    tone: 'sky',
    coord: 'B4',
    iconName: 'discord',
  },
  {
    id: 'music',
    kind: 'link',
    label: 'Music',
    subtitle: 'Playlists',
    url: 'https://open.spotify.com',
    colStart: 3,
    rowStart: 4,
    colSpan: 1,
    rowSpan: 1,
    tone: 'sage',
    coord: 'C4',
    iconName: 'music',
  },
  {
    id: 'gaming',
    kind: 'link',
    label: 'Gaming',
    subtitle: 'Steam & stats',
    url: 'https://store.steampowered.com',
    colStart: 4,
    rowStart: 4,
    colSpan: 1,
    rowSpan: 1,
    tone: 'rose',
    coord: 'D4',
    iconName: 'gamepad',
  },
  {
    id: 'zedf',
    kind: 'link',
    label: 'zedf.co.uk',
    subtitle: "Brother's hub",
    url: 'https://zedf.co.uk/',
    colStart: 6,
    rowStart: 4,
    colSpan: 1,
    rowSpan: 1,
    tone: 'amber',
    coord: 'F4',
    iconName: 'compass',
  },
  {
    id: 'game-toggle',
    kind: 'game',
    label: 'Lights Out',
    subtitle: 'Mini-game',
    colStart: 7,
    rowStart: 4,
    colSpan: 1,
    rowSpan: 1,
    tone: 'coral',
    coord: 'G4',
    iconName: 'gamepad',
  },
];
