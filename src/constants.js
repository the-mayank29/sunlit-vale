export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const WORLD_W = 2400;
export const WORLD_H = 1500;

export const STORAGE_BEST_TIME_KEY = "sunlit_vale_best_time_ms";
export const STORAGE_MUTE_KEY = "sunlit_vale_muted";

export const ELEMENTS = {
  PYRO: "PYRO",
  HYDRO: "HYDRO",
  CRYO: "CRYO",
  PHYSICAL: "PHYSICAL",
};

export const ELEMENT_COLORS = {
  PYRO: { main: "#ff6b35", glow: "#fb923c", light: "#fed7aa", badge: "#ea580c" },
  HYDRO: { main: "#38bdf8", glow: "#0ea5e9", light: "#bae6fd", badge: "#0284c7" },
  CRYO: { main: "#67e8f9", glow: "#22d3ee", light: "#ecfeff", badge: "#0891b2" },
  PHYSICAL: { main: "#e2e8f0", glow: "#cbd5e1", light: "#ffffff", badge: "#64748b" },
  REACTION: { main: "#fbbf24", glow: "#fde047", light: "#fef9c3" },
  HEAL: { main: "#4ade80", glow: "#22c55e", light: "#dcfce7" },
};

export const HERO_DEFS = [
  {
    id: "ignis",
    name: "Ignis",
    title: "Pyro Mage",
    element: ELEMENTS.PYRO,
    maxHp: 120,
    speed: 265,
    atkCooldown: 0.27,
    skillCooldown: 4.5,
    burstCooldown: 9.0,
    burstCost: 60,
    hairColor: "#dc2626",
    hairHighlight: "#fb923c",
    outfitColor: "#7f1d1d",
    accentColor: "#fbbf24",
    capeColor: "#ea580c",
    skillGlyph: "🔥",
    burstGlyph: "☄",
  },
  {
    id: "aqualin",
    name: "Aqualin",
    title: "Hydro Archer",
    element: ELEMENTS.HYDRO,
    maxHp: 130,
    speed: 278,
    atkCooldown: 0.23,
    skillCooldown: 6.5,
    burstCooldown: 9.5,
    burstCost: 60,
    hairColor: "#0284c7",
    hairHighlight: "#7dd3fc",
    outfitColor: "#0c4a6e",
    accentColor: "#67e8f9",
    capeColor: "#38bdf8",
    skillGlyph: "💧",
    burstGlyph: "🌊",
  },
  {
    id: "glacia",
    name: "Glacia",
    title: "Cryo Swordsman",
    element: ELEMENTS.CRYO,
    maxHp: 155,
    speed: 292,
    atkCooldown: 0.25,
    skillCooldown: 4.5,
    burstCooldown: 9.0,
    burstCost: 60,
    hairColor: "#bae6fd",
    hairHighlight: "#ffffff",
    outfitColor: "#1e3a5f",
    accentColor: "#67e8f9",
    capeColor: "#22d3ee",
    skillGlyph: "❄",
    burstGlyph: "💠",
  },
];

export const QUEST_STAGE = {
  TALK_MIRA: 0,
  DEFEAT_SLIMES: 1,
  OPEN_CHEST: 2,
  DEFEAT_BOSS: 3,
  VICTORY: 4,
};

export const MIRA_DIALOGUES = {
  intro: [
    "Traveler! Thank the winds you arrived at Sunlit Vale!",
    "An Ancient Ruin Golem awoke in the eastern ruins and stole our Shrine's Elemental Crystal.",
    "First, clear out the 6 Elemental Slimes stirred up in the sunlit meadow across the bridge. Combine Pyro, Hydro, and Cryo attacks to trigger powerful Elemental Reactions!",
  ],
  duringSlimes: [
    "Cross the wooden bridge to the east and defeat the 6 Elemental Slimes! Switch heroes with 1, 2, 3 to trigger Vaporize, Melt, or Freeze.",
  ],
  chestReady: [
    "Well fought! The seal on the Golden Treasure Chest at the eastern ruins entrance has broken.",
    "Open that chest to power up your party, then defeat the Ancient Ruin Golem!",
  ],
  bossFight: [
    "Careful of the Ruin Golem's red slam circles — dash with Space or Shift to dodge, and unleash your Elemental Bursts!",
  ],
};
