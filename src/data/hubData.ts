export type CategoryId =
  | 'projects'
  | 'socials'
  | 'dev'
  | 'media'
  | 'gaming'
  | 'resources';

export interface CategoryConfig {
  id: CategoryId;
  name: string;
  shortName: string;
  description: string;
  bentoSpan: string;
  accentDot: string;
  accentText: string;
  badgeClass: string;
  glowGradient: string;
  hoverBorder: string;
}

export interface HubLink {
  id: string;
  name: string;
  url: string;
  domain: string;
  category: CategoryId;
  tag: string;
  description: string;
  symbol: string;
  badgeColors: string;
  /** Set to false once you replace placeholder URLs with your real links */
  isPlaceholder?: boolean;
}

export const PROFILE = {
  name: 'AtkJink',
  handle: '@atkjink',
  tagline: 'Personal Web Hub & Digital Launchpad',
  bio: 'A central gateway to my projects, tools, socials, and favorite corners of the web.',
  status: 'Building & Exploring',
};

/**
 * Edit categories here. `bentoSpan` controls the 12-column Bento grid width on desktop.
 */
export const CATEGORIES: CategoryConfig[] = [
  {
    id: 'projects',
    name: 'Projects & Builds',
    shortName: 'Projects',
    description: 'Featured apps, experiments, and personal builds',
    bentoSpan: 'lg:col-span-7',
    accentDot: 'bg-indigo-500',
    accentText: 'text-indigo-600 dark:text-indigo-400',
    badgeClass: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border-indigo-500/20',
    glowGradient: 'from-indigo-500/10 via-indigo-500/[0.02] to-transparent dark:from-indigo-500/15',
    hoverBorder: 'hover:border-indigo-400/60 dark:hover:border-indigo-500/50',
  },
  {
    id: 'socials',
    name: 'Socials & Profiles',
    shortName: 'Socials',
    description: 'Places to connect, follow, and reach out',
    bentoSpan: 'lg:col-span-5',
    accentDot: 'bg-cyan-500',
    accentText: 'text-cyan-600 dark:text-cyan-400',
    badgeClass: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/20',
    glowGradient: 'from-cyan-500/10 via-cyan-500/[0.02] to-transparent dark:from-cyan-500/15',
    hoverBorder: 'hover:border-cyan-400/60 dark:hover:border-cyan-500/50',
  },
  {
    id: 'dev',
    name: 'Dev & Utilities',
    shortName: 'Dev Tools',
    description: 'Repositories, code sandboxes, and daily tools',
    bentoSpan: 'lg:col-span-5',
    accentDot: 'bg-emerald-500',
    accentText: 'text-emerald-600 dark:text-emerald-400',
    badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
    glowGradient: 'from-emerald-500/10 via-emerald-500/[0.02] to-transparent dark:from-emerald-500/15',
    hoverBorder: 'hover:border-emerald-400/60 dark:hover:border-emerald-500/50',
  },
  {
    id: 'media',
    name: 'Media & Channels',
    shortName: 'Media',
    description: 'Video, music playlists, and visual showcases',
    bentoSpan: 'lg:col-span-7',
    accentDot: 'bg-sky-500',
    accentText: 'text-sky-600 dark:text-sky-400',
    badgeClass: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20',
    glowGradient: 'from-sky-500/10 via-sky-500/[0.02] to-transparent dark:from-sky-500/15',
    hoverBorder: 'hover:border-sky-400/60 dark:hover:border-sky-500/50',
  },
  {
    id: 'gaming',
    name: 'Gaming & Communities',
    shortName: 'Gaming',
    description: 'Game profiles, trackers, and community hubs',
    bentoSpan: 'lg:col-span-6',
    accentDot: 'bg-rose-500',
    accentText: 'text-rose-600 dark:text-rose-400',
    badgeClass: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20',
    glowGradient: 'from-rose-500/10 via-rose-500/[0.02] to-transparent dark:from-rose-500/15',
    hoverBorder: 'hover:border-rose-400/60 dark:hover:border-rose-500/50',
  },
  {
    id: 'resources',
    name: 'Reading & Curated',
    shortName: 'Resources',
    description: 'Bookmarks, inspiration, and reference sites',
    bentoSpan: 'lg:col-span-6',
    accentDot: 'bg-amber-500',
    accentText: 'text-amber-600 dark:text-amber-400',
    badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20',
    glowGradient: 'from-amber-500/10 via-amber-500/[0.02] to-transparent dark:from-amber-500/15',
    hoverBorder: 'hover:border-amber-400/60 dark:hover:border-amber-500/50',
  },
];

/**
 * Clean placeholder links — swap out `name`, `url`, `domain`, and `description`
 * with your own destinations as you go!
 */
export const HUB_LINKS: HubLink[] = [
  // Projects & Builds
  {
    id: 'proj-flagship',
    name: 'Flagship Project',
    url: 'https://github.com/AtkJink',
    domain: 'github.com/AtkJink',
    category: 'projects',
    tag: 'Featured',
    description: 'Placeholder for your main web app or flagship software project.',
    symbol: '01',
    badgeColors: 'bg-indigo-600 text-white',
    isPlaceholder: true,
  },
  {
    id: 'proj-lab',
    name: 'Interactive Lab',
    url: 'https://github.com/AtkJink',
    domain: 'atkjink.github.io',
    category: 'projects',
    tag: 'Experiment',
    description: 'Placeholder for browser experiments, mini-tools, or UI demos.',
    symbol: '02',
    badgeColors: 'bg-violet-600 text-white',
    isPlaceholder: true,
  },
  {
    id: 'proj-archive',
    name: 'Project Archive',
    url: 'https://github.com/AtkJink?tab=repositories',
    domain: 'github.com',
    category: 'projects',
    tag: 'Repos',
    description: 'Browse all public repositories, scripts, and past builds.',
    symbol: 'GH',
    badgeColors: 'bg-slate-800 text-white dark:bg-slate-100 dark:text-slate-900',
    isPlaceholder: true,
  },
  {
    id: 'proj-docs',
    name: 'Notes & Docs',
    url: 'https://github.com/AtkJink',
    domain: 'docs.example.com',
    category: 'projects',
    tag: 'Writeup',
    description: 'Placeholder for technical writeups, changelogs, or devlogs.',
    symbol: 'MD',
    badgeColors: 'bg-sky-600 text-white',
    isPlaceholder: true,
  },

  // Socials & Profiles
  {
    id: 'soc-github',
    name: 'GitHub',
    url: 'https://github.com/AtkJink',
    domain: 'github.com/AtkJink',
    category: 'socials',
    tag: 'Code',
    description: 'Open-source repositories, commits, and contribution graph.',
    symbol: 'GH',
    badgeColors: 'bg-slate-900 text-white dark:bg-white dark:text-slate-900',
    isPlaceholder: false,
  },
  {
    id: 'soc-discord',
    name: 'Discord Hub',
    url: 'https://discord.com',
    domain: 'discord.com',
    category: 'socials',
    tag: 'Community',
    description: 'Placeholder for your Discord server invite or profile link.',
    symbol: 'DC',
    badgeColors: 'bg-indigo-500 text-white',
    isPlaceholder: true,
  },
  {
    id: 'soc-zedf',
    name: 'zedf.co.uk',
    url: 'https://zedf.co.uk/',
    domain: 'zedf.co.uk',
    category: 'socials',
    tag: 'Brother',
    description: "w1ll0w's personal hub, experiments, and arcade.",
    symbol: 'ZD',
    badgeColors: 'bg-cyan-500 text-slate-950',
    isPlaceholder: false,
  },
  {
    id: 'soc-contact',
    name: 'Contact / Email',
    url: 'mailto:hello@example.com',
    domain: 'mailto',
    category: 'socials',
    tag: 'Direct',
    description: 'Placeholder for your public contact email or inquiry form.',
    symbol: '@',
    badgeColors: 'bg-teal-600 text-white',
    isPlaceholder: true,
  },

  // Dev & Utilities
  {
    id: 'dev-vercel',
    name: 'Hosting / Deploy',
    url: 'https://pages.github.com/',
    domain: 'pages.github.com',
    category: 'dev',
    tag: 'Infra',
    description: 'Placeholder for your deployment dashboard or hosting console.',
    symbol: 'GP',
    badgeColors: 'bg-emerald-600 text-white',
    isPlaceholder: true,
  },
  {
    id: 'dev-sandbox',
    name: 'Code Sandbox',
    url: 'https://stackblitz.com',
    domain: 'stackblitz.com',
    category: 'dev',
    tag: 'IDE',
    description: 'Quick browser-based coding environment for prototyping.',
    symbol: 'SB',
    badgeColors: 'bg-sky-600 text-white',
    isPlaceholder: true,
  },
  {
    id: 'dev-icons',
    name: 'Icon & UI Kit',
    url: 'https://lucide.dev',
    domain: 'lucide.dev',
    category: 'dev',
    tag: 'Design',
    description: 'Clean open-source icon library used across this hub.',
    symbol: 'LU',
    badgeColors: 'bg-rose-500 text-white',
    isPlaceholder: true,
  },

  // Media & Channels
  {
    id: 'med-youtube',
    name: 'YouTube Channel',
    url: 'https://youtube.com',
    domain: 'youtube.com',
    category: 'media',
    tag: 'Video',
    description: 'Placeholder for your main YouTube channel or video showcase.',
    symbol: 'YT',
    badgeColors: 'bg-red-600 text-white',
    isPlaceholder: true,
  },
  {
    id: 'med-music',
    name: 'Music & Playlists',
    url: 'https://open.spotify.com',
    domain: 'open.spotify.com',
    category: 'media',
    tag: 'Audio',
    description: 'Placeholder for your favorite playlists or listening stats.',
    symbol: 'SP',
    badgeColors: 'bg-emerald-500 text-slate-950',
    isPlaceholder: true,
  },
  {
    id: 'med-anime',
    name: 'Watchlist & Tracker',
    url: 'https://anilist.co',
    domain: 'anilist.co',
    category: 'media',
    tag: 'Tracker',
    description: 'Placeholder for your AniList, Letterboxd, or media log.',
    symbol: 'AL',
    badgeColors: 'bg-sky-500 text-white',
    isPlaceholder: true,
  },
  {
    id: 'med-gallery',
    name: 'Creative Gallery',
    url: 'https://unsplash.com',
    domain: 'gallery.example.com',
    category: 'media',
    tag: 'Visuals',
    description: 'Placeholder for screenshots, edits, or photography.',
    symbol: 'IMG',
    badgeColors: 'bg-fuchsia-600 text-white',
    isPlaceholder: true,
  },

  // Gaming & Communities
  {
    id: 'game-steam',
    name: 'Steam Profile',
    url: 'https://store.steampowered.com',
    domain: 'steamcommunity.com',
    category: 'gaming',
    tag: 'PC',
    description: 'Placeholder for your Steam library, achievements, and profile.',
    symbol: 'ST',
    badgeColors: 'bg-slate-800 text-white',
    isPlaceholder: true,
  },
  {
    id: 'game-stats',
    name: 'Game Tracker',
    url: 'https://osu.ppy.sh',
    domain: 'tracker.example.com',
    category: 'gaming',
    tag: 'Stats',
    description: 'Placeholder for rhythm games, ranked stats, or clan profiles.',
    symbol: 'GG',
    badgeColors: 'bg-pink-500 text-white',
    isPlaceholder: true,
  },
  {
    id: 'game-arcade',
    name: 'Browser Arcade',
    url: 'https://zedf.co.uk/play',
    domain: 'zedf.co.uk/play',
    category: 'gaming',
    tag: 'Play',
    description: 'Placeholder for future mini-games or external browser arcades.',
    symbol: 'ARC',
    badgeColors: 'bg-rose-600 text-white',
    isPlaceholder: true,
  },

  // Reading & Curated
  {
    id: 'res-mdn',
    name: 'MDN Web Docs',
    url: 'https://developer.mozilla.org',
    domain: 'developer.mozilla.org',
    category: 'resources',
    tag: 'Docs',
    description: 'Essential reference for HTML, CSS, JavaScript, and Web APIs.',
    symbol: 'MDN',
    badgeColors: 'bg-amber-500 text-slate-950',
    isPlaceholder: true,
  },
  {
    id: 'res-tailwind',
    name: 'Tailwind CSS Docs',
    url: 'https://tailwindcss.com/docs',
    domain: 'tailwindcss.com',
    category: 'resources',
    tag: 'Styling',
    description: 'Utility-first styling reference used to power this hub.',
    symbol: 'TW',
    badgeColors: 'bg-cyan-500 text-slate-950',
    isPlaceholder: true,
  },
  {
    id: 'res-inspo',
    name: 'Design Inspiration',
    url: 'https://dribbble.com',
    domain: 'dribbble.com',
    category: 'resources',
    tag: 'UI/UX',
    description: 'Curated UI layouts, color palettes, and motion references.',
    symbol: 'DR',
    badgeColors: 'bg-pink-600 text-white',
    isPlaceholder: true,
  },
];
