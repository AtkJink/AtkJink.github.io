export type TileShape = '1x1' | '2x1' | '1x2' | '2x2' | 'L-bl' | 'L-br';

export type SubHubId =
  | 'workshop'
  | 'gaming'
  | 'youtube'
  | 'socials'
  | 'anilist'
  | 'music'
  | 'zedf';

export type WorkshopCategoryId = 'art' | 'wallpapers' | 'games' | 'mods';

export interface MicroNode {
  id: string;
  kind: 'hero' | 'clock' | 'link' | 'settings' | 'nav' | 'option' | 'stage';
  label: string;
  shortCode: string;
  subtitle: string;
  description: string;
  url?: string;
  route?: string;
  categoryId?: string;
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
    route: '#/anilist',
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
    route: '#/music',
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
    route: '#/zedf',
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
    subtitle: 'Profiles, Trackers & Loadout',
    defaultCategory: 'steam',
    categories: {
      steam: {
        id: 'steam',
        title: 'Steam Profile',
        shortCode: 'STM',
        subtitle: 'Library, Achievements & Recent Hours',
        description: 'Placeholder hub for Steam profile stats, favorite titles, and completion badges.',
        items: [
          {
            id: 'steam-1',
            title: 'Steam Community Profile',
            tag: 'Profile',
            meta: 'Placeholder · PC',
            summary: 'Main Steam account, level, showcase badges, and friend code.',
            aspect: 'Steam',
            url: 'https://store.steampowered.com',
            actionLabel: 'Open Steam',
          },
          {
            id: 'steam-2',
            title: 'Current Rotation',
            tag: 'Playing',
            meta: 'Placeholder · 2026',
            summary: 'Placeholder list for co-op, indie roguelikes, and competitive FPS.',
            aspect: '3 Games',
          },
          {
            id: 'steam-3',
            title: '100% Achievements',
            tag: 'Showcase',
            meta: 'Placeholder · Ribbons',
            summary: 'Completed achievement runs and favorite single-player campaigns.',
            aspect: 'Hall of Fame',
          },
        ],
      },
      osu: {
        id: 'osu',
        title: 'osu! Profile',
        shortCode: 'OSU',
        subtitle: 'Rank, Top Plays & Skins',
        description: 'Placeholder hub for rhythm game stats, favorite beatmaps, and custom skins.',
        items: [
          {
            id: 'osu-1',
            title: 'osu! Player Card',
            tag: 'Rhythm',
            meta: 'Placeholder · Standard',
            summary: 'Global rank, PP count, accuracy, and playcount summary.',
            aspect: 'osu!',
            url: 'https://osu.ppy.sh',
            actionLabel: 'Open osu!',
          },
          {
            id: 'osu-2',
            title: 'Top Plays & Maps',
            tag: 'Beatmaps',
            meta: 'Placeholder · Favorites',
            summary: 'Stream maps, tech picks, and warm-up beatmap packs.',
            aspect: '6★–7★',
          },
          {
            id: 'osu-3',
            title: 'Active Skin & Area',
            tag: 'Config',
            meta: 'Placeholder · Tablet',
            summary: 'Tablet area, sensitivity, and minimal dark skin settings.',
            aspect: 'Config',
          },
        ],
      },
      loadout: {
        id: 'loadout',
        title: 'Setup & Gear',
        shortCode: 'GER',
        subtitle: 'Peripherals, Audio & Display',
        description: 'Placeholder overview of daily gaming and desk hardware.',
        items: [
          {
            id: 'gear-1',
            title: 'Mouse & Keyboard',
            tag: 'Input',
            meta: 'Placeholder · 800 DPI',
            summary: 'Lightweight wireless mouse + custom mechanical board specs.',
            aspect: 'Peripherals',
          },
          {
            id: 'gear-2',
            title: 'Monitor & Audio',
            tag: 'Rig',
            meta: 'Placeholder · 240Hz',
            summary: 'High-refresh primary display, IEMs/headset, and mic chain.',
            aspect: 'Desk',
          },
        ],
      },
      clips: {
        id: 'clips',
        title: 'Clips & Highlights',
        shortCode: 'CLP',
        subtitle: 'Saved Plays & Screenshots',
        description: 'Placeholder shelf for clutch rounds, PB runs, and funny moments.',
        items: [
          {
            id: 'clip-1',
            title: 'Highlight Reel 01',
            tag: 'Clip',
            meta: 'Placeholder · 1080p60',
            summary: 'Short montage placeholder for recent multiplayer highlights.',
            aspect: '16:9',
          },
          {
            id: 'clip-2',
            title: 'Boss / PB Clear',
            tag: 'Run',
            meta: 'Placeholder · Archive',
            summary: 'Full-run recording placeholder with timestamps.',
            aspect: '16:9',
          },
        ],
      },
    },
    nodes: makeSubHubNodes('Gaming Sub-Hub', [
      {
        id: 'gam-steam',
        kind: 'option',
        categoryId: 'steam',
        label: 'Steam',
        shortCode: 'STM',
        subtitle: 'Library & Stats',
        description: 'View Steam profile & rotation.',
        shape: '2x2',
        expandCols: 10,
        expandRows: 7,
        rx: 0.07,
        ry: 0.24,
        iconName: 'gamepad',
      },
      {
        id: 'gam-osu',
        kind: 'option',
        categoryId: 'osu',
        label: 'osu!',
        shortCode: 'OSU',
        subtitle: 'Rhythm & Maps',
        description: 'View osu! stats & skin.',
        shape: '2x2',
        expandCols: 10,
        expandRows: 7,
        rx: 0.07,
        ry: 0.68,
        iconName: 'sparkles',
      },
      {
        id: 'gam-loadout',
        kind: 'option',
        categoryId: 'loadout',
        label: 'Setup',
        shortCode: 'GER',
        subtitle: 'Gear & Specs',
        description: 'View peripherals & rig.',
        shape: '2x1',
        expandCols: 10,
        expandRows: 7,
        rx: 0.9,
        ry: 0.26,
        iconName: 'cpu',
      },
      {
        id: 'gam-clips',
        kind: 'option',
        categoryId: 'clips',
        label: 'Clips',
        shortCode: 'CLP',
        subtitle: 'Highlights',
        description: 'View saved clips & runs.',
        shape: '2x2',
        expandCols: 10,
        expandRows: 7,
        rx: 0.9,
        ry: 0.68,
        iconName: 'play',
      },
    ]),
  },
  youtube: {
    id: 'youtube',
    title: 'YouTube',
    shortCode: 'YT',
    subtitle: 'Main Channel, VODs & Series',
    defaultCategory: 'main',
    categories: {
      main: {
        id: 'main',
        title: 'Main Channel',
        shortCode: 'MAIN',
        subtitle: 'Edited Videos, Devlogs & Showcases',
        description: 'Placeholder feed for flagship uploads, project breakdowns, and edits.',
        items: [
          {
            id: 'yt-main-1',
            title: 'AtkJink Main Channel',
            tag: 'Channel',
            meta: 'Placeholder · YouTube',
            summary: 'Primary channel for edited videos, showcases, and curated uploads.',
            aspect: '16:9',
            url: 'https://youtube.com',
            actionLabel: 'Visit Channel',
          },
          {
            id: 'yt-main-2',
            title: 'Latest Upload Placeholder',
            tag: 'Featured',
            meta: 'Placeholder · 12:40',
            summary: 'Slot for your newest video or pinned channel trailer.',
            aspect: '4K60',
          },
          {
            id: 'yt-main-3',
            title: 'Project Devlog #01',
            tag: 'Devlog',
            meta: 'Placeholder · Series',
            summary: 'Behind-the-scenes build log for the hub and workshop tools.',
            aspect: '16:9',
          },
        ],
      },
      vods: {
        id: 'vods',
        title: 'VOD Archive',
        shortCode: 'VOD',
        subtitle: 'Full Stream Recordings',
        description: 'Placeholder archive for unedited livestreams, co-op sessions, and coding streams.',
        items: [
          {
            id: 'yt-vod-1',
            title: 'VODs Channel',
            tag: 'Archive',
            meta: 'Placeholder · YouTube',
            summary: 'Full-length stream replays with chapter markers.',
            aspect: 'VODs',
            url: 'https://youtube.com',
            actionLabel: 'Open VODs',
          },
          {
            id: 'yt-vod-2',
            title: 'Late Night Build Stream',
            tag: 'Coding',
            meta: 'Placeholder · 2h 15m',
            summary: 'UI prototyping, shader tweaking, and music session.',
            aspect: '1080p60',
          },
        ],
      },
      series: {
        id: 'series',
        title: 'Playlists & Series',
        shortCode: 'PLS',
        subtitle: 'Curated Collections',
        description: 'Placeholder playlists grouped by topic, game, or project.',
        items: [
          {
            id: 'yt-ser-1',
            title: 'Workshop Showcases',
            tag: 'Playlist',
            meta: 'Placeholder · 8 Videos',
            summary: 'Trailers and breakdowns of art, mods, and mini-games.',
            aspect: 'Series',
          },
          {
            id: 'yt-ser-2',
            title: 'Highlights & Memes',
            tag: 'Playlist',
            meta: 'Placeholder · 14 Videos',
            summary: 'Short-form edits and funny moments with friends.',
            aspect: 'Shorts',
          },
        ],
      },
    },
    nodes: makeSubHubNodes('YouTube Sub-Hub', [
      {
        id: 'yt-main',
        kind: 'option',
        categoryId: 'main',
        label: 'Main Channel',
        shortCode: 'MAIN',
        subtitle: 'Edited Uploads',
        description: 'Browse main channel placeholders.',
        shape: '2x2',
        expandCols: 10,
        expandRows: 7,
        rx: 0.07,
        ry: 0.28,
        iconName: 'play',
      },
      {
        id: 'yt-vods',
        kind: 'option',
        categoryId: 'vods',
        label: 'VOD Archive',
        shortCode: 'VOD',
        subtitle: 'Stream Replays',
        description: 'Browse VOD archive placeholders.',
        shape: '2x2',
        expandCols: 10,
        expandRows: 7,
        rx: 0.07,
        ry: 0.68,
        iconName: 'tv',
      },
      {
        id: 'yt-series',
        kind: 'option',
        categoryId: 'series',
        label: 'Playlists',
        shortCode: 'PLS',
        subtitle: 'Curated Series',
        description: 'Browse curated playlists.',
        shape: '2x1',
        expandCols: 10,
        expandRows: 7,
        rx: 0.9,
        ry: 0.34,
        iconName: 'sparkles',
      },
    ]),
  },
  socials: {
    id: 'socials',
    title: 'Socials',
    shortCode: 'SOC',
    subtitle: 'Discord, Twitch, GitHub & Contact',
    defaultCategory: 'discord',
    categories: {
      discord: {
        id: 'discord',
        title: 'Discord',
        shortCode: 'DSC',
        subtitle: 'Community Server & Direct Handle',
        description: 'Placeholder details for Discord server invite, roles, and hangout channels.',
        items: [
          {
            id: 'soc-dsc-1',
            title: 'Discord Hangout',
            tag: 'Community',
            meta: 'Placeholder · Invite',
            summary: 'Join to chat, share builds, or hop into voice.',
            aspect: 'Discord',
            url: 'https://discord.com',
            actionLabel: 'Open Discord',
          },
          {
            id: 'soc-dsc-2',
            title: 'Handle & Status',
            tag: 'Profile',
            meta: 'Placeholder · @atkjink',
            summary: 'Direct DM status and preferred ping etiquette.',
            aspect: 'Online',
          },
        ],
      },
      twitch: {
        id: 'twitch',
        title: 'Twitch',
        shortCode: 'TTV',
        subtitle: 'Livestreams & Schedule',
        description: 'Placeholder info for live gaming, art, and coding streams.',
        items: [
          {
            id: 'soc-ttv-1',
            title: 'Twitch Channel',
            tag: 'Live',
            meta: 'Placeholder · Stream',
            summary: 'Catch live streams, chat games, and late-night sessions.',
            aspect: 'Twitch',
            url: 'https://twitch.tv',
            actionLabel: 'Open Twitch',
          },
          {
            id: 'soc-ttv-2',
            title: 'Stream Schedule',
            tag: 'Schedule',
            meta: 'Placeholder · Flexible',
            summary: 'Weekend evenings & spontaneous dev/gaming streams.',
            aspect: 'UTC',
          },
        ],
      },
      github: {
        id: 'github',
        title: 'GitHub',
        shortCode: 'GH',
        subtitle: 'Repositories & Open Source',
        description: 'Source code for this hub, experiments, and tools.',
        items: [
          {
            id: 'soc-gh-1',
            title: 'github.com/AtkJink',
            tag: 'Code',
            meta: 'Live · GitHub',
            summary: 'Public repositories, commits, and active web projects.',
            aspect: 'GitHub',
            url: 'https://github.com/AtkJink',
            actionLabel: 'Open GitHub',
          },
          {
            id: 'soc-gh-2',
            title: 'AtkJink.github.io',
            tag: 'Repo',
            meta: 'Active · React + Vite',
            summary: 'The micro-grid personal hub you are browsing right now.',
            aspect: 'Main Hub',
            url: 'https://github.com/AtkJink/AtkJink.github.io',
            actionLabel: 'View Repo',
          },
        ],
      },
      contact: {
        id: 'contact',
        title: 'Direct Contact',
        shortCode: 'MAIL',
        subtitle: 'Email & Inquiries',
        description: 'Placeholder contact card for collaborations, commissions, or quick hellos.',
        items: [
          {
            id: 'soc-mail-1',
            title: 'Email Contact',
            tag: 'Direct',
            meta: 'Placeholder · Mailto',
            summary: 'Best way to reach out for longer messages or project inquiries.',
            aspect: 'Email',
            url: 'mailto:hello@example.com',
            actionLabel: 'Send Email',
          },
        ],
      },
    },
    nodes: makeSubHubNodes('Socials Sub-Hub', [
      {
        id: 'soc-discord',
        kind: 'option',
        categoryId: 'discord',
        label: 'Discord',
        shortCode: 'DSC',
        subtitle: 'Chat & Server',
        description: 'Discord invite & handle.',
        shape: '2x2',
        expandCols: 10,
        expandRows: 7,
        rx: 0.07,
        ry: 0.24,
        iconName: 'users',
      },
      {
        id: 'soc-twitch',
        kind: 'option',
        categoryId: 'twitch',
        label: 'Twitch',
        shortCode: 'TTV',
        subtitle: 'Livestreams',
        description: 'Twitch channel & schedule.',
        shape: '2x2',
        expandCols: 10,
        expandRows: 7,
        rx: 0.07,
        ry: 0.68,
        iconName: 'tv',
      },
      {
        id: 'soc-github',
        kind: 'option',
        categoryId: 'github',
        label: 'GitHub',
        shortCode: 'GH',
        subtitle: 'Code & Repos',
        description: 'GitHub profile & repos.',
        shape: '2x1',
        expandCols: 10,
        expandRows: 7,
        rx: 0.9,
        ry: 0.26,
        iconName: 'cpu',
      },
      {
        id: 'soc-contact',
        kind: 'option',
        categoryId: 'contact',
        label: 'Email',
        shortCode: 'MAIL',
        subtitle: 'Direct Contact',
        description: 'Email & inquiries.',
        shape: '2x2',
        expandCols: 10,
        expandRows: 7,
        rx: 0.9,
        ry: 0.68,
        iconName: 'user',
      },
    ]),
  },
  anilist: {
    id: 'anilist',
    title: 'AniList',
    shortCode: 'ANI',
    subtitle: 'Anime, Manga & Watchlist',
    defaultCategory: 'watching',
    categories: {
      watching: {
        id: 'watching',
        title: 'Currently Watching',
        shortCode: 'CUR',
        subtitle: 'Seasonal & Ongoing Picks',
        description: 'Placeholder tracker for current anime episodes and weekly airing shows.',
        items: [
          {
            id: 'ani-w-1',
            title: 'AniList Profile',
            tag: 'Tracker',
            meta: 'Placeholder · AniList',
            summary: 'Full anime & manga list, scores, and recent activity feed.',
            aspect: 'AniList',
            url: 'https://anilist.co',
            actionLabel: 'Open AniList',
          },
          {
            id: 'ani-w-2',
            title: 'Seasonal Slot 01',
            tag: 'Watching',
            meta: 'Placeholder · Ep 08/12',
            summary: 'Placeholder entry for your top seasonal pick.',
            aspect: '2026',
          },
          {
            id: 'ani-w-3',
            title: 'Seasonal Slot 02',
            tag: 'Watching',
            meta: 'Placeholder · Ep 04/24',
            summary: 'Placeholder entry for a longer-running series.',
            aspect: '2026',
          },
        ],
      },
      favorites: {
        id: 'favorites',
        title: 'All-Time Favorites',
        shortCode: 'FAV',
        subtitle: 'Top 10/10 Series & Films',
        description: 'Placeholder shelf for favorite anime series, movies, and OSTs.',
        items: [
          {
            id: 'ani-f-1',
            title: 'Top Series Pick',
            tag: '10/10',
            meta: 'Placeholder · Favorite',
            summary: 'Placeholder for an all-time favorite anime series.',
            aspect: 'Classic',
          },
          {
            id: 'ani-f-2',
            title: 'Favorite Animated Film',
            tag: 'Movie',
            meta: 'Placeholder · Feature',
            summary: 'Placeholder for a favorite theatrical anime film.',
            aspect: 'Film',
          },
        ],
      },
      manga: {
        id: 'manga',
        title: 'Manga & Reading',
        shortCode: 'MNG',
        subtitle: 'Chapters & Light Novels',
        description: 'Placeholder reading log for ongoing manga and completed volumes.',
        items: [
          {
            id: 'ani-m-1',
            title: 'Current Manga Pick',
            tag: 'Reading',
            meta: 'Placeholder · Ch. 112',
            summary: 'Placeholder entry for your main ongoing manga.',
            aspect: 'Manga',
          },
        ],
      },
    },
    nodes: makeSubHubNodes('AniList Sub-Hub', [
      {
        id: 'ani-watching',
        kind: 'option',
        categoryId: 'watching',
        label: 'Watching',
        shortCode: 'CUR',
        subtitle: 'Seasonal List',
        description: 'Currently watching shows.',
        shape: '2x2',
        expandCols: 10,
        expandRows: 7,
        rx: 0.07,
        ry: 0.28,
        iconName: 'tv',
      },
      {
        id: 'ani-favorites',
        kind: 'option',
        categoryId: 'favorites',
        label: 'Favorites',
        shortCode: 'FAV',
        subtitle: 'Top Picks',
        description: 'All-time favorite anime.',
        shape: '2x2',
        expandCols: 10,
        expandRows: 7,
        rx: 0.07,
        ry: 0.68,
        iconName: 'sparkles',
      },
      {
        id: 'ani-manga',
        kind: 'option',
        categoryId: 'manga',
        label: 'Manga',
        shortCode: 'MNG',
        subtitle: 'Reading Log',
        description: 'Manga & reading list.',
        shape: '2x1',
        expandCols: 10,
        expandRows: 7,
        rx: 0.9,
        ry: 0.34,
        iconName: 'image',
      },
    ]),
  },
  music: {
    id: 'music',
    title: 'Music & Liked Songs',
    shortCode: 'MUS',
    subtitle: 'Spotify, Playlists & Rotation',
    defaultCategory: 'liked',
    categories: {
      liked: {
        id: 'liked',
        title: 'Liked Songs',
        shortCode: 'LIK',
        subtitle: 'Spotify Favorites & Heavy Rotation',
        description: 'Placeholder hub for your liked tracks, daily mix, and Spotify profile.',
        items: [
          {
            id: 'mus-l-1',
            title: 'Open Spotify',
            tag: 'Spotify',
            meta: 'Placeholder · Audio',
            summary: 'Jump straight to Spotify Liked Songs and saved albums.',
            aspect: 'Spotify',
            url: 'https://open.spotify.com',
            actionLabel: 'Open Spotify',
          },
          {
            id: 'mus-l-2',
            title: 'On Repeat Placeholder',
            tag: 'Rotation',
            meta: 'Placeholder · Track',
            summary: 'Slot for your current #1 track on repeat.',
            aspect: '3:42',
          },
        ],
      },
      playlists: {
        id: 'playlists',
        title: 'Curated Playlists',
        shortCode: 'PLS',
        subtitle: 'Coding, Gaming & Late Night',
        description: 'Placeholder mood playlists for focus, FPS sessions, and late-night drives.',
        items: [
          {
            id: 'mus-p-1',
            title: 'Late Night / Focus',
            tag: 'Playlist',
            meta: 'Placeholder · Synth / Lo-Fi',
            summary: 'Ambient electronic and instrumental tracks for building.',
            aspect: '2h 40m',
          },
          {
            id: 'mus-p-2',
            title: 'High-BPM / Gaming',
            tag: 'Playlist',
            meta: 'Placeholder · Electronic / Rock',
            summary: 'Fast-paced tracks for rhythm games and ranked queues.',
            aspect: '1h 55m',
          },
        ],
      },
      artists: {
        id: 'artists',
        title: 'Top Artists',
        shortCode: 'ART',
        subtitle: 'Favorite Producers & Bands',
        description: 'Placeholder list of go-to artists and favorite albums.',
        items: [
          {
            id: 'mus-a-1',
            title: 'Featured Artist Slot',
            tag: 'Artist',
            meta: 'Placeholder · Top 1',
            summary: 'Placeholder for your most-played artist or composer.',
            aspect: 'Discography',
          },
        ],
      },
    },
    nodes: makeSubHubNodes('Music Sub-Hub', [
      {
        id: 'mus-liked',
        kind: 'option',
        categoryId: 'liked',
        label: 'Liked Songs',
        shortCode: 'LIK',
        subtitle: 'Heavy Rotation',
        description: 'Liked tracks & Spotify.',
        shape: '2x2',
        expandCols: 10,
        expandRows: 7,
        rx: 0.07,
        ry: 0.28,
        iconName: 'music',
      },
      {
        id: 'mus-playlists',
        kind: 'option',
        categoryId: 'playlists',
        label: 'Playlists',
        shortCode: 'PLS',
        subtitle: 'Mood Mixes',
        description: 'Curated playlists.',
        shape: '2x2',
        expandCols: 10,
        expandRows: 7,
        rx: 0.07,
        ry: 0.68,
        iconName: 'play',
      },
      {
        id: 'mus-artists',
        kind: 'option',
        categoryId: 'artists',
        label: 'Top Artists',
        shortCode: 'ART',
        subtitle: 'Favorites',
        description: 'Top artists & albums.',
        shape: '2x1',
        expandCols: 10,
        expandRows: 7,
        rx: 0.9,
        ry: 0.34,
        iconName: 'sparkles',
      },
    ]),
  },
  zedf: {
    id: 'zedf',
    title: 'zedf.co.uk',
    shortCode: 'ZED',
    subtitle: "w1ll0w's Hub, Tools & Arcade",
    defaultCategory: 'portal',
    categories: {
      portal: {
        id: 'portal',
        title: 'zedf.co.uk Portal',
        shortCode: 'ZED',
        subtitle: "Brother's Personal Website",
        description: "Gateway to w1ll0w's personal hub, web experiments, and interactive pages.",
        items: [
          {
            id: 'zed-1',
            title: 'Visit zedf.co.uk',
            tag: 'Live Site',
            meta: 'External · zedf.co.uk',
            summary: "Open w1ll0w's main homepage in a new tab.",
            aspect: 'HTTPS',
            url: 'https://zedf.co.uk/',
            actionLabel: 'Open zedf.co.uk',
          },
          {
            id: 'zed-2',
            title: 'Featured Experiments',
            tag: 'Overview',
            meta: 'Placeholder · Notes',
            summary: 'Placeholder notes on favorite pages, tools, and shared inspiration.',
            aspect: 'Hub',
          },
        ],
      },
      arcade: {
        id: 'arcade',
        title: 'Browser Arcade',
        shortCode: 'ARC',
        subtitle: 'zedf.co.uk/play',
        description: 'Quick jump to browser mini-games and arcade experiments.',
        items: [
          {
            id: 'zed-arc-1',
            title: 'Launch Browser Arcade',
            tag: 'Play',
            meta: 'External · zedf.co.uk/play',
            summary: 'Jump straight into the browser arcade.',
            aspect: 'Arcade',
            url: 'https://zedf.co.uk/play',
            actionLabel: 'Play Arcade',
          },
        ],
      },
      collab: {
        id: 'collab',
        title: 'Shared & Links',
        shortCode: 'COL',
        subtitle: 'Brotherhood & Collab Notes',
        description: 'Placeholder space for shared projects, ideas, and friendly competitions.',
        items: [
          {
            id: 'zed-col-1',
            title: 'Joint Experiments',
            tag: 'Collab',
            meta: 'Placeholder · WIP',
            summary: 'Future shared web toys, high-score boards, or tools.',
            aspect: 'Ideas',
          },
        ],
      },
    },
    nodes: makeSubHubNodes('zedf.co.uk Sub-Hub', [
      {
        id: 'zed-portal',
        kind: 'option',
        categoryId: 'portal',
        label: 'zedf.co.uk',
        shortCode: 'ZED',
        subtitle: 'Main Portal',
        description: 'Main zedf.co.uk overview.',
        shape: '2x2',
        expandCols: 10,
        expandRows: 7,
        rx: 0.07,
        ry: 0.28,
        iconName: 'compass',
      },
      {
        id: 'zed-arcade',
        kind: 'option',
        categoryId: 'arcade',
        label: 'Arcade',
        shortCode: 'ARC',
        subtitle: 'zedf.co.uk/play',
        description: 'Browser arcade portal.',
        shape: '2x2',
        expandCols: 10,
        expandRows: 7,
        rx: 0.07,
        ry: 0.68,
        iconName: 'gamepad',
      },
      {
        id: 'zed-collab',
        kind: 'option',
        categoryId: 'collab',
        label: 'Shared',
        shortCode: 'COL',
        subtitle: 'Collab Notes',
        description: 'Shared ideas & projects.',
        shape: '2x1',
        expandCols: 10,
        expandRows: 7,
        rx: 0.9,
        ry: 0.34,
        iconName: 'users',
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
