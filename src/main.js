import { sound } from "./audio.js";
import {
  addScreenShake,
  triggerBasicAttack,
  triggerElementalBurst,
  triggerElementalSkill,
  updateCombat,
} from "./combat.js";
import {
  CANVAS_H,
  CANVAS_W,
  MIRA_DIALOGUES,
  QUEST_STAGE,
  WORLD_H,
  WORLD_W,
} from "./constants.js";
import {
  createBoss,
  createInitialSlimes,
  createParty,
  createPlayerState,
  spawnFloatingText,
  spawnParticles,
} from "./entities.js";
import { createWorldMap, resolveEntityCollision } from "./map.js";
import { renderGame } from "./renderer.js";
import { createUIController, saveBestTimeMs } from "./ui.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const keys = new Set();
let mouseDown = false;

const game = {
  phase: "title", // title, playing, paused, defeat, victory
  time: 0,
  elapsedMs: 0,
  hitstop: 0,
  shake: 0,
  combo: 0,
  maxCombo: 0,
  comboTimer: 0,
  reactionsTriggered: 0,
  slimesDefeated: 0,
  questStage: QUEST_STAGE.TALK_MIRA,
  nearbyPrompt: null,
  mouseScreen: { x: CANVAS_W * 0.6, y: CANVAS_H * 0.5 },
  mouseWorld: { x: 400, y: 785 },
  camera: { x: 0, y: 390 },
  dialogue: {
    active: false,
    speaker: "Elder Mira",
    lines: [],
    index: 0,
    onClose: null,
  },
  map: createWorldMap(),
  party: createParty(),
  player: createPlayerState(),
  slimes: createInitialSlimes(),
  boss: createBoss(),
  projectiles: [],
  meteors: [],
  zones: [],
  slashArcs: [],
  rings: [],
  particles: [],
  orbs: [],
  afterimages: [],
  texts: [],
  showBanner: () => {},
  onSlimeDefeated: () => {},
  onBossDefeated: () => {},
  onPartyDefeated: () => {},
};

const ui = createUIController({
  onPlay: () => {
    sound.unlock();
    startNewRun();
  },
  onRestart: () => {
    sound.unlock();
    startNewRun();
  },
  onToggleMute: () => {
    sound.unlock();
    const muted = sound.toggleMute();
    ui.setMuted(muted);
  },
  onTogglePause: () => {
    if (game.phase === "playing") {
      game.phase = "paused";
      ui.updatePhase("paused");
    } else if (game.phase === "paused") {
      game.phase = "playing";
      ui.updatePhase("playing");
    }
  },
  onAdvanceDialogue: () => advanceDialogue(),
  onSwitchHero: (idx) => switchHero(idx),
  onSkillE: () => {
    if (game.phase === "playing" && !game.dialogue.active) {
      sound.unlock();
      triggerElementalSkill(game, game.party[game.player.activeIndex]);
    }
  },
  onSkillQ: () => {
    if (game.phase === "playing" && !game.dialogue.active) {
      sound.unlock();
      triggerElementalBurst(game, game.party[game.player.activeIndex]);
    }
  },
});

game.showBanner = (txt, dur) => ui.showBanner(txt, dur);

game.onSlimeDefeated = () => {
  if (game.questStage === QUEST_STAGE.DEFEAT_SLIMES && game.slimesDefeated >= 6) {
    game.questStage = QUEST_STAGE.OPEN_CHEST;
    game.map.chest.unlocked = true;
    sound.playChestUnlock();
    ui.showBanner("GOLDEN CHEST UNLOCKED IN THE RUINS!", 3200);
  }
};

game.onBossDefeated = () => {
  game.questStage = QUEST_STAGE.VICTORY;
  game.phase = "victory";
  sound.playVictory();
  const isNewBest = saveBestTimeMs(game.elapsedMs);
  ui.showVictory(
    {
      elapsedMs: game.elapsedMs,
      reactionsTriggered: game.reactionsTriggered,
      maxCombo: game.maxCombo,
    },
    isNewBest
  );
  ui.updatePhase("victory");
};

game.onPartyDefeated = () => {
  game.phase = "defeat";
  ui.updatePhase("defeat");
};

function startNewRun() {
  keys.clear();
  mouseDown = false;
  game.phase = "playing";
  game.elapsedMs = 0;
  game.hitstop = 0;
  game.shake = 0;
  game.combo = 0;
  game.maxCombo = 0;
  game.comboTimer = 0;
  game.reactionsTriggered = 0;
  game.slimesDefeated = 0;
  game.questStage = QUEST_STAGE.TALK_MIRA;
  game.nearbyPrompt = null;
  game.dialogue = { active: false, speaker: "Elder Mira", lines: [], index: 0, onClose: null };

  game.map = createWorldMap();
  game.party = createParty();
  game.player = createPlayerState();
  game.slimes = createInitialSlimes();
  game.boss = createBoss();

  game.projectiles = [];
  game.meteors = [];
  game.zones = [];
  game.slashArcs = [];
  game.rings = [];
  game.particles = [];
  game.orbs = [];
  game.afterimages = [];
  game.texts = [];

  game.camera.x = Math.max(0, game.player.x - CANVAS_W * 0.5);
  game.camera.y = Math.max(0, game.player.y - CANVAS_H * 0.5);

  ui.buildPartyCards(game.party);
  ui.updateDialogue(game.dialogue);
  ui.updatePhase("playing");
  ui.showBanner("SUNLIT VALE — SPEAK WITH ELDER MIRA", 2800);
}

function switchHero(idx) {
  if (game.phase !== "playing" || game.dialogue.active) return;
  const { player, party } = game;
  if (idx === player.activeIndex) return;
  if (player.switchCd > 0) return;
  const target = party[idx];
  if (!target || target.hp <= 0) return;

  player.activeIndex = idx;
  player.switchCd = 0.6;
  player.switchFlash = 0.45;
  sound.playSwitch();
  spawnParticles(game.particles, player.x, player.y, "#fde047", 10, {
    speedMin: 60,
    speedMax: 160,
    sizeMin: 2,
    sizeMax: 5,
    glow: true,
  });
}

function tryDash() {
  if (game.phase !== "playing" || game.dialogue.active) return;
  const { player } = game;
  if (player.dashTimer > 0 || player.stamina < 26) return;

  let dx = 0;
  let dy = 0;
  if (keys.has("KeyW") || keys.has("ArrowUp")) dy -= 1;
  if (keys.has("KeyS") || keys.has("ArrowDown")) dy += 1;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) dx -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight")) dx += 1;

  if (dx === 0 && dy === 0) {
    dx = Math.cos(player.aimAngle);
    dy = Math.sin(player.aimAngle);
  } else {
    const len = Math.hypot(dx, dy);
    dx /= len;
    dy /= len;
  }

  player.stamina -= 26;
  player.dashTimer = 0.2;
  player.iFrames = Math.max(player.iFrames, 0.34);
  player.dashVx = dx * 690;
  player.dashVy = dy * 690;
  sound.playDash();
}

function openDialogue(speaker, lines, onClose = null) {
  keys.clear();
  mouseDown = false;
  game.dialogue = { active: true, speaker, lines, index: 0, onClose };
  ui.updateDialogue(game.dialogue);
}

function advanceDialogue() {
  if (!game.dialogue.active) return;
  game.dialogue.index += 1;
  if (game.dialogue.index >= game.dialogue.lines.length) {
    const cb = game.dialogue.onClose;
    game.dialogue.active = false;
    ui.updateDialogue(game.dialogue);
    if (cb) cb();
  } else {
    ui.updateDialogue(game.dialogue);
  }
}

function tryInteract() {
  if (game.phase !== "playing") return;
  if (game.dialogue.active) {
    advanceDialogue();
    return;
  }

  const { player, map } = game;
  const distMira = Math.hypot(player.x - map.elderMira.x, player.y - map.elderMira.y);
  if (distMira <= 85) {
    if (game.questStage === QUEST_STAGE.TALK_MIRA) {
      openDialogue("Elder Mira", MIRA_DIALOGUES.intro, () => {
        if (game.slimesDefeated >= 6) {
          game.questStage = QUEST_STAGE.OPEN_CHEST;
          game.map.chest.unlocked = true;
          sound.playChestUnlock();
          ui.showBanner("GOLDEN CHEST UNLOCKED!", 2800);
        } else {
          game.questStage = QUEST_STAGE.DEFEAT_SLIMES;
          ui.showBanner("QUEST STARTED: DEFEAT 6 ELEMENTAL SLIMES", 2800);
        }
      });
    } else if (game.questStage === QUEST_STAGE.DEFEAT_SLIMES) {
      openDialogue("Elder Mira", MIRA_DIALOGUES.duringSlimes);
    } else if (game.questStage === QUEST_STAGE.OPEN_CHEST) {
      openDialogue("Elder Mira", MIRA_DIALOGUES.chestReady);
    } else {
      openDialogue("Elder Mira", MIRA_DIALOGUES.bossFight);
    }
    return;
  }

  const distChest = Math.hypot(player.x - map.chest.x, player.y - map.chest.y);
  if (distChest <= 85 && map.chest.unlocked && !map.chest.opened) {
    map.chest.opened = true;
    sound.playChestUnlock();
    addScreenShake(game, 6);
    player.atkBuffMult = 1.35;

    for (const h of game.party) {
      h.hp = h.maxHp;
      h.energy = h.burstCost;
    }

    spawnParticles(game.particles, map.chest.x, map.chest.y, "#fbbf24", 30, {
      speedMin: 80,
      speedMax: 240,
      sizeMin: 4,
      sizeMax: 8,
      glow: true,
    });
    spawnFloatingText(game.texts, player.x, player.y - 36, "PARTY POWERED UP! +35% ATK", "#fde047", {
      scale: 1.25,
      bold: true,
      life: 1.4,
    });

    // Awaken the Boss!
    game.questStage = QUEST_STAGE.DEFEAT_BOSS;
    game.boss.awake = true;
    game.boss.awakenAnim = 0.7;
    ui.showBanner("ANCIENT RUIN GOLEM AWAKENS!", 3200);
  }
}

function updateInputAndPlayer(dt) {
  const { player, party, map } = game;
  const hero = party[player.activeIndex];
  if (!hero) return;

  // Cooldowns & timers
  for (const h of party) {
    h.skillCd = Math.max(0, h.skillCd - dt);
    h.burstCd = Math.max(0, h.burstCd - dt);
    h.atkTimer = Math.max(0, h.atkTimer - dt);
  }
  player.switchCd = Math.max(0, player.switchCd - dt);
  player.switchFlash = Math.max(0, player.switchFlash - dt);
  player.iFrames = Math.max(0, player.iFrames - dt);
  player.hurtFlash = Math.max(0, player.hurtFlash - dt);
  player.slashAnim = Math.max(0, player.slashAnim - dt);

  if (player.dashTimer <= 0) {
    player.stamina = Math.min(player.maxStamina, player.stamina + 28 * dt);
  }

  // Update world-space mouse aim
  game.mouseWorld.x = game.mouseScreen.x + game.camera.x;
  game.mouseWorld.y = game.mouseScreen.y + game.camera.y;
  player.aimAngle = Math.atan2(game.mouseWorld.y - player.y, game.mouseWorld.x - player.x);

  if (game.dialogue.active) {
    player.vx = 0;
    player.vy = 0;
    return;
  }

  // Movement
  if (player.dashTimer > 0) {
    player.dashTimer -= dt;
    player.x += player.dashVx * dt;
    player.y += player.dashVy * dt;
    if (Math.random() < 0.75) {
      game.afterimages.push({
        x: player.x,
        y: player.y,
        element: hero.element,
        life: 0.18,
        maxLife: 0.18,
      });
    }
  } else {
    let mx = 0;
    let my = 0;
    if (keys.has("KeyW") || keys.has("ArrowUp")) my -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) my += 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) mx -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) mx += 1;

    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      mx /= len;
      my /= len;
      player.x += mx * hero.speed * dt;
      player.y += my * hero.speed * dt;
      player.walkTime += dt;
    }

    player.x += player.vx * dt;
    player.y += player.vy * dt;
  }

  player.vx *= Math.pow(0.005, dt);
  player.vy *= Math.pow(0.005, dt);
  resolveEntityCollision(player, map);

  // Basic attack while mouse held
  if (mouseDown && hero.atkTimer <= 0) {
    hero.atkTimer = hero.atkCooldown;
    triggerBasicAttack(game, hero);
  }

  // Check nearby interactions
  const distMira = Math.hypot(player.x - map.elderMira.x, player.y - map.elderMira.y);
  const distChest = Math.hypot(player.x - map.chest.x, player.y - map.chest.y);
  if (distMira <= 85) {
    game.nearbyPrompt = "Talk to Elder Mira";
  } else if (distChest <= 85 && !map.chest.opened) {
    game.nearbyPrompt = map.chest.unlocked
      ? "Open Treasure Chest (Power Up!)"
      : "Chest Sealed (Defeat 6 Slimes first)";
  } else {
    game.nearbyPrompt = null;
  }
}

function updateEffects(dt) {
  for (const m of game.map.motes) {
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    if (m.x > WORLD_W + 10) m.x = -10;
    if (m.y > WORLD_H + 10) m.y = -10;
    if (m.y < -10) m.y = WORLD_H + 10;
  }

  for (let i = game.particles.length - 1; i >= 0; i--) {
    const p = game.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.pow(0.15, dt);
    p.vy *= Math.pow(0.15, dt);
    if (p.life <= 0) game.particles.splice(i, 1);
  }

  for (let i = game.slashArcs.length - 1; i >= 0; i--) {
    game.slashArcs[i].life -= dt;
    if (game.slashArcs[i].life <= 0) game.slashArcs.splice(i, 1);
  }

  for (let i = game.rings.length - 1; i >= 0; i--) {
    game.rings[i].life -= dt;
    if (game.rings[i].life <= 0) game.rings.splice(i, 1);
  }

  for (let i = game.afterimages.length - 1; i >= 0; i--) {
    game.afterimages[i].life -= dt;
    if (game.afterimages[i].life <= 0) game.afterimages.splice(i, 1);
  }

  for (let i = game.texts.length - 1; i >= 0; i--) {
    const t = game.texts[i];
    t.life -= dt;
    t.y += t.vy * dt;
    t.vy *= Math.pow(0.2, dt);
    if (t.life <= 0) game.texts.splice(i, 1);
  }
}

function updateCamera(dt) {
  if (game.phase === "title") {
    // Gentle scenic pan across Sunlit Vale
    const panX = 520 + Math.sin(game.time * 0.14) * 420;
    const panY = 390 + Math.cos(game.time * 0.18) * 140;
    game.camera.x = Math.max(0, Math.min(WORLD_W - CANVAS_W, panX));
    game.camera.y = Math.max(0, Math.min(WORLD_H - CANVAS_H, panY));
    return;
  }

  const lookX = Math.cos(game.player.aimAngle) * 38;
  const lookY = Math.sin(game.player.aimAngle) * 28;
  const targetX = Math.max(0, Math.min(WORLD_W - CANVAS_W, game.player.x + lookX - CANVAS_W / 2));
  const targetY = Math.max(0, Math.min(WORLD_H - CANVAS_H, game.player.y + lookY - CANVAS_H / 2));

  const smooth = 1 - Math.pow(0.001, dt);
  game.camera.x += (targetX - game.camera.x) * smooth;
  game.camera.y += (targetY - game.camera.y) * smooth;
}

// Event Listeners
window.addEventListener("keydown", (e) => {
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
    e.preventDefault();
  }
  keys.add(e.code);

  if (e.code === "KeyM") {
    sound.unlock();
    ui.setMuted(sound.toggleMute());
    return;
  }

  if (e.code === "Escape" || e.code === "KeyP") {
    if (game.phase === "playing") {
      game.phase = "paused";
      ui.updatePhase("paused");
    } else if (game.phase === "paused") {
      game.phase = "playing";
      ui.updatePhase("playing");
    }
    return;
  }

  if (game.phase !== "playing") return;
  sound.unlock();

  if (e.code === "Digit1") switchHero(0);
  else if (e.code === "Digit2") switchHero(1);
  else if (e.code === "Digit3") switchHero(2);
  else if (e.code === "Space" || e.code === "ShiftLeft" || e.code === "ShiftRight") tryDash();
  else if (e.code === "KeyE" && !game.dialogue.active) {
    triggerElementalSkill(game, game.party[game.player.activeIndex]);
  } else if (e.code === "KeyQ" && !game.dialogue.active) {
    triggerElementalBurst(game, game.party[game.player.activeIndex]);
  } else if (e.code === "KeyF") {
    tryInteract();
  }
});

window.addEventListener("keyup", (e) => {
  keys.delete(e.code);
});

window.addEventListener("blur", () => {
  keys.clear();
  mouseDown = false;
});

function updateMousePos(e) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  game.mouseScreen.x = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
  game.mouseScreen.y = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
}

canvas.addEventListener("mousemove", updateMousePos);
canvas.addEventListener("mousedown", (e) => {
  if (e.button !== 0) return;
  sound.unlock();
  updateMousePos(e);
  if (game.phase === "playing" && !game.dialogue.active) {
    mouseDown = true;
  }
});
window.addEventListener("mouseup", (e) => {
  if (e.button === 0) mouseDown = false;
});

// Initialize UI & Start 60 FPS Loop
ui.setMuted(sound.muted);
ui.buildPartyCards(game.party);
ui.updatePhase("title");

let lastTime = performance.now();
function frame(now) {
  const rawDt = (now - lastTime) / 1000;
  lastTime = now;
  const dt = Math.min(rawDt, 0.05);

  if (game.phase !== "paused") {
    game.time += dt;
  }

  if (game.phase === "playing") {
    if (!game.dialogue.active) {
      game.elapsedMs += dt * 1000;
    }

    if (game.comboTimer > 0) {
      game.comboTimer -= dt;
      if (game.comboTimer <= 0) game.combo = 0;
    }

    game.shake = Math.max(0, game.shake - dt * 32);

    if (game.hitstop > 0) {
      game.hitstop -= dt;
    } else {
      updateInputAndPlayer(dt);
      if (!game.dialogue.active) {
        updateCombat(game, dt);
      }
      updateEffects(dt);
    }

    updateCamera(dt);
    ui.syncHUD(game);
  } else if (game.phase === "title") {
    updateEffects(dt);
    updateCamera(dt);
  }

  renderGame(ctx, game);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
