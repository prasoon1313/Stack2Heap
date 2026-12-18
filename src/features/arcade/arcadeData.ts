export type ZoneId =
  | "zone-1-basics"
  | "zone-2-search-sort"
  | "zone-3-structures"
  | "zone-4-bosses";

export interface ArcadeZoneDef {
  id: ZoneId;
  order: number;
  title: string;
  subtitle: string;
  starsRequired: number;
  gradient: string;
  accentBorder: string;
  badgeColor: string;
}

export interface ArcadeGameDef {
  id: string;
  order: number;
  zoneId: ZoneId;
  title: string;
  conceptHiddenUntilWin: string;
  tagline: string;
  colorFrom: string;
  colorTo: string;
  emoji: string;
  playable: boolean;
  href?: string;
}

export interface RealRewardItem {
  id: string;
  name: string;
  costXp: number;
  category: string;
  description: string;
  emoji: string;
}

export const ARCADE_ZONES: ArcadeZoneDef[] = [
  {
    id: "zone-1-basics",
    order: 1,
    title: "Zone 1 • Basics",
    subtitle: "Sliding Windows, Twin Lasers, Stacks & Busy Queues",
    starsRequired: 0,
    gradient: "from-cyan-500/20 via-sky-500/10 to-indigo-950/40",
    accentBorder: "border-cyan-400/50",
    badgeColor: "text-cyan-300",
  },
  {
    id: "zone-2-search-sort",
    order: 2,
    title: "Zone 2 • Search & Sort",
    subtitle: "Halving Dungeons, Speed Sort Duels & Locker Hashing",
    starsRequired: 3,
    gradient: "from-amber-500/20 via-orange-500/10 to-slate-950/40",
    accentBorder: "border-amber-400/50",
    badgeColor: "text-amber-300",
  },
  {
    id: "zone-3-structures",
    order: 3,
    title: "Zone 3 • Structures",
    subtitle: "Linked Trains, Royal Trees, Urgent Heaps & Spell Tries",
    starsRequired: 8,
    gradient: "from-violet-500/20 via-fuchsia-500/10 to-slate-950/40",
    accentBorder: "border-violet-400/50",
    badgeColor: "text-violet-300",
  },
  {
    id: "zone-4-bosses",
    order: 4,
    title: "Zone 4 • Bosses",
    subtitle: "Network Outbreaks, Shortest Routes, Bridges, Queens & DP",
    starsRequired: 14,
    gradient: "from-rose-500/20 via-pink-500/10 to-slate-950/40",
    accentBorder: "border-rose-400/50",
    badgeColor: "text-rose-300",
  },
];

export const ARCADE_GAMES: ArcadeGameDef[] = [
  // ZONE 1: BASICS (4 Games — ALL PLAYABLE!)
  {
    id: "window-catcher",
    order: 1,
    zoneId: "zone-1-basics",
    title: "Window Catcher",
    conceptHiddenUntilWin: "Sliding Window",
    tagline: "Stretch a magnetic basket to catch the highest streak of stars.",
    colorFrom: "from-cyan-500",
    colorTo: "to-blue-500",
    emoji: "🌠",
    playable: true,
    href: "/arcade/window-catcher",
  },
  {
    id: "twin-lasers",
    order: 2,
    zoneId: "zone-1-basics",
    title: "Twin Lasers",
    conceptHiddenUntilWin: "Two Pointers",
    tagline: "Move Left and Right laser beams inward to hit the exact crystal target.",
    colorFrom: "from-fuchsia-500",
    colorTo: "to-cyan-400",
    emoji: "⚡",
    playable: true,
    href: "/arcade/twin-lasers",
  },
  {
    id: "bracket-blaster",
    order: 3,
    zoneId: "zone-1-basics",
    title: "Bracket Blaster",
    conceptHiddenUntilWin: "Stack (LIFO)",
    tagline: "Zap matching closing symbols before falling brackets stack to the top.",
    colorFrom: "from-rose-500",
    colorTo: "to-orange-400",
    emoji: "💥",
    playable: true,
    href: "/arcade/bracket-blaster",
  },
  {
    id: "ticket-rush",
    order: 4,
    zoneId: "zone-1-basics",
    title: "Ticket Rush",
    conceptHiddenUntilWin: "Queue (FIFO)",
    tagline: "Run a busy front counter smoothly without letting the waiting line boil over.",
    colorFrom: "from-emerald-500",
    colorTo: "to-teal-400",
    emoji: "🎟️",
    playable: true,
    href: "/arcade/ticket-rush",
  },

  // ZONE 2: SEARCH & SORT
  {
    id: "treasure-halving",
    order: 5,
    zoneId: "zone-2-search-sort",
    title: "Treasure Halving",
    conceptHiddenUntilWin: "Binary Search",
    tagline: "Find the hidden gold chest before your dungeon torch burns out.",
    colorFrom: "from-amber-400",
    colorTo: "to-orange-500",
    emoji: "💎",
    playable: true,
    href: "/arcade/treasure-halving",
  },
  {
    id: "sort-duel",
    order: 6,
    zoneId: "zone-2-search-sort",
    title: "Sort Duel",
    conceptHiddenUntilWin: "Merge & Quick Sort",
    tagline: "Beat a rival sorting shuffled cards in fewer moves.",
    colorFrom: "from-violet-500",
    colorTo: "to-purple-500",
    emoji: "🃏",
    playable: true,
    href: "/arcade/sort-duel",
  },
  {
    id: "locker-heist",
    order: 7,
    zoneId: "zone-2-search-sort",
    title: "Locker Heist",
    conceptHiddenUntilWin: "Hashing & Collisions",
    tagline: "Crack numbered lockers instantly and handle keys colliding in one slot.",
    colorFrom: "from-teal-500",
    colorTo: "to-emerald-500",
    emoji: "🔐",
    playable: true,
    href: "/arcade/locker-heist",
  },

  // ZONE 3: STRUCTURES
  {
    id: "train-yard",
    order: 8,
    zoneId: "zone-3-structures",
    title: "Train Yard",
    conceptHiddenUntilWin: "Linked Lists",
    tagline: "Rewire rail coaches mid-track without detaching the rest of the train.",
    colorFrom: "from-sky-500",
    colorTo: "to-indigo-500",
    emoji: "🚂",
    playable: false,
  },
  {
    id: "tree-kingdom",
    order: 9,
    zoneId: "zone-3-structures",
    title: "Tree Kingdom",
    conceptHiddenUntilWin: "Binary Search Tree",
    tagline: "Place royal citizens left or right while keeping kingdom branches balanced.",
    colorFrom: "from-lime-500",
    colorTo: "to-emerald-500",
    emoji: "🌳",
    playable: false,
  },
  {
    id: "hospital-hero",
    order: 10,
    zoneId: "zone-3-structures",
    title: "Hospital Hero",
    conceptHiddenUntilWin: "Min / Max Heap",
    tagline: "Always rush the highest-urgency patient straight to the front.",
    colorFrom: "from-rose-500",
    colorTo: "to-pink-500",
    emoji: "🏥",
    playable: false,
  },
  {
    id: "word-wizard",
    order: 11,
    zoneId: "zone-3-structures",
    title: "Word Wizard",
    conceptHiddenUntilWin: "Trie (Prefix Tree)",
    tagline: "Cast glowing spells faster by completing shared prefix runes.",
    colorFrom: "from-indigo-500",
    colorTo: "to-cyan-400",
    emoji: "🪄",
    playable: false,
  },

  // ZONE 4: BOSSES
  {
    id: "virus-outbreak",
    order: 12,
    zoneId: "zone-4-bosses",
    title: "Virus Outbreak",
    conceptHiddenUntilWin: "BFS & DFS",
    tagline: "Quarantine nodes wave-by-wave or trace one deep infection tunnel.",
    colorFrom: "from-red-500",
    colorTo: "to-orange-500",
    emoji: "🧬",
    playable: false,
  },
  {
    id: "city-courier",
    order: 13,
    zoneId: "zone-4-bosses",
    title: "City Courier",
    conceptHiddenUntilWin: "Dijkstra Shortest Path",
    tagline: "Deliver parcels across weighted city tolls via the cheapest route.",
    colorFrom: "from-cyan-500",
    colorTo: "to-violet-500",
    emoji: "🛵",
    playable: false,
  },
  {
    id: "island-bridges",
    order: 14,
    zoneId: "zone-4-bosses",
    title: "Island Bridges",
    conceptHiddenUntilWin: "Union-Find & MST",
    tagline: "Link disconnected islands using the cheapest non-redundant bridges.",
    colorFrom: "from-emerald-400",
    colorTo: "to-sky-500",
    emoji: "🏝️",
    playable: false,
  },
  {
    id: "queens-castle",
    order: 15,
    zoneId: "zone-4-bosses",
    title: "Queen's Castle",
    conceptHiddenUntilWin: "Backtracking",
    tagline: "Place rival queens across the board and rewind dead-end mistakes.",
    colorFrom: "from-purple-500",
    colorTo: "to-pink-500",
    emoji: "👑",
    playable: false,
  },
  {
    id: "loot-legend",
    order: 16,
    zoneId: "zone-4-bosses",
    title: "Loot Legend",
    conceptHiddenUntilWin: "Dynamic Programming",
    tagline: "Reuse already-solved vault rooms to carry out maximum loot.",
    colorFrom: "from-amber-400",
    colorTo: "to-rose-500",
    emoji: "🗝️",
    playable: false,
  },
];

export const REAL_REWARD_VAULT: RealRewardItem[] = [
  {
    id: "sticker-pack",
    name: "Stack2Heap Die-Cut Sticker Pack",
    costXp: 400,
    category: "Desk Gear",
    description: "Waterproof holographic stickers featuring Stack, Heap, and Torch badges.",
    emoji: "🏷️",
  },
  {
    id: "chai-coffee-voucher",
    name: "Developer Chai / Coffee Card",
    costXp: 750,
    category: "Treats",
    description: "Redeemable café gift voucher for late-night coding fuel.",
    emoji: "☕",
  },
  {
    id: "artisan-keycap",
    name: "Cyan Esc Artisan Keycap",
    costXp: 1200,
    category: "Hardware",
    description: "Backlit PBT escape keycap with Binary Split rune engraving.",
    emoji: "⌨️",
  },
  {
    id: "algo-notebook",
    name: "Hardcover Dot-Grid Algo Sketchbook",
    costXp: 1800,
    category: "Stationery",
    description: "Thick lay-flat dot grid notebook built for tracing trees and memory.",
    emoji: "📓",
  },
  {
    id: "arcade-tshirt",
    name: "DSA Arcade Oversized Cotton Tee",
    costXp: 3200,
    category: "Apparel",
    description: "100% combed cotton dark-navy tee: 'I halved the search space.'",
    emoji: "👕",
  },
  {
    id: "cheat-desk-mat",
    name: "XL Dark-Mode Big-O Desk Mat",
    costXp: 4500,
    category: "Desk Gear",
    description: "Stitched-edge 900×400mm desk mat with visual complexity curves.",
    emoji: "🖥️",
  },
];

export const FRIENDLY_LEADERBOARD = [
  { name: "Aarav (CSE '27)", xp: 1450, badge: "Zone 2 Explorer" },
  { name: "Diya (IT '26)", xp: 980, badge: "Combo Master" },
  { name: "Kabir (CSE '28)", xp: 620, badge: "Window Sprinter" },
  { name: "Meera (ECE '27)", xp: 340, badge: "Quick Spark" },
];
