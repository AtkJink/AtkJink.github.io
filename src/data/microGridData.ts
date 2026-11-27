export type TileShape = '1x1' | '2x1' | '1x2' | '2x2' | 'L-bl' | 'L-br';

export interface MicroNode {
  id: string;
  kind: 'hero' | 'clock' | 'status' | 'link' | 'game';
  label: string;
  shortCode: string;
  subtitle: string;
  description: string;
  url?: string;
  shape: TileShape;
  /** Expanded Bento span (in micro-grid cells) */
  expandCols: number;
  expandRows: number;
  /** Relative anchor position (0..1) on the viewport grid */
  rx: number;
  ry: number;
  iconName:
    | 'user'
    | 'clock'
    | 'sparkles'
    | 'folder'
    | 'code'
    | 'play'
    | 'discord'
    | 'music'
    | 'gamepad'
    | 'compass'
    | 'grid';
  subLinks?: { label: string; url: string; tag: string }[];
}

export const MICRO_NODES: MicroNode[] = [
  {
    id: 'hero',
    kind: 'hero',
    label: 'AtkJink',
    shortCode: 'AJ',
    subtitle: 'Personal Web Hub',
    description:
      'A minimal, grid-first launchpad for my projects, socials, and experiments. Click any shape to expand it.',
    shape: '2x2',
    expandCols: 4,
    expandRows: 3,
    rx: 0.08,
    ry: 0.1,
    iconName: 'user',
  },
  {
    id: 'projects',
    kind: 'link',
    label: 'Projects',
    shortCode: 'PRJ',
    subtitle: 'Builds & Experiments',
    description: 'Selected web apps, tools, and repositories I am working on.',
    url: 'https://github.com/AtkJink?tab=repositories',
    shape: 'L-bl',
    expandCols: 4,
    expandRows: 3,
    rx: 0.42,
    ry: 0.14,
    iconName: 'folder',
    subLinks: [
      { label: 'All Repositories', url: 'https://github.com/AtkJink?tab=repositories', tag: 'GitHub' },
      { label: 'Hub Source', url: 'https://github.com/AtkJink/AtkJink.github.io', tag: 'Repo' },
    ],
  },
  {
    id: 'clock',
    kind: 'clock',
    label: 'Local Time',
    shortCode: 'CLK',
    subtitle: 'Live Clock',
    description: 'Current local time and date.',
    shape: '2x1',
    expandCols: 3,
    expandRows: 2,
    rx: 0.74,
    ry: 0.1,
    iconName: 'clock',
  },
  {
    id: 'status',
    kind: 'status',
    label: 'Status',
    shortCode: 'STS',
    subtitle: 'Designing v2',
    description: 'Click inside to cycle through current activity statuses.',
    shape: '1x1',
    expandCols: 3,
    expandRows: 2,
    rx: 0.88,
    ry: 0.34,
    iconName: 'sparkles',
  },
  {
    id: 'github',
    kind: 'link',
    label: 'GitHub',
    shortCode: 'GH',
    subtitle: '@AtkJink',
    description: 'Code repositories, commits, and open-source work.',
    url: 'https://github.com/AtkJink',
    shape: '1x2',
    expandCols: 3,
    expandRows: 2,
    rx: 0.1,
    ry: 0.5,
    iconName: 'code',
  },
  {
    id: 'youtube',
    kind: 'link',
    label: 'YouTube',
    shortCode: 'YT',
    subtitle: 'Videos & Edits',
    description: 'Channel uploads, playlists, and video projects.',
    url: 'https://youtube.com',
    shape: '2x1',
    expandCols: 3,
    expandRows: 2,
    rx: 0.64,
    ry: 0.48,
    iconName: 'play',
  },
  {
    id: 'discord',
    kind: 'link',
    label: 'Discord',
    shortCode: 'DC',
    subtitle: 'Community & Chat',
    description: 'Hangout server and direct contact.',
    url: 'https://discord.com',
    shape: '1x1',
    expandCols: 3,
    expandRows: 2,
    rx: 0.25,
    ry: 0.74,
    iconName: 'discord',
  },
  {
    id: 'music',
    kind: 'link',
    label: 'Music',
    shortCode: 'SP',
    subtitle: 'Playlists & Audio',
    description: 'Curated playlists and what I listen to while building.',
    url: 'https://open.spotify.com',
    shape: 'L-br',
    expandCols: 3,
    expandRows: 2,
    rx: 0.44,
    ry: 0.7,
    iconName: 'music',
  },
  {
    id: 'gaming',
    kind: 'link',
    label: 'Gaming',
    shortCode: 'GM',
    subtitle: 'Steam & Profiles',
    description: 'Games I play, stats, and community profiles.',
    url: 'https://store.steampowered.com',
    shape: '1x1',
    expandCols: 3,
    expandRows: 2,
    rx: 0.66,
    ry: 0.76,
    iconName: 'gamepad',
  },
  {
    id: 'zedf',
    kind: 'link',
    label: 'zedf.co.uk',
    shortCode: 'ZD',
    subtitle: "Brother's Hub",
    description: "w1ll0w's personal site, tools, and browser arcade.",
    url: 'https://zedf.co.uk/',
    shape: '1x1',
    expandCols: 3,
    expandRows: 2,
    rx: 0.84,
    ry: 0.6,
    iconName: 'compass',
  },
  {
    id: 'lights-out',
    kind: 'game',
    label: 'Lights Out',
    shortCode: 'LO',
    subtitle: 'Grid Puzzle',
    description: 'Turn the entire background grid into a playable Lights Out puzzle.',
    shape: '1x1',
    expandCols: 3,
    expandRows: 2,
    rx: 0.88,
    ry: 0.82,
    iconName: 'grid',
  },
];

export function getShapeBaseSpan(shape: TileShape): { w: number; h: number } {
  switch (shape) {
    case '2x1':
      return { w: 2, h: 1 };
    case '1x2':
      return { w: 1, h: 2 };
    case '2x2':
    case 'L-bl':
    case 'L-br':
      return { w: 2, h: 2 };
    case '1x1':
    default:
      return { w: 1, h: 1 };
  }
}

/**
 * Returns the exact relative cell offsets occupied by a shape.
 * L-shapes occupy 3 of 4 cells in a 2x2 box, leaving 1 corner for a real filler cube.
 */
export function getShapeOccupiedOffsets(
  shape: TileShape,
  isExpanded: boolean,
  expandCols: number,
  expandRows: number
): [number, number][] {
  if (isExpanded) {
    const cells: [number, number][] = [];
    for (let dy = 0; dy < expandRows; dy++) {
      for (let dx = 0; dx < expandCols; dx++) {
        cells.push([dx, dy]);
      }
    }
    return cells;
  }

  switch (shape) {
    case 'L-bl':
      // Bottom-left L: (0,0), (0,1), (1,1) — leaves (1,0) open
      return [
        [0, 0],
        [0, 1],
        [1, 1],
      ];
    case 'L-br':
      // Bottom-right L: (1,0), (0,1), (1,1) — leaves (0,0) open
      return [
        [1, 0],
        [0, 1],
        [1, 1],
      ];
    case '2x1':
      return [
        [0, 0],
        [1, 0],
      ];
    case '1x2':
      return [
        [0, 0],
        [0, 1],
      ];
    case '2x2':
      return [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ];
    case '1x1':
    default:
      return [[0, 0]];
  }
}
