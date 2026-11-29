export type TileShape = '1x1' | '2x1' | '1x2' | '2x2' | 'L-bl' | 'L-br';

export type SubHubId = 'workshop' | 'gaming' | 'youtube' | 'socials';

export type WorkshopCategoryId = 'art' | 'wallpapers' | 'games' | 'mods';

export interface MicroNode {
  id: string;
  kind: 'hero' | 'clock' | 'link' | 'settings' | 'nav' | 'option' | 'stage' | 'panel';
  label: string;
  shortCode: string;
  subtitle: string;
  description: string;
  url?: string;
  route?: string;
  categoryId?: string;
  panelId?: string;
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
    | 'settings'
    | 'palette'
    | 'image'
    | 'cpu'
    | 'arrow-left'
    | 'sparkles';
  subLinks?: { label: string; url: string; tag: string; route?: string }[];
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
    route: '#/workshop',
    shape: 'L-bl',
    expandCols: 4,
    expandRows: 3,
    rx: 0.4,
    ry: 0.14,
    iconName: 'wrench',
    subLinks: [
      { label: 'Art Showcase', url: '#/workshop/art', route: '#/workshop/art', tag: 'Art' },
      { label: 'Wallpapers', url: '#/workshop/wallpapers', route: '#/workshop/wallpapers', tag: 'Visuals' },
      { label: 'Games', url: '#/workshop/games', route: '#/workshop/games', tag: 'Builds' },
      { label: 'Mods', url: '#/workshop/mods', route: '#/workshop/mods', tag: 'Mods' },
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
    description: 'My main gaming accounts, stats, and setup.',
    route: '#/gaming',
    shape: '1x2',
    expandCols: 4,
    expandRows: 3,
    rx: 0.12,
    ry: 0.56,
    iconName: 'gamepad',
    subLinks: [
      { label: 'Steam Profile', url: 'https://store.steampowered.com', route: '#/gaming/steam', tag: 'Steam' },
      { label: 'osu! Profile', url: 'https://osu.ppy.sh', route: '#/gaming/osu', tag: 'osu!' },
    ],
  },
  {
    id: 'youtube',
    kind: 'link',
    label: 'YouTube',
    shortCode: 'YT',
    subtitle: 'Main & VOD Channels',
    description: 'Edited videos, highlights, and full stream VOD archives.',
    route: '#/youtube',
    shape: '2x1',
    expandCols: 4,
    expandRows: 3,
    rx: 0.68,
    ry: 0.44,
    iconName: 'play',
    subLinks: [
      { label: 'Main Channel', url: 'https://youtube.com', route: '#/youtube/main', tag: 'Main' },
      { label: 'VOD Channel', url: 'https://youtube.com', route: '#/youtube/vods', tag: 'VODs' },
    ],
  },
  {
    id: 'socials',
    kind: 'link',
    label: 'Socials',
    shortCode: 'SOC',
    subtitle: 'Connect & Links',
    description: 'Where to find me, chat, or reach out directly.',
    route: '#/socials',
    shape: 'L-br',
    expandCols: 4,
    expandRows: 3,
    rx: 0.42,
    ry: 0.64,
    iconName: 'users',
    subLinks: [
      { label: 'Discord', url: 'https://discord.com', route: '#/socials/discord', tag: 'Chat' },
      { label: 'Twitch', url: 'https://twitch.tv', route: '#/socials/twitch', tag: 'Stream' },
      { label: 'GitHub', url: 'https://github.com/AtkJink', route: '#/socials/github', tag: 'Code' },
      { label: 'Email', url: 'mailto:hello@example.com', route: '#/socials/contact', tag: 'Mail' },
    ],
  },

  // --- Direct 1x1 Cubes ---
  {
    id: 'anilist',
    kind: 'link',
    label: 'AniList',
    shortCode: 'ANI',
    subtitle: 'Anime & Manga',
    description: 'AniList profile, seasonal watchlist, and favorites.',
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
    subtitle: 'Spotify & Audio',
    description: 'Favorite tracks, playlists, and current rotation.',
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
    id: 'wipe-lab',
    kind: 'nav',
    label: 'Wipe Lab',
    shortCode: 'LAB',
    subtitle: 'Transition Playground',
    description: 'Test and tune the screen wipe ripple transition.',
    route: '#/wipe-lab',
    shape: '1x1',
    expandCols: 3,
    expandRows: 2,
    rx: 0.78,
    ry: 0.84,
    iconName: 'sparkles',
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

export interface SubHubCategoryItem {
  id: string;
  title: string;
  tag: string;
  meta: string;
  summary: string;
  aspect?: string;
  url?: string;
  actionLabel?: string;
}

export interface SubHubCategoryContent {
  id: string;
  title: string;
  shortCode: string;
  subtitle: string;
  description: string;
  items: SubHubCategoryItem[];
}

export interface SubHubConfig {
  id: SubHubId;
  title: string;
  shortCode: string;
  subtitle: string;
  defaultCategory: string;
  categories: Record<string, SubHubCategoryContent>;
  nodes: MicroNode[];
}

export interface WorkshopShowcaseItem extends SubHubCategoryItem {}
export interface WorkshopCategoryContent extends SubHubCategoryContent {
  id: WorkshopCategoryId;
}

export const WORKSHOP_SHOWCASE_DATA: Record<WorkshopCategoryId, WorkshopCategoryContent> = {
  art: {
    id: 'art',
    title: 'Art Showcase',
    shortCode: 'ART',
    subtitle: 'Illustrations, Sketches & Pixel Work',
    description: 'Placeholder gallery for digital drawings, character studies, and visual experiments.',
    items: [
      {
        id: 'art-1',
        title: 'Crimson Study 01',
        tag: 'Illustration',
        meta: 'Placeholder · 2026',
        summary: 'Monochrome character & lighting study with coral accents.',
        aspect: '16:9',
      },
      {
        id: 'art-2',
        title: 'Gridline Concept',
        tag: 'Concept',
        meta: 'Placeholder · 2026',
        summary: 'Minimalist UI/environment keyframe sketch.',
        aspect: '4:3',
      },
      {
        id: 'art-3',
        title: 'Sprite Sheet Draft',
        tag: 'Pixel',
        meta: 'Placeholder · 2026',
        summary: 'Animated idle & dash frames for small game experiments.',
        aspect: '1:1',
      },
      {
        id: 'art-4',
        title: 'Poster Layout Test',
        tag: 'Graphic',
        meta: 'Placeholder · 2026',
        summary: 'Typography and dark-surface composition test.',
        aspect: '3:4',
      },
    ],
  },
  wallpapers: {
    id: 'wallpapers',
    title: 'Wallpapers',
    shortCode: 'WLP',
    subtitle: 'Desktop, Ultrawide & Live Loops',
    description: 'Placeholder collection for custom wallpapers, dual-monitor setups, and animated scenes.',
    items: [
      {
        id: 'wlp-1',
        title: 'Ember Grid 4K',
        tag: '3840×2160',
        meta: 'Placeholder · Static',
        summary: 'Dark geometric grid wallpaper with subtle coral glow.',
        aspect: '16:9',
      },
      {
        id: 'wlp-2',
        title: 'Nocturne Horizon',
        tag: '3440×1440',
        meta: 'Placeholder · Ultrawide',
        summary: 'Minimal night skyline tuned for OLED displays.',
        aspect: '21:9',
      },
      {
        id: 'wlp-3',
        title: 'Pulse Drift Loop',
        tag: 'Wallpaper Engine',
        meta: 'Placeholder · 60fps',
        summary: 'Reactive ambient shader loop matching the hub backdrop.',
        aspect: '16:9',
      },
      {
        id: 'wlp-4',
        title: 'Monolith Minimal',
        tag: '2560×1440',
        meta: 'Placeholder · Static',
        summary: 'Clean center-weighted wallpaper for minimal desktops.',
        aspect: '16:9',
      },
    ],
  },
  games: {
    id: 'games',
    title: 'Games',
    shortCode: 'GAM',
    subtitle: 'Prototypes, Jam Builds & Experiments',
    description: 'Placeholder shelf for playable prototypes, game jam entries, and mechanics tests.',
    items: [
      {
        id: 'gam-1',
        title: 'Gridshift Prototype',
        tag: 'Puzzle / Action',
        meta: 'Placeholder · v0.1',
        summary: 'Sliding-tile arena prototype with chain-reaction blocks.',
        aspect: '16:9',
      },
      {
        id: 'gam-2',
        title: 'Signal Echo',
        tag: 'Rhythm / Arcade',
        meta: 'Placeholder · Jam Build',
        summary: 'Short neon-crimson timing experiment built in 48 hours.',
        aspect: '16:9',
      },
      {
        id: 'gam-3',
        title: 'Micro Dungeon',
        tag: 'Roguelike',
        meta: 'Placeholder · WIP',
        summary: 'Turn-based tactical sandbox on a compact 8×8 board.',
        aspect: '1:1',
      },
    ],
  },
  mods: {
    id: 'mods',
    title: 'Mods',
    shortCode: 'MOD',
    subtitle: 'Game Tweaks, Skins & Custom Packs',
    description: 'Placeholder index for custom mods, UI skins, sound packs, and config tweaks.',
    items: [
      {
        id: 'mod-1',
        title: 'Coral HUD Skin',
        tag: 'osu! / UI',
        meta: 'Placeholder · Skin',
        summary: 'Minimalist dark + #ff4d4d gameplay skin with crisp hitcircles.',
        aspect: '16:9',
      },
      {
        id: 'mod-2',
        title: 'QoL Tweaks Pack',
        tag: 'Utility Mod',
        meta: 'Placeholder · v1.0',
        summary: 'Lightweight quality-of-life patches and keybind presets.',
        aspect: '16:9',
      },
      {
        id: 'mod-3',
        title: 'Shader Preset Pack',
        tag: 'Visuals',
        meta: 'Placeholder · Config',
        summary: 'Balanced contrast and bloom presets for darker atmospheres.',
        aspect: '16:9',
      },
    ],
  },
};

export const WORKSHOP_NODES: MicroNode[] = [
  // Back to Main Hub (top-left)
  {
    id: 'back-hub',
    kind: 'nav',
    label: 'Main Hub',
    shortCode: 'HUB',
    subtitle: 'Return',
    description: 'Go back to the main AtkJink hub.',
    route: '#/',
    shape: '1x1',
    expandCols: 2,
    expandRows: 2,
    rx: 0.04,
    ry: 0.06,
    iconName: 'arrow-left',
  },
  // Left side options (morph into main screen when opened)
  {
    id: 'ws-art',
    kind: 'option',
    categoryId: 'art',
    label: 'Art Showcase',
    shortCode: 'ART',
    subtitle: 'Illustrations',
    description: 'Switch showcase to Art.',
    shape: '2x2',
    expandCols: 10,
    expandRows: 7,
    rx: 0.07,
    ry: 0.24,
    iconName: 'palette',
  },
  {
    id: 'ws-wallpapers',
    kind: 'option',
    categoryId: 'wallpapers',
    label: 'Wallpapers',
    shortCode: 'WLP',
    subtitle: 'Desktop & Loops',
    description: 'Switch showcase to Wallpapers.',
    shape: '2x2',
    expandCols: 10,
    expandRows: 7,
    rx: 0.07,
    ry: 0.68,
    iconName: 'image',
  },
  // Right side options (morph into main screen when opened)
  {
    id: 'ws-games',
    kind: 'option',
    categoryId: 'games',
    label: 'Games',
    shortCode: 'GAM',
    subtitle: 'Builds & Prototypes',
    description: 'Switch showcase to Games.',
    shape: '2x1',
    expandCols: 10,
    expandRows: 7,
    rx: 0.9,
    ry: 0.26,
    iconName: 'gamepad',
  },
  {
    id: 'ws-mods',
    kind: 'option',
    categoryId: 'mods',
    label: 'Mods',
    shortCode: 'MOD',
    subtitle: 'Skins & Tweaks',
    description: 'Switch showcase to Mods.',
    shape: '2x2',
    expandCols: 10,
    expandRows: 7,
    rx: 0.9,
    ry: 0.68,
    iconName: 'cpu',
  },
  // Settings cube (bottom-right)
  {
    id: 'wipe-lab',
    kind: 'nav',
    label: 'Wipe Lab',
    shortCode: 'LAB',
    subtitle: 'Transition Playground',
    description: 'Test and tune the screen wipe ripple transition.',
    route: '#/wipe-lab',
    shape: '1x1',
    expandCols: 3,
    expandRows: 2,
    rx: 0.78,
    ry: 0.84,
    iconName: 'sparkles',
  },
  {
    id: 'settings',
    kind: 'settings',
    label: 'Settings',
    shortCode: 'SET',
    subtitle: 'Sub-Hub Preferences',
    description: 'Customize carry effects and reset layout.',
    shape: '1x1',
    expandCols: 3,
    expandRows: 2,
    rx: 0.94,
    ry: 0.9,
    iconName: 'settings',
  },
];

function makeSubHubNodes(subtitle: string, optionNodes: MicroNode[]): MicroNode[] {
  return [
    {
      id: 'back-hub',
      kind: 'nav',
      label: 'Main Hub',
      shortCode: 'HUB',
      subtitle: 'Return',
      description: 'Go back to the main AtkJink hub.',
      route: '#/',
      shape: '1x1',
      expandCols: 2,
      expandRows: 2,
      rx: 0.04,
      ry: 0.06,
      iconName: 'arrow-left',
    },
    ...optionNodes,
    {
      id: 'wipe-lab',
      kind: 'nav',
      label: 'Wipe Lab',
      shortCode: 'LAB',
      subtitle: 'Transition Playground',
      description: 'Test and tune the screen wipe ripple transition.',
      route: '#/wipe-lab',
      shape: '1x1',
      expandCols: 3,
      expandRows: 2,
      rx: 0.78,
      ry: 0.84,
      iconName: 'sparkles',
    },
    {
      id: 'settings',
      kind: 'settings',
      label: 'Settings',
      shortCode: 'SET',
      subtitle,
      description: 'Customize hub interactions, triggers, and visuals.',
      shape: '1x1',
      expandCols: 3,
      expandRows: 2,
      rx: 0.94,
      ry: 0.9,
      iconName: 'settings',
    },
  ];
}

export const SUB_HUBS: Record<SubHubId, SubHubConfig> = {
  workshop: {
    id: 'workshop',
    title: 'Workshop',
    shortCode: 'WRK',
    subtitle: 'Art, Wallpapers, Games & Mods',
    defaultCategory: 'art',
    categories: WORKSHOP_SHOWCASE_DATA,
    nodes: WORKSHOP_NODES,
  },
  gaming: {
    id: 'gaming',
    title: 'Gaming',
    shortCode: 'GAM',
    subtitle: 'Command Console · Profiles & Rig',
    defaultCategory: 'steam',
    categories: {},
    nodes: makeSubHubNodes('Gaming Console', [
      {
        id: 'gam-banner',
        kind: 'panel',
        panelId: 'gaming-banner',
        label: 'Gaming Console',
        shortCode: 'HUD',
        subtitle: 'AtkJink · PC & Rhythm',
        description: 'Live gaming telemetry, profiles, and active rotation.',
        shape: '2x1',
        expandCols: 8,
        expandRows: 2,
        rx: 0.45,
        ry: 0.06,
        iconName: 'gamepad',
      },
      {
        id: 'gam-steam',
        kind: 'panel',
        panelId: 'gaming-steam',
        label: 'Steam Profile',
        shortCode: 'STM',
        subtitle: 'Library & Rotation',
        description: 'Steam community profile, recent hours, and 100% badges.',
        url: 'https://store.steampowered.com',
        shape: '2x2',
        expandCols: 5,
        expandRows: 4,
        rx: 0.1,
        ry: 0.34,
        iconName: 'gamepad',
      },
      {
        id: 'gam-osu',
        kind: 'panel',
        panelId: 'gaming-osu',
        label: 'osu! Profile',
        shortCode: 'OSU',
        subtitle: 'Standard · Rhythm',
        description: 'osu! rank, accuracy, top plays, and custom skin.',
        url: 'https://osu.ppy.sh',
        shape: '2x2',
        expandCols: 5,
        expandRows: 4,
        rx: 0.84,
        ry: 0.34,
        iconName: 'sparkles',
      },
      {
        id: 'gam-loadout',
        kind: 'panel',
        panelId: 'gaming-loadout',
        label: 'Setup & Rig',
        shortCode: 'RIG',
        subtitle: 'Peripherals & Specs',
        description: 'Daily desk hardware, mouse DPI, and display.',
        shape: '2x1',
        expandCols: 5,
        expandRows: 3,
        rx: 0.14,
        ry: 0.84,
        iconName: 'cpu',
      },
      {
        id: 'gam-clips',
        kind: 'panel',
        panelId: 'gaming-clips',
        label: 'Clips & Runs',
        shortCode: 'CLP',
        subtitle: 'Highlights Archive',
        description: 'Saved match clips, PBs, and boss clears.',
        shape: '2x1',
        expandCols: 5,
        expandRows: 3,
        rx: 0.72,
        ry: 0.84,
        iconName: 'play',
      },
    ]),
  },
  youtube: {
    id: 'youtube',
    title: 'YouTube',
    shortCode: 'YT',
    subtitle: 'Studio Monitor · Main & VODs',
    defaultCategory: 'main',
    categories: {},
    nodes: makeSubHubNodes('YouTube Studio', [
      {
        id: 'yt-player',
        kind: 'panel',
        panelId: 'youtube-player',
        label: 'Studio Monitor',
        shortCode: 'PLAY',
        subtitle: 'Featured Upload Preview',
        description: 'Widescreen channel showcase & video preview.',
        url: 'https://youtube.com',
        shape: '2x2',
        expandCols: 8,
        expandRows: 6,
        rx: 0.16,
        ry: 0.24,
        iconName: 'play',
      },
      {
        id: 'yt-queue',
        kind: 'panel',
        panelId: 'youtube-queue',
        label: 'Upload Queue',
        shortCode: 'LIST',
        subtitle: 'Main & VODs Feed',
        description: 'Recent uploads, devlogs, and stream archives.',
        shape: '2x2',
        expandCols: 5,
        expandRows: 6,
        rx: 0.88,
        ry: 0.24,
        iconName: 'tv',
      },
      {
        id: 'yt-dock',
        kind: 'panel',
        panelId: 'youtube-dock',
        label: 'Channel Dock',
        shortCode: 'CH',
        subtitle: 'Quick Links & Series',
        description: 'Jump directly to Main Channel or VOD Archive.',
        url: 'https://youtube.com',
        shape: '2x1',
        expandCols: 8,
        expandRows: 2,
        rx: 0.26,
        ry: 0.88,
        iconName: 'sparkles',
      },
    ]),
  },
  socials: {
    id: 'socials',
    title: 'Socials',
    shortCode: 'SOC',
    subtitle: 'Connect Deck · Copy & Launch',
    defaultCategory: 'discord',
    categories: {},
    nodes: makeSubHubNodes('Socials Deck', [
      {
        id: 'soc-bio',
        kind: 'panel',
        panelId: 'socials-bio',
        label: 'Connect with AtkJink',
        shortCode: 'BIO',
        subtitle: 'Online · Open to Collabs',
        description: 'Pick a platform below to copy my handle or jump straight in.',
        shape: '2x1',
        expandCols: 6,
        expandRows: 2,
        rx: 0.48,
        ry: 0.08,
        iconName: 'users',
      },
      {
        id: 'soc-discord',
        kind: 'panel',
        panelId: 'socials-discord',
        label: 'Discord',
        shortCode: 'DSC',
        subtitle: 'Community & DMs',
        description: 'Hangout server & direct handle.',
        url: 'https://discord.com',
        shape: '2x2',
        expandCols: 4,
        expandRows: 3,
        rx: 0.08,
        ry: 0.46,
        iconName: 'users',
      },
      {
        id: 'soc-github',
        kind: 'panel',
        panelId: 'socials-github',
        label: 'GitHub',
        shortCode: 'GH',
        subtitle: 'Open Source & Hub',
        description: 'Repositories, commits, and web builds.',
        url: 'https://github.com/AtkJink',
        shape: '2x2',
        expandCols: 4,
        expandRows: 3,
        rx: 0.5,
        ry: 0.46,
        iconName: 'cpu',
      },
      {
        id: 'soc-twitch',
        kind: 'panel',
        panelId: 'socials-twitch',
        label: 'Twitch',
        shortCode: 'TTV',
        subtitle: 'Livestreams',
        description: 'Gaming, art, and late-night dev streams.',
        url: 'https://twitch.tv',
        shape: '2x2',
        expandCols: 4,
        expandRows: 3,
        rx: 0.92,
        ry: 0.46,
        iconName: 'tv',
      },
      {
        id: 'soc-email',
        kind: 'panel',
        panelId: 'socials-email',
        label: 'Direct Email',
        shortCode: 'MAIL',
        subtitle: 'Inquiries & Hello',
        description: 'Copy email address or open your mail client.',
        url: 'mailto:hello@example.com',
        shape: '2x1',
        expandCols: 5,
        expandRows: 2,
        rx: 0.45,
        ry: 0.86,
        iconName: 'user',
      },
    ]),
  },
};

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
