import { WORLD_W, WORLD_H } from "./constants.js";

export function createWorldMap() {
  const river = {
    x1: 830,
    x2: 960,
    bridgeY1: 650,
    bridgeY2: 850,
  };

  const shrine = { x: 320, y: 690, r: 44 };
  const elderMira = { x: 425, y: 755, r: 20, name: "Elder Mira" };
  const chest = {
    x: 1730,
    y: 750,
    r: 26,
    unlocked: false,
    opened: false,
    pulse: 0,
  };

  // Solid obstacles (trees, stone pillars, boulders, shrine pedestal)
  const obstacles = [
    { kind: "shrine", x: shrine.x, y: shrine.y, r: shrine.r },

    // Trees around West Shrine Village
    { kind: "tree", x: 140, y: 220, r: 34, scale: 1.1 },
    { kind: "tree", x: 310, y: 170, r: 32, scale: 1.0 },
    { kind: "tree", x: 580, y: 240, r: 36, scale: 1.15 },
    { kind: "tree", x: 160, y: 510, r: 30, scale: 0.95 },
    { kind: "tree", x: 170, y: 980, r: 34, scale: 1.05 },
    { kind: "tree", x: 320, y: 1210, r: 36, scale: 1.15 },
    { kind: "tree", x: 590, y: 1120, r: 32, scale: 1.0 },
    { kind: "tree", x: 670, y: 420, r: 30, scale: 0.95 },

    // Trees in Central Meadow
    { kind: "tree", x: 1120, y: 230, r: 34, scale: 1.1 },
    { kind: "tree", x: 1420, y: 200, r: 36, scale: 1.15 },
    { kind: "tree", x: 1130, y: 1250, r: 34, scale: 1.08 },
    { kind: "tree", x: 1460, y: 1230, r: 32, scale: 1.0 },
    { kind: "tree", x: 1580, y: 440, r: 30, scale: 0.95 },
    { kind: "tree", x: 1590, y: 1050, r: 30, scale: 0.95 },

    // Rocks
    { kind: "rock", x: 500, y: 940, r: 24 },
    { kind: "rock", x: 710, y: 960, r: 26 },
    { kind: "rock", x: 1160, y: 540, r: 24 },
    { kind: "rock", x: 1360, y: 960, r: 26 },
    { kind: "rock", x: 1480, y: 610, r: 22 },

    // Ancient Ruin Pillars around the eastern boss arena
    { kind: "pillar", x: 1820, y: 430, r: 28 },
    { kind: "pillar", x: 2190, y: 430, r: 28 },
    { kind: "pillar", x: 1820, y: 1070, r: 28 },
    { kind: "pillar", x: 2190, y: 1070, r: 28 },
    { kind: "pillar", x: 2290, y: 620, r: 26 },
    { kind: "pillar", x: 2290, y: 880, r: 26 },
  ];

  // Decorative flowers & grass tufts
  const flowers = [];
  const flowerColors = ["#fde047", "#f472b6", "#ffffff", "#93c5fd", "#fb923c"];
  for (let i = 0; i < 150; i++) {
    const fx = 80 + ((i * 197) % (WORLD_W - 160));
    const fy = 80 + ((i * 313) % (WORLD_H - 160));
    if (fx > river.x1 - 30 && fx < river.x2 + 30) continue;
    if (fx > 1760) continue; // Keep ruins stony
    flowers.push({
      x: fx,
      y: fy,
      color: flowerColors[i % flowerColors.length],
      size: 3 + (i % 3),
      phase: (i * 0.7) % (Math.PI * 2),
    });
  }

  const grassTufts = [];
  for (let i = 0; i < 220; i++) {
    const gx = 60 + ((i * 239) % (WORLD_W - 120));
    const gy = 60 + ((i * 379) % (WORLD_H - 120));
    if (gx > river.x1 - 24 && gx < river.x2 + 24) continue;
    if (gx > 1790 && gy > 410 && gy < 1090) continue;
    grassTufts.push({
      x: gx,
      y: gy,
      phase: (i * 0.53) % (Math.PI * 2),
      h: 8 + (i % 5),
    });
  }

  // Ambient floating petals / sun motes
  const motes = [];
  for (let i = 0; i < 65; i++) {
    motes.push({
      x: Math.random() * WORLD_W,
      y: Math.random() * WORLD_H,
      vx: 10 + Math.random() * 14,
      vy: -6 + Math.random() * 12,
      r: 1.8 + Math.random() * 2.2,
      alpha: 0.25 + Math.random() * 0.45,
      gold: i % 3 === 0,
    });
  }

  return {
    river,
    shrine,
    elderMira,
    chest,
    obstacles,
    flowers,
    grassTufts,
    motes,
    arenaCenter: { x: 2040, y: 750 },
  };
}

export function resolveEntityCollision(entity, map) {
  const pad = 42;
  entity.x = Math.max(pad, Math.min(WORLD_W - pad, entity.x));
  entity.y = Math.max(pad, Math.min(WORLD_H - pad, entity.y));

  // River collision outside bridge
  const { river } = map;
  const onBridge =
    entity.y >= river.bridgeY1 + entity.r * 0.4 &&
    entity.y <= river.bridgeY2 - entity.r * 0.4;

  if (!onBridge) {
    if (entity.x + entity.r > river.x1 && entity.x - entity.r < river.x2) {
      const mid = (river.x1 + river.x2) * 0.5;
      if (entity.x < mid) {
        entity.x = river.x1 - entity.r;
      } else {
        entity.x = river.x2 + entity.r;
      }
    }
  }

  // Solid obstacle circle resolution
  for (let i = 0; i < map.obstacles.length; i++) {
    const ob = map.obstacles[i];
    const dx = entity.x - ob.x;
    const dy = entity.y - ob.y;
    const minDist = entity.r + ob.r;
    const distSq = dx * dx + dy * dy;
    if (distSq < minDist * minDist && distSq > 0.0001) {
      const dist = Math.sqrt(distSq);
      const push = minDist - dist;
      entity.x += (dx / dist) * push;
      entity.y += (dy / dist) * push;
    }
  }
}

export function pointHitsObstacle(x, y, r, map) {
  for (let i = 0; i < map.obstacles.length; i++) {
    const ob = map.obstacles[i];
    const dx = x - ob.x;
    const dy = y - ob.y;
    const d = r + ob.r * 0.72;
    if (dx * dx + dy * dy < d * d) return true;
  }
  return false;
}
