import { CANVAS_H, CANVAS_W, ELEMENTS, ELEMENT_COLORS, QUEST_STAGE, WORLD_H, WORLD_W } from "./constants.js";

export function renderPortrait(canvas, hero) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const elColor = ELEMENT_COLORS[hero.element].main;
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.4, 4, w * 0.5, h * 0.5, w * 0.65);
  grad.addColorStop(0, elColor);
  grad.addColorStop(1, "#0f172a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Shoulders / cape
  ctx.fillStyle = hero.outfitColor;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.96, w * 0.36, h * 0.28, 0, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = "#0b1120";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Back hair
  ctx.fillStyle = hero.hairColor;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.46, w * 0.28, 0, Math.PI * 2);
  ctx.fill();

  // Face
  ctx.fillStyle = "#fde4cf";
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.52, w * 0.21, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Anime eyes
  ctx.fillStyle = elColor;
  ctx.beginPath();
  ctx.ellipse(w * 0.42, h * 0.53, 2.6, 3.6, 0, 0, Math.PI * 2);
  ctx.ellipse(w * 0.58, h * 0.53, 2.6, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(w * 0.405, h * 0.505, 1.8, 1.8);
  ctx.fillRect(w * 0.565, h * 0.505, 1.8, 1.8);

  // Front bangs
  ctx.fillStyle = hero.hairColor;
  ctx.beginPath();
  ctx.moveTo(w * 0.27, h * 0.48);
  ctx.quadraticCurveTo(w * 0.38, h * 0.26, w * 0.5, h * 0.26);
  ctx.quadraticCurveTo(w * 0.64, h * 0.26, w * 0.73, h * 0.48);
  ctx.lineTo(w * 0.62, h * 0.42);
  ctx.lineTo(w * 0.52, h * 0.47);
  ctx.lineTo(w * 0.42, h * 0.41);
  ctx.closePath();
  ctx.fill();

  // Highlight
  ctx.strokeStyle = hero.hairHighlight;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.38, w * 0.14, Math.PI * 1.15, Math.PI * 1.75);
  ctx.stroke();
}

export function renderGame(ctx, game) {
  const { camera, time } = game;
  ctx.save();
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  // Camera + screen shake transform
  const shakeX = game.shake > 0.2 ? (Math.random() - 0.5) * game.shake * 2 : 0;
  const shakeY = game.shake > 0.2 ? (Math.random() - 0.5) * game.shake * 2 : 0;
  ctx.translate(-camera.x + shakeX, -camera.y + shakeY);

  drawWorldGround(ctx, game, time);
  drawZones(ctx, game, time);
  drawTelegraphs(ctx, game, time);

  // Y-sorted render list for crisp depth
  const drawables = [];
  const { map, player, slimes, boss } = game;

  for (const ob of map.obstacles) {
    drawables.push({ y: ob.y, fn: () => drawObstacle(ctx, ob, game, time) });
  }
  drawables.push({ y: map.elderMira.y, fn: () => drawElderMira(ctx, map.elderMira, game, time) });
  drawables.push({ y: map.chest.y, fn: () => drawChest(ctx, map.chest, time) });

  for (const s of slimes) {
    if (!s.dead) {
      drawables.push({ y: s.y, fn: () => drawSlime(ctx, s, time) });
    }
  }
  if (boss && !boss.dead) {
    drawables.push({ y: boss.y, fn: () => drawBoss(ctx, boss, time) });
  }
  if (game.phase !== "title") {
    drawables.push({ y: player.y, fn: () => drawPlayer(ctx, game, time) });
  }

  drawables.sort((a, b) => a.y - b.y);
  for (let i = 0; i < drawables.length; i++) {
    drawables[i].fn();
  }

  drawOrbs(ctx, game.orbs, time);
  drawProjectiles(ctx, game.projectiles, time);
  drawMeteors(ctx, game.meteors);
  drawSlashArcs(ctx, game.slashArcs);
  drawRings(ctx, game.rings);
  drawParticles(ctx, game.particles);
  drawMotes(ctx, map.motes, camera);
  drawFloatingTexts(ctx, game.texts);

  ctx.restore();

  // Screen-space subtle vignette + offscreen quest waypoint indicator
  if (game.phase === "playing") {
    drawWaypointArrow(ctx, game, time);
    drawCursorReticle(ctx, game);
  }
}

function drawWorldGround(ctx, game, time) {
  const { map } = game;

  // Lush meadow base
  const bgGrad = ctx.createLinearGradient(0, 0, WORLD_W, 0);
  bgGrad.addColorStop(0, "#52a447");
  bgGrad.addColorStop(0.55, "#4c9a45");
  bgGrad.addColorStop(0.75, "#488847");
  bgGrad.addColorStop(1, "#57625d");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // Subtle sunlit meadow patches
  ctx.fillStyle = "rgba(163, 230, 53, 0.14)";
  ctx.beginPath();
  ctx.ellipse(380, 740, 260, 220, 0, 0, Math.PI * 2);
  ctx.ellipse(1340, 750, 310, 260, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shrine Stone Plaza
  ctx.fillStyle = "#cbd5e1";
  ctx.beginPath();
  ctx.ellipse(map.shrine.x + 35, map.shrine.y + 35, 160, 125, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 4;
  ctx.stroke();

  // Cobblestone road from Shrine -> Bridge -> Ruins
  ctx.strokeStyle = "#d6c7a9";
  ctx.lineCap = "round";
  ctx.lineWidth = 68;
  ctx.beginPath();
  ctx.moveTo(390, 750);
  ctx.quadraticCurveTo(630, 760, 895, 750);
  ctx.quadraticCurveTo(1260, 740, 1740, 750);
  ctx.stroke();

  ctx.strokeStyle = "rgba(120, 100, 75, 0.28)";
  ctx.lineWidth = 74;
  ctx.stroke();
  ctx.strokeStyle = "#dfd2b5";
  ctx.lineWidth = 60;
  ctx.stroke();

  // Ancient Ruins Stone Floor & Arcane Rune Circle
  const ac = map.arenaCenter;
  ctx.fillStyle = "#64748b";
  ctx.beginPath();
  ctx.ellipse(ac.x, ac.y, 310, 345, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = "#758599";
  ctx.beginPath();
  ctx.ellipse(ac.x, ac.y, 240, 270, 0, 0, Math.PI * 2);
  ctx.fill();

  // Glowing Rune Circle in ruins
  const runeGlow = game.boss && game.boss.awake ? "#f87171" : "#38bdf8";
  ctx.save();
  ctx.strokeStyle = runeGlow;
  ctx.globalAlpha = 0.28 + Math.sin(time * 2.5) * 0.1;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(ac.x, ac.y, 170, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(ac.x, ac.y, 130, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Crystal River
  const { river } = map;
  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(river.x1, 0, river.x2 - river.x1, WORLD_H);

  // River banks
  ctx.fillStyle = "#c2b280";
  ctx.fillRect(river.x1 - 10, 0, 12, WORLD_H);
  ctx.fillRect(river.x2 - 2, 0, 12, WORLD_H);

  // Animated water ripples
  ctx.strokeStyle = "rgba(224, 242, 254, 0.55)";
  ctx.lineWidth = 2.5;
  for (let y = 20; y < WORLD_H; y += 52) {
    const shift = ((time * 48 + y * 0.7) % 52) - 26;
    const xOff = Math.sin(y * 0.05 + time * 2) * 12;
    ctx.beginPath();
    ctx.moveTo(river.x1 + 26 + xOff, y + shift);
    ctx.lineTo(river.x1 + 52 + xOff, y + shift + 16);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(river.x2 - 42 - xOff, y + shift + 10);
    ctx.lineTo(river.x2 - 20 - xOff, y + shift + 24);
    ctx.stroke();
  }

  // Wooden Bridge
  const bx = river.x1 - 14;
  const bw = river.x2 - river.x1 + 28;
  const by = river.bridgeY1;
  const bh = river.bridgeY2 - river.bridgeY1;

  ctx.fillStyle = "rgba(15, 23, 42, 0.25)";
  ctx.fillRect(bx + 6, by + 10, bw, bh);

  ctx.fillStyle = "#925e34";
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = "#452711";
  ctx.lineWidth = 3;
  ctx.strokeRect(bx, by, bw, bh);

  // Bridge planks
  ctx.strokeStyle = "#5c381b";
  ctx.lineWidth = 2;
  for (let px = bx + 16; px < bx + bw; px += 18) {
    ctx.beginPath();
    ctx.moveTo(px, by + 4);
    ctx.lineTo(px, by + bh - 4);
    ctx.stroke();
  }
  // Bridge railings
  ctx.fillStyle = "#b47844";
  ctx.fillRect(bx - 4, by - 5, bw + 8, 12);
  ctx.fillRect(bx - 4, by + bh - 7, bw + 8, 12);
  ctx.strokeRect(bx - 4, by - 5, bw + 8, 12);
  ctx.strokeRect(bx - 4, by + bh - 7, bw + 8, 12);

  // Flowers & Swaying Grass
  for (const f of map.flowers) {
    const sway = Math.sin(time * 2.2 + f.phase) * 1.5;
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x + sway, f.y, f.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#357a33";
  ctx.lineWidth = 2;
  for (const g of map.grassTufts) {
    const sway = Math.sin(time * 2.8 + g.phase) * 3;
    ctx.beginPath();
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(g.x + sway - 2, g.y - g.h);
    ctx.moveTo(g.x + 3, g.y);
    ctx.lineTo(g.x + 4 + sway, g.y - g.h * 0.85);
    ctx.stroke();
  }
}

function drawZones(ctx, game, time) {
  for (const z of game.zones) {
    if (z.kind === "rain") {
      const alpha = Math.min(1, z.life / 0.6);
      ctx.save();
      ctx.globalAlpha = alpha;
      const grad = ctx.createRadialGradient(z.x, z.y, 10, z.x, z.y, z.r);
      grad.addColorStop(0, "rgba(56, 189, 248, 0.28)");
      grad.addColorStop(0.8, "rgba(14, 165, 233, 0.18)");
      grad.addColorStop(1, "rgba(74, 222, 128, 0.35)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#7dd3fc";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([10, 6]);
      ctx.lineDashOffset = -time * 40;
      ctx.stroke();
      ctx.setLineDash([]);

      // Falling rain streaks
      ctx.strokeStyle = "rgba(186, 230, 253, 0.75)";
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 16; i++) {
        const rx = z.x + Math.sin(i * 1.9 + time * 1.3) * (z.r * 0.78);
        const ry = z.y + (((time * 240 + i * 37) % (z.r * 1.4)) - z.r * 0.7);
        if (Math.hypot(rx - z.x, ry - z.y) < z.r - 8) {
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 3, ry + 14);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }
}

function drawTelegraphs(ctx, game, time) {
  // Meteor ground warning rings
  for (const m of game.meteors) {
    if (m.elapsed < m.delay) continue;
    const prog = Math.min(1, (m.elapsed - m.delay) / m.fallTime);
    ctx.save();
    ctx.fillStyle = "rgba(251, 146, 60, 0.18)";
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fb923c";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = "rgba(239, 68, 68, 0.32)";
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r * prog, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Boss clear red telegraphed slam circle!
  const boss = game.boss;
  if (boss && !boss.dead && boss.awake && boss.aiState === "telegraph_slam") {
    const prog = 1 - Math.max(0, boss.aiTimer / boss.slamTotalTime);
    const { x, y } = boss.slamTarget;
    const r = boss.slamRadius;

    ctx.save();
    ctx.fillStyle = "rgba(239, 68, 68, 0.18)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(239, 68, 68, 0.34)";
    ctx.beginPath();
    ctx.arc(x, y, r * prog, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();

    // Inner crosshair pulse
    ctx.strokeStyle = `rgba(254, 202, 202, ${0.5 + Math.sin(time * 20) * 0.3})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Slime hop telegraph line
  for (const s of game.slimes) {
    if (!s.dead && s.telegraphTimer > 0 && s.telegraphTarget) {
      ctx.save();
      ctx.strokeStyle = "rgba(239, 68, 68, 0.7)";
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.telegraphTarget.x, s.telegraphTarget.y);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawObstacle(ctx, ob, game, time) {
  if (ob.kind === "tree") {
    const s = ob.scale || 1;
    // Shadow
    ctx.fillStyle = "rgba(15, 23, 42, 0.25)";
    ctx.beginPath();
    ctx.ellipse(ob.x + 6, ob.y + 14, 34 * s, 18 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Trunk
    ctx.fillStyle = "#7c4a27";
    ctx.strokeStyle = "#2b1708";
    ctx.lineWidth = 3;
    ctx.fillRect(ob.x - 9 * s, ob.y - 18 * s, 18 * s, 28 * s);
    ctx.strokeRect(ob.x - 9 * s, ob.y - 18 * s, 18 * s, 28 * s);

    // Cel-shaded canopy puffs
    const puffs = [
      { dx: -16 * s, dy: -32 * s, r: 24 * s, c: "#166534" },
      { dx: 16 * s, dy: -30 * s, r: 23 * s, c: "#15803d" },
      { dx: 0, dy: -46 * s, r: 28 * s, c: "#22c55e" },
    ];
    for (const p of puffs) {
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(ob.x + p.dx, ob.y + p.dy, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#052e16";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    // Sunlit highlight
    ctx.fillStyle = "rgba(187, 247, 208, 0.45)";
    ctx.beginPath();
    ctx.arc(ob.x - 8 * s, ob.y - 54 * s, 12 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (ob.kind === "rock") {
    ctx.fillStyle = "rgba(15, 23, 42, 0.24)";
    ctx.beginPath();
    ctx.ellipse(ob.x + 4, ob.y + 8, ob.r * 1.05, ob.r * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#94a3b8";
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ob.x - ob.r, ob.y + 4);
    ctx.lineTo(ob.x - ob.r * 0.6, ob.y - ob.r * 0.85);
    ctx.lineTo(ob.x + ob.r * 0.45, ob.y - ob.r * 0.75);
    ctx.lineTo(ob.x + ob.r, ob.y + 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (ob.kind === "pillar") {
    ctx.fillStyle = "rgba(15, 23, 42, 0.3)";
    ctx.beginPath();
    ctx.ellipse(ob.x + 6, ob.y + 10, 30, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#94a3b8";
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 3;
    ctx.fillRect(ob.x - 20, ob.y - 58, 40, 68);
    ctx.strokeRect(ob.x - 20, ob.y - 58, 40, 68);

    // Glowing rune band
    ctx.fillStyle = game.boss && game.boss.awake ? "#f87171" : "#38bdf8";
    ctx.fillRect(ob.x - 16, ob.y - 36, 32, 6);
  } else if (ob.kind === "shrine") {
    ctx.fillStyle = "rgba(15, 23, 42, 0.28)";
    ctx.beginPath();
    ctx.ellipse(ob.x + 5, ob.y + 14, 46, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stone pedestal
    ctx.fillStyle = "#e2e8f0";
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(ob.x - 32, ob.y - 26, 64, 40, 8);
    ctx.fill();
    ctx.stroke();

    // Shrine obelisk & Crystal
    ctx.fillStyle = "#cbd5e1";
    ctx.beginPath();
    ctx.moveTo(ob.x - 18, ob.y - 26);
    ctx.lineTo(ob.x, ob.y - 84);
    ctx.lineTo(ob.x + 18, ob.y - 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const restored = game.questStage === QUEST_STAGE.VICTORY;
    const floatY = Math.sin(time * 3) * 5;
    ctx.fillStyle = restored ? "#38bdf8" : "rgba(148, 163, 184, 0.5)";
    ctx.beginPath();
    ctx.moveTo(ob.x, ob.y - 112 + floatY);
    ctx.lineTo(ob.x + 12, ob.y - 94 + floatY);
    ctx.lineTo(ob.x, ob.y - 76 + floatY);
    ctx.lineTo(ob.x - 12, ob.y - 94 + floatY);
    ctx.closePath();
    ctx.fill();
    if (restored) {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

function drawElderMira(ctx, mira, game, time) {
  const bob = Math.sin(time * 2.5) * 2;
  ctx.fillStyle = "rgba(15, 23, 42, 0.28)";
  ctx.beginPath();
  ctx.ellipse(mira.x, mira.y + 15, 16, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Robe
  ctx.fillStyle = "#0f766e";
  ctx.strokeStyle = "#042f2e";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(mira.x - 14, mira.y + 13);
  ctx.lineTo(mira.x - 9, mira.y - 14 + bob);
  ctx.lineTo(mira.x + 9, mira.y - 14 + bob);
  ctx.lineTo(mira.x + 14, mira.y + 13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Head & silver hair
  ctx.fillStyle = "#fde4cf";
  ctx.beginPath();
  ctx.arc(mira.x, mira.y - 22 + bob, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#e2e8f0";
  ctx.beginPath();
  ctx.arc(mira.x, mira.y - 26 + bob, 11.5, Math.PI, 0);
  ctx.fill();

  // Staff
  ctx.strokeStyle = "#b45309";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(mira.x + 15, mira.y + 12);
  ctx.lineTo(mira.x + 17, mira.y - 28 + bob);
  ctx.stroke();

  // Quest indicator (!) or (?)
  const marker = game.questStage === QUEST_STAGE.TALK_MIRA ? "!" : "?";
  const markerColor = game.questStage === QUEST_STAGE.TALK_MIRA ? "#fbbf24" : "#93c5fd";
  const mBob = Math.sin(time * 4.5) * 3;
  ctx.fillStyle = markerColor;
  ctx.font = "900 20px sans-serif";
  ctx.textAlign = "center";
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 4;
  ctx.strokeText(marker, mira.x, mira.y - 44 + mBob);
  ctx.fillText(marker, mira.x, mira.y - 44 + mBob);
}

function drawChest(ctx, chest, time) {
  ctx.fillStyle = "rgba(15, 23, 42, 0.3)";
  ctx.beginPath();
  ctx.ellipse(chest.x, chest.y + 14, 24, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Golden beacon if unlocked and unopened
  if (chest.unlocked && !chest.opened) {
    ctx.save();
    const grad = ctx.createLinearGradient(chest.x, chest.y - 160, chest.x, chest.y);
    grad.addColorStop(0, "rgba(251, 191, 36, 0)");
    grad.addColorStop(1, `rgba(251, 191, 36, ${0.32 + Math.sin(time * 5) * 0.1})`);
    ctx.fillStyle = grad;
    ctx.fillRect(chest.x - 22, chest.y - 160, 44, 160);
    ctx.restore();
  }

  // Chest body
  ctx.fillStyle = chest.opened ? "#78350f" : "#b45309";
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(chest.x - 20, chest.y - 12, 40, 24, 5);
  ctx.fill();
  ctx.stroke();

  // Gold trim
  ctx.fillStyle = chest.unlocked ? "#fbbf24" : "#94a3b8";
  ctx.fillRect(chest.x - 20, chest.y - 3, 40, 5);
  ctx.fillRect(chest.x - 4, chest.y - 8, 8, 12);

  // Seal ring if locked
  if (!chest.unlocked && !chest.opened) {
    ctx.strokeStyle = "#f87171";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(chest.x, chest.y, 28, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawPlayer(ctx, game, time) {
  const { player, party } = game;
  const hero = party[player.activeIndex];
  if (!hero) return;

  // Dash afterimage ghosts
  for (const g of game.afterimages) {
    ctx.save();
    ctx.globalAlpha = (g.life / g.maxLife) * 0.45;
    ctx.fillStyle = ELEMENT_COLORS[g.element].glow;
    ctx.beginPath();
    ctx.arc(g.x, g.y - 8, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  if (player.iFrames > 0 && Math.floor(time * 24) % 2 === 0) {
    ctx.globalAlpha = 0.55;
  }

  // Ground shadow
  ctx.fillStyle = "rgba(15, 23, 42, 0.32)";
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 15, 16, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  const bob = Math.sin(player.walkTime * 11) * 2.5;
  const dirX = Math.cos(player.aimAngle);
  const dirY = Math.sin(player.aimAngle);

  // Cape / Scarf fluttering behind
  ctx.fillStyle = hero.capeColor;
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(player.x - dirX * 4, player.y - 4 + bob);
  ctx.lineTo(player.x - dirX * 20 - dirY * 9, player.y + 10 + bob);
  ctx.lineTo(player.x - dirX * 20 + dirY * 9, player.y + 10 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Body / Tunic
  ctx.fillStyle = hero.outfitColor;
  ctx.beginPath();
  ctx.roundRect(player.x - 11, player.y - 10 + bob, 22, 22, 7);
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.fillStyle = "#fde4cf";
  ctx.beginPath();
  ctx.arc(player.x, player.y - 20 + bob, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair cap + anime spikes
  ctx.fillStyle = hero.hairColor;
  ctx.beginPath();
  ctx.arc(player.x, player.y - 23 + bob, 12.5, Math.PI * 0.9, Math.PI * 2.1);
  ctx.lineTo(player.x + 8, player.y - 16 + bob);
  ctx.lineTo(player.x, player.y - 20 + bob);
  ctx.lineTo(player.x - 8, player.y - 16 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Eyes looking toward aim
  const ex = dirX * 3.5;
  const ey = dirY * 2;
  ctx.fillStyle = ELEMENT_COLORS[hero.element].main;
  ctx.beginPath();
  ctx.arc(player.x - 4 + ex, player.y - 18 + ey + bob, 2, 0, Math.PI * 2);
  ctx.arc(player.x + 4 + ex, player.y - 18 + ey + bob, 2, 0, Math.PI * 2);
  ctx.fill();

  // Weapon held toward aim
  const wx = player.x + dirX * 19;
  const wy = player.y - 4 + dirY * 14 + bob;
  if (hero.id === "ignis") {
    // Floating Pyro Catalyst Orb
    ctx.fillStyle = "#ff6b35";
    ctx.beginPath();
    ctx.arc(wx, wy - 4, 6 + Math.sin(time * 8) * 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (hero.id === "aqualin") {
    // Hydro Bow arc
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(player.x + dirX * 12, player.y - 4 + dirY * 10 + bob, 13, player.aimAngle - 0.9, player.aimAngle + 0.9);
    ctx.stroke();
  } else if (hero.id === "glacia") {
    // Cryo Sword
    const swing = player.slashAnim > 0 ? Math.sin(player.slashAnim * 30) * 1.1 : 0.4;
    const sAngle = player.aimAngle + swing;
    ctx.strokeStyle = "#cffafe";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(player.x + dirX * 10, player.y - 2 + dirY * 8 + bob);
    ctx.lineTo(player.x + Math.cos(sAngle) * 34, player.y - 2 + Math.sin(sAngle) * 34 + bob);
    ctx.stroke();
  }

  // Switch burst ring flash
  if (player.switchFlash > 0) {
    ctx.strokeStyle = ELEMENT_COLORS[hero.element].light;
    ctx.lineWidth = 4;
    ctx.globalAlpha = player.switchFlash * 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y - 4, 38 * (1.2 - player.switchFlash), 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();

  // Orbiting Cryo Shards (Glacia Q)
  if (player.iceOrbitTimer > 0) {
    const orbitR = 86;
    for (let s = 0; s < 4; s++) {
      const a = player.iceOrbitAngle + (s * Math.PI) / 2;
      const sx = player.x + Math.cos(a) * orbitR;
      const sy = player.y + Math.sin(a) * orbitR;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = "#67e8f9";
      ctx.strokeStyle = "#ecfeff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(7, 0);
      ctx.lineTo(0, 14);
      ctx.lineTo(-7, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawSlime(ctx, s, time) {
  const colors = ELEMENT_COLORS[s.element];
  const hop = s.frozenTimer > 0 ? 0 : Math.abs(Math.sin(s.hopPhase)) * 7;

  // Shadow
  ctx.fillStyle = "rgba(15, 23, 42, 0.28)";
  ctx.beginPath();
  ctx.ellipse(s.x, s.y + 14, s.r * 0.95, s.r * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();

  // Jelly dome
  ctx.save();
  ctx.fillStyle = s.hitFlash > 0 ? "#ffffff" : colors.main;
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(s.x, s.y - hop, s.r, s.r * 0.85, 0, Math.PI, 0);
  ctx.quadraticCurveTo(s.x + s.r, s.y + 12 - hop, s.x, s.y + 13 - hop);
  ctx.quadraticCurveTo(s.x - s.r, s.y + 12 - hop, s.x - s.r, s.y - hop);
  ctx.fill();
  ctx.stroke();

  // Gloss highlight
  ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
  ctx.beginPath();
  ctx.ellipse(s.x - 7, s.y - 8 - hop, 6, 3.5, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Cute angry anime eyes
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(s.x - 6, s.y - 1 - hop, 2.5, 0, Math.PI * 2);
  ctx.arc(s.x + 6, s.y - 1 - hop, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Elemental crest
  ctx.fillStyle = colors.light;
  if (s.element === ELEMENTS.PYRO) {
    ctx.beginPath();
    ctx.moveTo(s.x, s.y - s.r - 8 - hop);
    ctx.lineTo(s.x + 6, s.y - s.r + 3 - hop);
    ctx.lineTo(s.x - 6, s.y - s.r + 3 - hop);
    ctx.closePath();
    ctx.fill();
  } else if (s.element === ELEMENTS.CRYO) {
    ctx.fillRect(s.x - 4, s.y - s.r - 6 - hop, 8, 8);
  } else {
    ctx.beginPath();
    ctx.arc(s.x, s.y - s.r - 2 - hop, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ice Block overlay when FROZEN
  if (s.frozenTimer > 0) {
    ctx.fillStyle = "rgba(103, 232, 249, 0.48)";
    ctx.strokeStyle = "#ecfeff";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(s.x - s.r - 4, s.y - s.r - 6, (s.r + 4) * 2, s.r * 2, 6);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // HP Bar + Elemental Aura Badge
  drawEnemyOverhead(ctx, s, time);
}

function drawBoss(ctx, boss, time) {
  const bob = boss.awake ? Math.sin(boss.walkPhase) * 3 : 0;

  ctx.fillStyle = "rgba(15, 23, 42, 0.38)";
  ctx.beginPath();
  ctx.ellipse(boss.x, boss.y + 28, boss.r * 1.15, boss.r * 0.58, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  const bodyColor = boss.hitFlash > 0 ? "#ffffff" : "#475569";
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 3.5;

  // Heavy Stone Torso
  ctx.beginPath();
  ctx.roundRect(boss.x - 36, boss.y - 38 + bob, 72, 64, 14);
  ctx.fill();
  ctx.stroke();

  // Shoulders / Pauldrons
  ctx.fillStyle = boss.hitFlash > 0 ? "#ffffff" : "#64748b";
  ctx.beginPath();
  ctx.roundRect(boss.x - 52, boss.y - 32 + bob, 22, 36, 8);
  ctx.roundRect(boss.x + 30, boss.y - 32 + bob, 22, 36, 8);
  ctx.fill();
  ctx.stroke();

  // Glowing Core Eye
  const enraged = boss.hp < boss.maxHp * 0.5;
  const eyeColor = !boss.awake ? "#64748b" : enraged ? "#ef4444" : "#f59e0b";
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(boss.x, boss.y - 10 + bob, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = eyeColor;
  ctx.beginPath();
  ctx.arc(boss.x, boss.y - 10 + bob, 8 + (boss.awake ? Math.sin(time * 7) * 1.5 : 0), 0, Math.PI * 2);
  ctx.fill();

  // Frozen crystal shell
  if (boss.frozenTimer > 0) {
    ctx.fillStyle = "rgba(103, 232, 249, 0.42)";
    ctx.strokeStyle = "#ecfeff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(boss.x - 54, boss.y - 44, 108, 78, 12);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  if (boss.awake) {
    drawEnemyOverhead(ctx, boss, time, true);
  }
}

function drawEnemyOverhead(ctx, enemy, time, skipHpBar = false) {
  const topY = enemy.y - enemy.r - 18;

  if (!skipHpBar) {
    const bw = 38;
    const bh = 5;
    ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
    ctx.fillRect(enemy.x - bw / 2, topY, bw, bh);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(enemy.x - bw / 2, topY, bw * (enemy.hp / enemy.maxHp), bh);
  }

  // Elemental Aura Icon above HP bar
  if (enemy.aura) {
    const ay = topY - 14;
    const c = ELEMENT_COLORS[enemy.aura] || ELEMENT_COLORS.PYRO;
    const pulse = 1 + Math.sin(time * 6) * 0.08;

    ctx.save();
    ctx.translate(enemy.x, ay);
    ctx.scale(pulse, pulse);

    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.strokeStyle = c.main;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = c.light;
    if (enemy.aura === ELEMENTS.PYRO) {
      // Flame icon
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.quadraticCurveTo(6, 0, 3, 5);
      ctx.lineTo(0, 3);
      ctx.lineTo(-3, 5);
      ctx.quadraticCurveTo(-6, 0, 0, -6);
      ctx.fill();
    } else if (enemy.aura === ELEMENTS.HYDRO) {
      // Droplet icon
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.quadraticCurveTo(5, 1, 0, 6);
      ctx.quadraticCurveTo(-5, 1, 0, -6);
      ctx.fill();
    } else if (enemy.aura === ELEMENTS.CRYO) {
      // Snowflake icon
      ctx.strokeStyle = c.light;
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(-Math.cos(a) * 5, -Math.sin(a) * 5);
        ctx.lineTo(Math.cos(a) * 5, Math.sin(a) * 5);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

function drawOrbs(ctx, orbs, time) {
  for (const o of orbs) {
    const pulse = 5.5 + Math.sin(time * 9 + o.x) * 1.4;
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.arc(o.x, o.y, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(o.x, o.y, pulse * 0.48, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawProjectiles(ctx, projectiles, time) {
  for (const p of projectiles) {
    if (p.kind === "fireball") {
      ctx.fillStyle = "#fb923c";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 0.65, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === "waterbolt") {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = "#38bdf8";
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(13, 0);
      ctx.lineTo(-9, -6);
      ctx.lineTo(-5, 0);
      ctx.lineTo(-9, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (p.kind === "tidalwave") {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = "rgba(14, 165, 233, 0.72)";
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, p.r, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.quadraticCurveTo(18, 0, Math.cos(-Math.PI * 0.45) * p.r, Math.sin(-Math.PI * 0.45) * p.r);
      ctx.fill();
      ctx.stroke();

      // Foam crest
      ctx.fillStyle = "#ffffff";
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.arc(p.r * 0.75, i * 20 + Math.sin(time * 15 + i) * 4, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

function drawMeteors(ctx, meteors) {
  for (const m of meteors) {
    if (m.elapsed < m.delay) continue;
    const prog = Math.min(1, (m.elapsed - m.delay) / m.fallTime);
    const skyY = m.y - (1 - prog) * 380;
    const skyX = m.x + (1 - prog) * 95;

    ctx.save();
    ctx.strokeStyle = "rgba(251, 146, 60, 0.6)";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(skyX, skyY);
    ctx.lineTo(skyX + 42, skyY - 140);
    ctx.stroke();

    ctx.fillStyle = "#ea580c";
    ctx.strokeStyle = "#fef08a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(skyX, skyY, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawSlashArcs(ctx, slashArcs) {
  for (const s of slashArcs) {
    const t = s.life / s.maxLife;
    ctx.save();
    ctx.globalAlpha = t;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 14 * t;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius, s.angle - s.arcHalf, s.angle + s.arcHalf);
    ctx.stroke();

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 5 * t;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius - 4, s.angle - s.arcHalf * 0.8, s.angle + s.arcHalf * 0.8);
    ctx.stroke();
    ctx.restore();
  }
}

function drawRings(ctx, rings) {
  for (const r of rings) {
    const p = 1 - r.life / r.maxLife;
    const curR = r.r + (r.maxR - r.r) * p;
    ctx.save();
    ctx.globalAlpha = r.life / r.maxLife;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = r.lineWidth * (1 - p * 0.5);
    ctx.beginPath();
    ctx.arc(r.x, r.y, curR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * (0.4 + 0.6 * a), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawMotes(ctx, motes, camera) {
  for (const m of motes) {
    if (
      m.x < camera.x - 20 ||
      m.x > camera.x + CANVAS_W + 20 ||
      m.y < camera.y - 20 ||
      m.y > camera.y + CANVAS_H + 20
    ) {
      continue;
    }
    ctx.save();
    ctx.globalAlpha = m.alpha;
    ctx.fillStyle = m.gold ? "#fef08a" : "#fbcfe8";
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawFloatingTexts(ctx, texts) {
  ctx.textAlign = "center";
  for (const t of texts) {
    const a = Math.min(1, (t.life / t.maxLife) * 1.4);
    ctx.save();
    ctx.globalAlpha = a;
    const size = Math.round(17 * t.scale);
    ctx.font = `${t.bold ? 900 : 800} ${size}px "Segoe UI", sans-serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(15, 23, 42, 0.92)";
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
    ctx.restore();
  }
}

function drawWaypointArrow(ctx, game, time) {
  let target = null;
  if (game.questStage === QUEST_STAGE.TALK_MIRA) {
    target = game.map.elderMira;
  } else if (game.questStage === QUEST_STAGE.DEFEAT_SLIMES) {
    target = game.slimes.find((s) => !s.dead) || null;
  } else if (game.questStage === QUEST_STAGE.OPEN_CHEST) {
    target = game.map.chest;
  } else if (game.questStage === QUEST_STAGE.DEFEAT_BOSS && game.boss && !game.boss.dead) {
    target = game.boss;
  }
  if (!target) return;

  const sx = target.x - game.camera.x;
  const sy = target.y - game.camera.y;
  if (sx >= 60 && sx <= CANVAS_W - 60 && sy >= 60 && sy <= CANVAS_H - 60) return;

  const angle = Math.atan2(sy - CANVAS_H / 2, sx - CANVAS_W / 2);
  const edgeX = Math.max(54, Math.min(CANVAS_W - 54, CANVAS_W / 2 + Math.cos(angle) * 560));
  const edgeY = Math.max(54, Math.min(CANVAS_H - 96, CANVAS_H / 2 + Math.sin(angle) * 295));
  const pulse = 1 + Math.sin(time * 5) * 0.1;

  ctx.save();
  ctx.translate(edgeX, edgeY);
  ctx.rotate(angle);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = "#fbbf24";
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-9, -9);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-9, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawCursorReticle(ctx, game) {
  const sx = game.mouseScreen.x;
  const sy = game.mouseScreen.y;
  const hero = game.party[game.player.activeIndex];
  const color = hero ? ELEMENT_COLORS[hero.element].light : "#ffffff";

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(sx, sy, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
