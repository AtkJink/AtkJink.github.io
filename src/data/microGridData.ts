export type TileShape = '1x1' | '2x1' | '1x2' | '2x2' | 'L-bl' | 'L-br';

export interface MicroNode {
  id: string;
  kind: 'hero' | 'clock' | 'link' | 'settings';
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
    | 'wrench'
    | 'users'
    | 'play'
    | 'gamepad'
    | 'tv'
    | 'music'
    | 'compass'
    | 'settings';
  subLinks?: { label: string; url: string; tag: string }[];
}

export const MICRO_NODES: MicroNode[] = [
  // --- Larger Expandable Shapes ---
  {
    id: 'hero',
    kind: 'hero',
    label: 'AtkJink',
    shortCode: 'AJ',
    subtitle: 'Personal Web Hub',
    description:
      'A minimal, grid-first launchpad for my workshop, socials, gaming, and favorite corners of the web.',
    shape: '2x2',
    expandCols: 4,
    expandRows: 3,
    rx: 0.08,
    ry: 0.12,
    iconName: 'user',
  },
  {
    id: 'workshop',
    kind: 'link',
    label: 'Workshop',
    shortCode: 'WRK',
    subtitle: 'Art, Wallpapers, Games & Mods',
    description: 'Creative showcases and things I have built or customized.',
    shape: 'L-bl',
    expandCols: 4,
    expandRows: 3,
    rx: 0.4,
    ry: 0.14,
    iconName: 'wrench',
    subLinks: [
      { label: 'Art Showcase', url: 'https://github.com/AtkJink', tag: 'Art' },
      { label: 'Wallpapers', url: 'https://github.com/AtkJink', tag: 'Visuals' },
      { label: 'Games', url: 'https://github.com/AtkJink', tag: 'Builds' },
      { label: 'Mods', url: 'https://github.com/AtkJink', tag: 'Mods' },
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
    expandCols: 4,
    expandRows: 2,
    rx: 0.76,
    ry: 0.12,
    iconName: 'clock',
  },
  {
    id: 'gaming',
    kind: 'link',
    label: 'Gaming',
    shortCode: 'GAM',
    subtitle: 'Profiles & Trackers',
    description: 'My main gaming accounts and stats.',
    shape: '1x2',
    expandCols: 4,
    expandRows: 3,
    rx: 0.12,
    ry: 0.56,
    iconName: 'gamepad',
    subLinks: [
      { label: 'Steam Profile', url: 'https://store.steampowered.com', tag: 'Steam' },
      { label: 'osu! Profile', url: 'https://osu.ppy.sh', tag: 'osu!' },
    ],
  },
  {
    id: 'youtube',
    kind: 'link',
    label: 'YouTube',
    shortCode: 'YT',
    subtitle: 'Main & VOD Channels',
    description: 'Edited videos, highlights, and full stream VOD archives.',
    shape: '2x1',
    expandCols: 4,
    expandRows: 3,
    rx: 0.68,
    ry: 0.44,
    iconName: 'play',
    subLinks: [
      { label: 'Main Channel', url: 'https://youtube.com', tag: 'Main' },
      { label: 'VOD Channel', url: 'https://youtube.com', tag: 'VODs' },
    ],
  },
  {
    id: 'socials',
    kind: 'link',
    label: 'Socials',
    shortCode: 'SOC',
    subtitle: 'Connect & Links',
    description: 'Where to find me, chat, or reach out directly.',
    shape: 'L-br',
    expandCols: 4,
    expandRows: 3,
    rx: 0.42,
    ry: 0.64,
    iconName: 'users',
    subLinks: [
      { label: 'Discord', url: 'https://discord.com', tag: 'Chat' },
      { label: 'Twitch', url: 'https://twitch.tv', tag: 'Stream' },
      { label: 'GitHub', url: 'https://github.com/AtkJink', tag: 'Code' },
      { label: 'Email', url: 'mailto:hello@example.com', tag: 'Mail' },
    ],
  },

  // --- Direct 1x1 Cubes ---
  {
    id: 'anilist',
    kind: 'link',
    label: 'AniList',
    shortCode: 'ANI',
    subtitle: 'Anime & Manga',
    description: 'AniList profile and watchlist.',
    url: 'https://anilist.co',
    shape: '1x1',
    expandCols: 3,
    expandRows: 2,
    rx: 0.25,
    ry: 0.82,
    iconName: 'tv',
  },
  {
    id: 'liked-songs',
    kind: 'link',
    label: 'Liked Songs',
    shortCode: 'MUS',
    subtitle: 'Spotify',
    description: 'Favorite tracks and playlists.',
    url: 'https://open.spotify.com',
    shape: '1x1',
    expandCols: 3,
    expandRows: 2,
    rx: 0.65,
    ry: 0.78,
    iconName: 'music',
  },
  {
    id: 'zedf',
    kind: 'link',
    label: 'zedf.co.uk',
    shortCode: 'ZED',
    subtitle: "Brother's Website",
    description: "w1ll0w's personal site, tools, and arcade.",
    url: 'https://zedf.co.uk/',
    shape: '1x1',
    expandCols: 3,
    expandRows: 2,
    rx: 0.84,
    ry: 0.62,
    iconName: 'compass',
  },
  {
    id: 'settings',
    kind: 'settings',
    label: 'Settings',
    shortCode: 'SET',
    subtitle: 'Hub Preferences',
    description: 'Customize carry effects and reset layout.',
    shape: '1x1',
    expandCols: 3,
    expandRows: 2,
    rx: 0.88,
    ry: 0.84,
    iconName: 'settings',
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
      return [
        [0, 0],
        [0, 1],
        [1, 1],
      ];
    case 'L-br':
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
