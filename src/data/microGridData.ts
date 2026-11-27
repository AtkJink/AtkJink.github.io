export interface MicroNode {
  id: string;
  kind: 'hero' | 'clock' | 'status' | 'link' | 'game';
  label: string;
  shortCode: string;
  subtitle: string;
  description: string;
  url?: string;
  /** Expanded Bento span (in micro-grid cells) */
  expandCols: number;
  expandRows: number;
  /** Relative position (0..1) on the viewport grid so it spreads across the screen */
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
      'A minimal, grid-first launchpad for my projects, socials, and experiments. Click any cube to expand it.',
    expandCols: 4,
    expandRows: 3,
    rx: 0.22,
    ry: 0.25,
    iconName: 'user',
  },
  {
    id: 'clock',
    kind: 'clock',
    label: 'Local Time',
    shortCode: 'CLK',
    subtitle: 'Live Clock',
    description: 'Current local time and date.',
    expandCols: 4,
    expandRows: 2,
    rx: 0.72,
    ry: 0.2,
    iconName: 'clock',
  },
  {
    id: 'status',
    kind: 'status',
    label: 'Status',
    shortCode: 'STS',
    subtitle: 'Designing v2',
    description: 'Click inside to cycle through current activity statuses.',
    expandCols: 3,
    expandRows: 2,
    rx: 0.85,
    ry: 0.35,
    iconName: 'sparkles',
  },
  {
    id: 'projects',
    kind: 'link',
    label: 'Projects',
    shortCode: 'PRJ',
    subtitle: 'Builds & Experiments',
    description: 'Selected web apps, tools, and repositories I am working on.',
    url: 'https://github.com/AtkJink?tab=repositories',
    expandCols: 4,
    expandRows: 3,
    rx: 0.48,
    ry: 0.42,
    iconName: 'folder',
    subLinks: [
      { label: 'All Repositories', url: 'https://github.com/AtkJink?tab=repositories', tag: 'GitHub' },
      { label: 'Hub Source', url: 'https://github.com/AtkJink/AtkJink.github.io', tag: 'Repo' },
    ],
  },
  {
    id: 'github',
    kind: 'link',
    label: 'GitHub',
    shortCode: 'GH',
    subtitle: '@AtkJink',
    description: 'Code repositories, commits, and open-source work.',
    url: 'https://github.com/AtkJink',
    expandCols: 3,
    expandRows: 2,
    rx: 0.15,
    ry: 0.55,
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
    expandCols: 3,
    expandRows: 2,
    rx: 0.68,
    ry: 0.58,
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
    expandCols: 3,
    expandRows: 2,
    rx: 0.28,
    ry: 0.72,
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
    expandCols: 3,
    expandRows: 2,
    rx: 0.45,
    ry: 0.78,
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
    expandCols: 3,
    expandRows: 2,
    rx: 0.62,
    ry: 0.8,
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
    expandCols: 3,
    expandRows: 2,
    rx: 0.82,
    ry: 0.68,
    iconName: 'compass',
  },
  {
    id: 'lights-out',
    kind: 'game',
    label: 'Lights Out',
    shortCode: 'LO',
    subtitle: 'Grid Puzzle',
    description: 'Turn the entire background grid into a playable Lights Out puzzle.',
    expandCols: 3,
    expandRows: 2,
    rx: 0.88,
    ry: 0.82,
    iconName: 'grid',
  },
];
