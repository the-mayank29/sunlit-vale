import { ELEMENTS, ELEMENT_COLORS, HERO_DEFS } from "./constants.js";

export function createParty() {
  return HERO_DEFS.map((def) => ({
    ...def,
    hp: def.maxHp,
    energy: 30, // Start half-charged so players feel bursts early
    skillCd: 0,
    burstCd: 0,
    atkTimer: 0,
    comboStep: 0,
  }));
}

export function createPlayerState() {
  return {
    x: 245,
    y: 785,
    vx: 0,
    vy: 0,
    r: 18,
    aimAngle: 0,
    activeIndex: 0,
    switchCd: 0,
    switchFlash: 0,
    stamina: 100,
    maxStamina: 100,
    dashTimer: 0,
    dashVx: 0,
    dashVy: 0,
    iFrames: 0,
    atkBuffMult: 1.0,
    walkTime: 0,
    slashAnim: 0,
    hurtFlash: 0,
    // Off-field Glacia Q orbiting shards
    iceOrbitTimer: 0,
    iceOrbitAngle: 0,
    iceOrbitHitCd: new Map(),
  };
}

export function createSlime(id, element, x, y) {
  return {
    id,
    kind: "slime",
    name: `${element[0] + element.slice(1).toLowerCase()} Slime`,
    element,
    innateElement: element,
    x,
    y,
    homeX: x,
    homeY: y,
    vx: 0,
    vy: 0,
    r: 22,
    hp: 165,
    maxHp: 165,
    aura: element,
    auraTimer: 999,
    frozenTimer: 0,
    hitFlash: 0,
    hopPhase: Math.random() * Math.PI * 2,
    atkCooldown: 1.0 + Math.random() * 1.0,
    telegraphTimer: 0,
    telegraphTarget: null,
    dead: false,
  };
}

export function createInitialSlimes() {
  return [
    createSlime("slime-1", ELEMENTS.PYRO, 1140, 680),
    createSlime("slime-2", ELEMENTS.HYDRO, 1220, 820),
    createSlime("slime-3", ELEMENTS.CRYO, 1340, 640),
    createSlime("slime-4", ELEMENTS.PYRO, 1460, 810),
    createSlime("slime-5", ELEMENTS.HYDRO, 1520, 560),
    createSlime("slime-6", ELEMENTS.CRYO, 1570, 890),
  ];
}

export function createBoss() {
  return {
    id: "boss-golem",
    kind: "boss",
    name: "Ancient Ruin Golem",
    element: null,
    innateElement: null,
    x: 2050,
    y: 750,
    homeX: 2050,
    homeY: 750,
    vx: 0,
    vy: 0,
    r: 46,
    hp: 1350,
    maxHp: 1350,
    aura: null,
    auraTimer: 0,
    frozenTimer: 0,
    hitFlash: 0,
    awake: false,
    awakenAnim: 0,
    aiState: "idle", // idle, chase, telegraph_slam, recover, telegraph_spin
    aiTimer: 1.2,
    slamTarget: { x: 2050, y: 750 },
    slamRadius: 125,
    slamTotalTime: 1.05,
    facingAngle: Math.PI,
    walkPhase: 0,
    dead: false,
  };
}

export function spawnParticles(particles, x, y, color, count = 10, opts = {}) {
  const {
    speedMin = 40,
    speedMax = 180,
    sizeMin = 3,
    sizeMax = 7,
    lifeMin = 0.25,
    lifeMax = 0.55,
    gravity = 0,
    glow = false,
  } = opts;

  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = speedMin + Math.random() * (speedMax - speedMin);
    const life = lifeMin + Math.random() * (lifeMax - lifeMin);
    particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      r: sizeMin + Math.random() * (sizeMax - sizeMin),
      color,
      life,
      maxLife: life,
      gravity,
      glow,
    });
  }
}

export function spawnFloatingText(texts, x, y, text, color, opts = {}) {
  const { scale = 1, vy = -58, life = 0.85, bold = false } = opts;
  texts.push({
    x: x + (Math.random() - 0.5) * 18,
    y,
    vy,
    text,
    color,
    scale,
    life,
    maxLife: life,
    bold,
  });
}

export function spawnElementalOrb(orbs, x, y, element, amount = 10) {
  const a = Math.random() * Math.PI * 2;
  const sp = 90 + Math.random() * 70;
  orbs.push({
    x,
    y,
    vx: Math.cos(a) * sp,
    vy: Math.sin(a) * sp,
    element,
    color: ELEMENT_COLORS[element]?.main || "#fbbf24",
    amount,
    age: 0,
    life: 12,
  });
}
