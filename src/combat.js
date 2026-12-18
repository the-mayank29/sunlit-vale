import { ELEMENTS, ELEMENT_COLORS, QUEST_STAGE } from "./constants.js";
import {
  spawnElementalOrb,
  spawnFloatingText,
  spawnParticles,
} from "./entities.js";
import { pointHitsObstacle, resolveEntityCollision } from "./map.js";
import { sound } from "./audio.js";

function clampAimPos(player, mouseWorld, maxDist) {
  const dx = mouseWorld.x - player.x;
  const dy = mouseWorld.y - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= maxDist || dist === 0) {
    return { x: mouseWorld.x, y: mouseWorld.y };
  }
  return {
    x: player.x + (dx / dist) * maxDist,
    y: player.y + (dy / dist) * maxDist,
  };
}

export function triggerBasicAttack(game, hero) {
  const { player, mouseWorld, projectiles, slashArcs } = game;
  const angle = player.aimAngle;
  const buff = player.atkBuffMult;

  if (hero.id === "ignis") {
    sound.playFireball();
    const speed = 600;
    projectiles.push({
      x: player.x + Math.cos(angle) * 22,
      y: player.y + Math.sin(angle) * 22,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: 9,
      element: ELEMENTS.PYRO,
      damage: Math.round(23 * buff),
      life: 1.05,
      kind: "fireball",
      pierce: false,
      hitIds: new Set(),
      isMelee: false,
    });
    spawnParticles(
      game.particles,
      player.x + Math.cos(angle) * 22,
      player.y + Math.sin(angle) * 22,
      ELEMENT_COLORS.PYRO.glow,
      4,
      { speedMin: 30, speedMax: 90, sizeMin: 2, sizeMax: 4, lifeMin: 0.15, lifeMax: 0.3 }
    );
  } else if (hero.id === "aqualin") {
    sound.playWaterBolt();
    const speed = 710;
    projectiles.push({
      x: player.x + Math.cos(angle) * 22,
      y: player.y + Math.sin(angle) * 22,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: 7,
      element: ELEMENTS.HYDRO,
      damage: Math.round(20 * buff),
      life: 1.0,
      kind: "waterbolt",
      angle,
      pierce: false,
      hitIds: new Set(),
      isMelee: false,
    });
  } else if (hero.id === "glacia") {
    const step = hero.comboStep;
    hero.comboStep = (hero.comboStep + 1) % 3;
    sound.playSwordSlash(step);
    player.slashAnim = 0.2;

    // Snappy dash-strike nudge forward
    player.x += Math.cos(angle) * (step === 2 ? 18 : 11);
    player.y += Math.sin(angle) * (step === 2 ? 18 : 11);
    resolveEntityCollision(player, game.map);

    const range = step === 2 ? 98 : 84;
    const arcHalf = step === 2 ? Math.PI * 0.92 : Math.PI * 0.44;
    const dmg = Math.round((step === 2 ? 36 : 24 + step * 3) * buff);

    slashArcs.push({
      x: player.x,
      y: player.y,
      angle,
      radius: range,
      arcHalf,
      color: ELEMENT_COLORS.CRYO.main,
      life: 0.18,
      maxLife: 0.18,
      dir: step % 2 === 0 ? 1 : -1,
      spin: step === 2,
    });

    // Hit enemies in melee arc
    const targets = getActiveEnemies(game);
    for (const enemy of targets) {
      const dx = enemy.x - player.x;
      const dy = enemy.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > range + enemy.r) continue;
      if (step !== 2) {
        let diff = Math.atan2(dy, dx) - angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) > arcHalf + 0.22) continue;
      }
      applyDamage(game, enemy, dmg, ELEMENTS.CRYO, {
        isMelee: true,
        knockback: step === 2 ? 150 : 85,
        kx: Math.cos(angle),
        ky: Math.sin(angle),
        orbChance: 0.45,
      });
    }
  }
}

export function triggerElementalSkill(game, hero) {
  if (hero.skillCd > 0) return false;
  const { player, mouseWorld } = game;
  const buff = player.atkBuffMult;
  hero.skillCd = hero.skillCooldown;

  if (hero.id === "ignis") {
    sound.playFireRing();
    game.rings.push({
      x: player.x,
      y: player.y,
      r: 20,
      maxR: 155,
      color: ELEMENT_COLORS.PYRO.main,
      life: 0.34,
      maxLife: 0.34,
      lineWidth: 10,
    });
    spawnParticles(game.particles, player.x, player.y, ELEMENT_COLORS.PYRO.glow, 22, {
      speedMin: 120,
      speedMax: 280,
      sizeMin: 4,
      sizeMax: 8,
      glow: true,
    });
    addScreenShake(game, 5);

    for (const enemy of getActiveEnemies(game)) {
      const dx = enemy.x - player.x;
      const dy = enemy.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 155 + enemy.r) {
        const nx = dist > 1 ? dx / dist : 1;
        const ny = dist > 1 ? dy / dist : 0;
        applyDamage(game, enemy, Math.round(52 * buff), ELEMENTS.PYRO, {
          knockback: 190,
          kx: nx,
          ky: ny,
          orbChance: 0.85,
        });
      }
    }
    return true;
  }

  if (hero.id === "aqualin") {
    sound.playRainZone();
    const pos = clampAimPos(player, mouseWorld, 180);
    game.zones.push({
      kind: "rain",
      x: pos.x,
      y: pos.y,
      r: 135,
      life: 5.0,
      maxLife: 5.0,
      tickTimer: 0.05,
      healAmount: 14,
      damage: Math.round(14 * buff),
    });
    return true;
  }

  if (hero.id === "glacia") {
    sound.playIceNova();
    game.rings.push({
      x: player.x,
      y: player.y,
      r: 18,
      maxR: 150,
      color: ELEMENT_COLORS.CRYO.main,
      life: 0.3,
      maxLife: 0.3,
      lineWidth: 9,
    });
    spawnParticles(game.particles, player.x, player.y, ELEMENT_COLORS.CRYO.light, 24, {
      speedMin: 110,
      speedMax: 290,
      sizeMin: 4,
      sizeMax: 8,
      glow: true,
    });
    addScreenShake(game, 5);

    for (const enemy of getActiveEnemies(game)) {
      const dx = enemy.x - player.x;
      const dy = enemy.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 150 + enemy.r) {
        const nx = dist > 1 ? dx / dist : 1;
        const ny = dist > 1 ? dy / dist : 0;
        applyDamage(game, enemy, Math.round(50 * buff), ELEMENTS.CRYO, {
          isMelee: true,
          knockback: 165,
          kx: nx,
          ky: ny,
          orbChance: 0.85,
        });
      }
    }
    return true;
  }

  return false;
}

export function triggerElementalBurst(game, hero) {
  if (hero.burstCd > 0 || hero.energy < hero.burstCost) return false;
  const { player, mouseWorld } = game;
  const buff = player.atkBuffMult;

  hero.energy = 0;
  hero.burstCd = hero.burstCooldown;

  if (hero.id === "ignis") {
    // 5 Meteors around aimed target
    const center = clampAimPos(player, mouseWorld, 340);
    spawnFloatingText(game.texts, player.x, player.y - 36, "METEOR SHOWER!", ELEMENT_COLORS.PYRO.light, {
      scale: 1.15,
      bold: true,
    });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + Math.random() * 0.5;
      const dist = i === 0 ? 0 : 45 + Math.random() * 80;
      game.meteors.push({
        x: center.x + Math.cos(a) * dist,
        y: center.y + Math.sin(a) * dist,
        r: 96,
        delay: i * 0.13,
        fallTime: 0.36,
        elapsed: 0,
        damage: Math.round(58 * buff),
        impacted: false,
      });
    }
    return true;
  }

  if (hero.id === "aqualin") {
    sound.playTidalWave();
    addScreenShake(game, 8);
    spawnFloatingText(game.texts, player.x, player.y - 36, "TIDAL SURGE!", ELEMENT_COLORS.HYDRO.light, {
      scale: 1.15,
      bold: true,
    });
    const angle = player.aimAngle;
    const speed = 500;
    game.projectiles.push({
      x: player.x + Math.cos(angle) * 28,
      y: player.y + Math.sin(angle) * 28,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: 68,
      element: ELEMENTS.HYDRO,
      damage: Math.round(92 * buff),
      life: 1.35,
      kind: "tidalwave",
      angle,
      pierce: true,
      hitIds: new Set(),
      isMelee: false,
    });
    return true;
  }

  if (hero.id === "glacia") {
    sound.playIceOrbit();
    spawnFloatingText(game.texts, player.x, player.y - 36, "FROST VORTEX!", ELEMENT_COLORS.CRYO.light, {
      scale: 1.15,
      bold: true,
    });
    player.iceOrbitTimer = 7.5;
    player.iceOrbitHitCd.clear();
    return true;
  }

  return false;
}

export function getActiveEnemies(game) {
  const list = [];
  for (const s of game.slimes) {
    if (!s.dead) list.push(s);
  }
  if (game.boss && !game.boss.dead && game.boss.awake) {
    list.push(game.boss);
  }
  return list;
}

export function addScreenShake(game, amount) {
  game.shake = Math.min(18, Math.max(game.shake, amount));
}

export function applyDamage(game, enemy, baseDamage, element, opts = {}) {
  if (enemy.dead) return;
  const {
    isMelee = false,
    knockback = 0,
    kx = 0,
    ky = 0,
    orbChance = 0.25,
    skipReaction = false,
  } = opts;

  let finalDmg = baseDamage;
  let reaction = null;

  // Check SHATTER first if enemy is frozen and hit by melee
  if (enemy.frozenTimer > 0 && isMelee) {
    reaction = "SHATTER";
    finalDmg = Math.round(baseDamage * 1.75);
    enemy.frozenTimer = 0;
  } else if (!skipReaction && enemy.aura && enemy.aura !== element && element !== ELEMENTS.PHYSICAL) {
    const pair = [enemy.aura, element].sort().join("+");
    if (pair === `${ELEMENTS.HYDRO}+${ELEMENTS.PYRO}`) {
      reaction = "VAPORIZE";
      finalDmg = Math.round(baseDamage * 2.0);
      enemy.aura = null;
      enemy.auraTimer = 0;
    } else if (pair === `${ELEMENTS.CRYO}+${ELEMENTS.PYRO}`) {
      reaction = "MELT";
      finalDmg = Math.round(baseDamage * 2.0);
      enemy.aura = null;
      enemy.auraTimer = 0;
    } else if (pair === `${ELEMENTS.CRYO}+${ELEMENTS.HYDRO}`) {
      reaction = "FREEZE";
      finalDmg = Math.round(baseDamage * 1.25);
      enemy.frozenTimer = enemy.kind === "boss" ? 1.8 : 2.5;
      enemy.aura = ELEMENTS.CRYO;
      enemy.auraTimer = 2.6;
    }
  } else if (element !== ELEMENTS.PHYSICAL && enemy.frozenTimer <= 0) {
    enemy.aura = element;
    enemy.auraTimer = 6.0;
  }

  enemy.hp = Math.max(0, enemy.hp - finalDmg);
  enemy.hitFlash = 0.14;

  // Knockback (Boss has high poise)
  if (knockback > 0 && enemy.frozenTimer <= 0) {
    const poise = enemy.kind === "boss" ? 0.16 : 1.0;
    enemy.vx += kx * knockback * poise;
    enemy.vy += ky * knockback * poise;
  }

  // Combo counter
  game.combo += 1;
  game.comboTimer = 3.2;
  if (game.combo > game.maxCombo) {
    game.maxCombo = game.combo;
  }

  // Reaction FX or standard hit FX
  if (reaction) {
    game.reactionsTriggered += 1;
    sound.playReaction(reaction);
    game.hitstop = 0.045;
    addScreenShake(game, reaction === "FREEZE" ? 6 : 10);

    const labelPosY = enemy.y - enemy.r - 28;
    if (reaction === "VAPORIZE") {
      spawnFloatingText(game.texts, enemy.x, labelPosY, "VAPORIZE!", "#fbbf24", {
        scale: 1.35,
        bold: true,
        life: 1.05,
      });
      spawnParticles(game.particles, enemy.x, enemy.y, "#f8fafc", 18, {
        speedMin: 40,
        speedMax: 160,
        sizeMin: 7,
        sizeMax: 15,
        lifeMin: 0.35,
        lifeMax: 0.7,
      });
      spawnParticles(game.particles, enemy.x, enemy.y, "#fb923c", 10, {
        speedMin: 90,
        speedMax: 220,
        sizeMin: 3,
        sizeMax: 6,
        glow: true,
      });
    } else if (reaction === "MELT") {
      spawnFloatingText(game.texts, enemy.x, labelPosY, "MELT!", "#fde047", {
        scale: 1.35,
        bold: true,
        life: 1.05,
      });
      game.rings.push({
        x: enemy.x,
        y: enemy.y,
        r: 12,
        maxR: 92,
        color: "#fbbf24",
        life: 0.28,
        maxLife: 0.28,
        lineWidth: 7,
      });
      spawnParticles(game.particles, enemy.x, enemy.y, "#fb923c", 14, {
        speedMin: 80,
        speedMax: 240,
        glow: true,
      });
      spawnParticles(game.particles, enemy.x, enemy.y, "#67e8f9", 10, {
        speedMin: 60,
        speedMax: 190,
        glow: true,
      });
    } else if (reaction === "FREEZE") {
      spawnFloatingText(game.texts, enemy.x, labelPosY, "FREEZE!", "#67e8f9", {
        scale: 1.25,
        bold: true,
        life: 1.0,
      });
      spawnParticles(game.particles, enemy.x, enemy.y, "#cffafe", 16, {
        speedMin: 50,
        speedMax: 160,
        sizeMin: 3,
        sizeMax: 7,
        glow: true,
      });
    } else if (reaction === "SHATTER") {
      spawnFloatingText(game.texts, enemy.x, labelPosY, "SHATTER!", "#e0f2fe", {
        scale: 1.3,
        bold: true,
        life: 1.0,
      });
      spawnParticles(game.particles, enemy.x, enemy.y, "#a5f3fc", 20, {
        speedMin: 110,
        speedMax: 260,
        sizeMin: 4,
        sizeMax: 8,
        glow: true,
      });
    }

    spawnFloatingText(game.texts, enemy.x, enemy.y - enemy.r - 6, `${finalDmg}`, "#fbbf24", {
      scale: 1.3,
      bold: true,
      life: 0.9,
    });
  } else {
    sound.playHit(false);
    const dmgColor = ELEMENT_COLORS[element]?.main || "#ffffff";
    spawnFloatingText(game.texts, enemy.x, enemy.y - enemy.r - 8, `${finalDmg}`, dmgColor, {
      scale: 1.0,
      bold: false,
    });
    spawnParticles(game.particles, enemy.x, enemy.y, dmgColor, 6, {
      speedMin: 50,
      speedMax: 150,
      sizeMin: 2,
      sizeMax: 5,
    });
  }

  // Spawn elemental energy orbs
  if (Math.random() < orbChance) {
    const orbEl = element !== ELEMENTS.PHYSICAL ? element : ELEMENTS.PYRO;
    spawnElementalOrb(game.orbs, enemy.x, enemy.y, orbEl, reaction ? 12 : 8);
  }

  // Death handling
  if (enemy.hp <= 0) {
    enemy.dead = true;
    const burstColor = ELEMENT_COLORS[enemy.innateElement || element]?.glow || "#fbbf24";
    spawnParticles(game.particles, enemy.x, enemy.y, burstColor, enemy.kind === "boss" ? 55 : 20, {
      speedMin: 70,
      speedMax: enemy.kind === "boss" ? 320 : 210,
      sizeMin: 4,
      sizeMax: 9,
      lifeMin: 0.35,
      lifeMax: 0.8,
      glow: true,
    });

    for (let i = 0; i < (enemy.kind === "boss" ? 8 : 2); i++) {
      spawnElementalOrb(
        game.orbs,
        enemy.x,
        enemy.y,
        enemy.innateElement || element || ELEMENTS.PYRO,
        10
      );
    }

    if (enemy.kind === "slime") {
      game.slimesDefeated += 1;
      game.onSlimeDefeated();
    } else if (enemy.kind === "boss") {
      game.onBossDefeated();
    }
  }
}

export function damagePlayer(game, amount, knockX = 0, knockY = 0) {
  const { player, party } = game;
  if (player.iFrames > 0 || game.phase !== "playing") return;

  const active = party[player.activeIndex];
  if (!active || active.hp <= 0) return;

  active.hp = Math.max(0, active.hp - amount);
  player.iFrames = 0.65;
  player.hurtFlash = 0.28;
  player.vx += knockX;
  player.vy += knockY;
  addScreenShake(game, 8);
  sound.playHit(true);

  spawnFloatingText(game.texts, player.x, player.y - 26, `-${amount}`, "#f87171", {
    scale: 1.05,
    bold: true,
  });

  if (active.hp <= 0) {
    // Auto-switch to next alive hero or trigger defeat
    const nextIdx = party.findIndex((h) => h.hp > 0);
    if (nextIdx >= 0) {
      player.activeIndex = nextIdx;
      player.switchFlash = 0.4;
      player.iFrames = 0.9;
      game.showBanner(`${party[nextIdx].name.toUpperCase()} TAKES THE FIELD!`);
    } else {
      game.onPartyDefeated();
    }
  }
}

export function updateCombat(game, dt) {
  const { player, party, map } = game;

  // Update projectiles
  for (let i = game.projectiles.length - 1; i >= 0; i--) {
    const p = game.projectiles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Trail particles
    if (Math.random() < 0.55) {
      spawnParticles(
        game.particles,
        p.x,
        p.y,
        ELEMENT_COLORS[p.element].glow,
        p.kind === "tidalwave" ? 3 : 1,
        { speedMin: 15, speedMax: 60, sizeMin: 2, sizeMax: 5, lifeMin: 0.12, lifeMax: 0.25 }
      );
    }

    if (!p.pierce && pointHitsObstacle(p.x, p.y, p.r, map)) {
      spawnParticles(game.particles, p.x, p.y, ELEMENT_COLORS[p.element].main, 6, {
        speedMin: 40,
        speedMax: 120,
      });
      game.projectiles.splice(i, 1);
      continue;
    }

    let hitNonPierce = false;
    for (const enemy of getActiveEnemies(game)) {
      if (p.hitIds.has(enemy.id)) continue;
      const dx = enemy.x - p.x;
      const dy = enemy.y - p.y;
      const rad = enemy.r + p.r;
      if (dx * dx + dy * dy <= rad * rad) {
        p.hitIds.add(enemy.id);
        const speed = Math.hypot(p.vx, p.vy) || 1;
        applyDamage(game, enemy, p.damage, p.element, {
          knockback: p.kind === "tidalwave" ? 240 : 65,
          kx: p.vx / speed,
          ky: p.vy / speed,
          orbChance: p.kind === "tidalwave" ? 0.55 : 0.28,
        });
        if (!p.pierce) {
          hitNonPierce = true;
          break;
        }
      }
    }

    if (hitNonPierce || p.life <= 0) {
      game.projectiles.splice(i, 1);
    }
  }

  // Update meteors (Ignis Q)
  for (let i = game.meteors.length - 1; i >= 0; i--) {
    const m = game.meteors[i];
    m.elapsed += dt;
    const activeTime = m.elapsed - m.delay;
    if (activeTime >= m.fallTime && !m.impacted) {
      m.impacted = true;
      sound.playMeteor();
      addScreenShake(game, 9);
      game.rings.push({
        x: m.x,
        y: m.y,
        r: 14,
        maxR: m.r,
        color: ELEMENT_COLORS.PYRO.main,
        life: 0.34,
        maxLife: 0.34,
        lineWidth: 8,
      });
      spawnParticles(game.particles, m.x, m.y, ELEMENT_COLORS.PYRO.glow, 22, {
        speedMin: 80,
        speedMax: 260,
        sizeMin: 4,
        sizeMax: 9,
        glow: true,
      });
      for (const enemy of getActiveEnemies(game)) {
        const dx = enemy.x - m.x;
        const dy = enemy.y - m.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= m.r + enemy.r) {
          const nx = dist > 1 ? dx / dist : 0;
          const ny = dist > 1 ? dy / dist : 1;
          applyDamage(game, enemy, m.damage, ELEMENTS.PYRO, {
            knockback: 130,
            kx: nx,
            ky: ny,
            orbChance: 0.35,
          });
        }
      }
      game.meteors.splice(i, 1);
    }
  }

  // Update Healing / Wet Rain Zones (Aqualin E)
  for (let i = game.zones.length - 1; i >= 0; i--) {
    const z = game.zones[i];
    z.life -= dt;
    z.tickTimer -= dt;

    if (z.tickTimer <= 0) {
      z.tickTimer = 0.85;
      // Heal active hero + gentle heal to reserve party
      const distPlayer = Math.hypot(player.x - z.x, player.y - z.y);
      if (distPlayer <= z.r + player.r) {
        const active = party[player.activeIndex];
        if (active && active.hp > 0 && active.hp < active.maxHp) {
          const healed = Math.min(z.healAmount, active.maxHp - active.hp);
          active.hp += healed;
          spawnFloatingText(game.texts, player.x, player.y - 28, `+${healed}`, "#4ade80", {
            scale: 0.95,
            bold: true,
          });
        }
        for (let k = 0; k < party.length; k++) {
          if (k !== player.activeIndex && party[k].hp > 0 && party[k].hp < party[k].maxHp) {
            party[k].hp = Math.min(party[k].maxHp, party[k].hp + 6);
          }
        }
      }

      // Apply HYDRO to enemies inside rain zone
      for (const enemy of getActiveEnemies(game)) {
        const d = Math.hypot(enemy.x - z.x, enemy.y - z.y);
        if (d <= z.r + enemy.r) {
          applyDamage(game, enemy, z.damage, ELEMENTS.HYDRO, {
            orbChance: 0.35,
          });
        }
      }
    }

    if (z.life <= 0) {
      game.zones.splice(i, 1);
    }
  }

  // Update Glacia Q Orbiting Ice Shards (persists across hero switches!)
  if (player.iceOrbitTimer > 0) {
    player.iceOrbitTimer = Math.max(0, player.iceOrbitTimer - dt);
    player.iceOrbitAngle += dt * 4.4;
    const orbitR = 86;

    for (const [eid, cd] of player.iceOrbitHitCd.entries()) {
      if (cd - dt <= 0) player.iceOrbitHitCd.delete(eid);
      else player.iceOrbitHitCd.set(eid, cd - dt);
    }

    for (let s = 0; s < 4; s++) {
      const a = player.iceOrbitAngle + (s * Math.PI) / 2;
      const sx = player.x + Math.cos(a) * orbitR;
      const sy = player.y + Math.sin(a) * orbitR;
      for (const enemy of getActiveEnemies(game)) {
        if (player.iceOrbitHitCd.has(enemy.id)) continue;
        const d = Math.hypot(enemy.x - sx, enemy.y - sy);
        if (d <= enemy.r + 18) {
          player.iceOrbitHitCd.set(enemy.id, 0.48);
          applyDamage(game, enemy, Math.round(25 * player.atkBuffMult), ELEMENTS.CRYO, {
            isMelee: true,
            knockback: 50,
            kx: Math.cos(a + Math.PI / 2),
            ky: Math.sin(a + Math.PI / 2),
            orbChance: 0.25,
          });
        }
      }
    }
  }

  // Update Elemental Orbs (magnetize toward player)
  for (let i = game.orbs.length - 1; i >= 0; i--) {
    const orb = game.orbs[i];
    orb.age += dt;
    orb.life -= dt;
    orb.vx *= Math.pow(0.08, dt);
    orb.vy *= Math.pow(0.08, dt);

    const dx = player.x - orb.x;
    const dy = player.y - orb.y;
    const dist = Math.hypot(dx, dy);

    if (orb.age > 0.22 && dist < 270 && dist > 1) {
      const pull = 520;
      orb.x += (dx / dist) * pull * dt;
      orb.y += (dy / dist) * pull * dt;
    } else {
      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;
    }

    if (dist <= player.r + 14) {
      sound.playOrb();
      for (let k = 0; k < party.length; k++) {
        const h = party[k];
        if (h.hp <= 0) continue;
        const mult = k === player.activeIndex ? 1.0 : 0.65;
        h.energy = Math.min(h.burstCost, h.energy + orb.amount * mult);
      }
      game.orbs.splice(i, 1);
    } else if (orb.life <= 0) {
      game.orbs.splice(i, 1);
    }
  }

  // Update Slimes
  for (const s of game.slimes) {
    if (s.dead) continue;
    updateSlime(game, s, dt);
  }

  // Update Boss
  if (game.boss && !game.boss.dead) {
    updateBoss(game, game.boss, dt);
  }
}

function updateSlime(game, s, dt) {
  const { player, map } = game;

  s.hitFlash = Math.max(0, s.hitFlash - dt);
  s.vx *= Math.pow(0.015, dt);
  s.vy *= Math.pow(0.015, dt);

  if (s.frozenTimer > 0) {
    s.frozenTimer = Math.max(0, s.frozenTimer - dt);
    s.telegraphTimer = 0;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    resolveEntityCollision(s, map);
    return;
  }

  // Re-ignite innate aura after reaction cooldown
  if (!s.aura) {
    s.auraTimer -= dt;
    if (s.auraTimer <= -1.4) {
      s.aura = s.innateElement;
      s.auraTimer = 999;
    }
  } else if (s.aura !== s.innateElement) {
    s.auraTimer -= dt;
    if (s.auraTimer <= 0) {
      s.aura = s.innateElement;
      s.auraTimer = 999;
    }
  }

  const dx = player.x - s.x;
  const dy = player.y - s.y;
  const dist = Math.hypot(dx, dy);

  if (s.telegraphTimer > 0) {
    s.telegraphTimer -= dt;
    if (s.telegraphTimer <= 0 && s.telegraphTarget) {
      const tx = s.telegraphTarget.x - s.x;
      const ty = s.telegraphTarget.y - s.y;
      const td = Math.hypot(tx, ty) || 1;
      s.vx = (tx / td) * 410;
      s.vy = (ty / td) * 410;
      s.telegraphTarget = null;
      s.atkCooldown = 1.8;
    }
  } else if (dist < 430 && game.questStage >= QUEST_STAGE.DEFEAT_SLIMES) {
    s.hopPhase += dt * 5.2;
    s.atkCooldown -= dt;
    if (dist < 145 && s.atkCooldown <= 0) {
      s.telegraphTimer = 0.48;
      s.telegraphTarget = { x: player.x, y: player.y };
    } else if (dist > 36) {
      const moveSp = 105;
      s.x += (dx / dist) * moveSp * dt;
      s.y += (dy / dist) * moveSp * dt;
    }
  } else {
    s.hopPhase += dt * 2.5;
  }

  s.x += s.vx * dt;
  s.y += s.vy * dt;
  resolveEntityCollision(s, map);

  // Contact damage
  const postDist = Math.hypot(player.x - s.x, player.y - s.y);
  if (postDist <= player.r + s.r - 2) {
    const nx = postDist > 1 ? (player.x - s.x) / postDist : 1;
    const ny = postDist > 1 ? (player.y - s.y) / postDist : 0;
    damagePlayer(game, 11, nx * 240, ny * 240);
  }
}

function updateBoss(game, boss, dt) {
  const { player, map } = game;

  boss.hitFlash = Math.max(0, boss.hitFlash - dt);
  boss.vx *= Math.pow(0.01, dt);
  boss.vy *= Math.pow(0.01, dt);

  if (!boss.awake) return;

  if (boss.awakenAnim > 0) {
    boss.awakenAnim = Math.max(0, boss.awakenAnim - dt);
    return;
  }

  if (boss.frozenTimer > 0) {
    boss.frozenTimer = Math.max(0, boss.frozenTimer - dt);
    boss.x += boss.vx * dt;
    boss.y += boss.vy * dt;
    resolveEntityCollision(boss, map);
    return;
  }

  if (boss.aura) {
    boss.auraTimer -= dt;
    if (boss.auraTimer <= 0) boss.aura = null;
  }

  const dx = player.x - boss.x;
  const dy = player.y - boss.y;
  const dist = Math.hypot(dx, dy) || 1;
  boss.facingAngle = Math.atan2(dy, dx);

  const enraged = boss.hp < boss.maxHp * 0.5;

  if (boss.aiState === "idle" || boss.aiState === "recover") {
    boss.aiTimer -= dt;
    if (boss.aiTimer <= 0) {
      boss.aiState = "chase";
      boss.aiTimer = 1.6;
    }
  } else if (boss.aiState === "chase") {
    boss.walkPhase += dt * (enraged ? 5.6 : 4.2);
    const speed = enraged ? 148 : 118;
    boss.x += (dx / dist) * speed * dt;
    boss.y += (dy / dist) * speed * dt;
    boss.aiTimer -= dt;

    if (dist < 175 || boss.aiTimer <= 0) {
      // Begin clear red telegraphed slam attack!
      boss.aiState = "telegraph_slam";
      boss.slamTotalTime = enraged ? 0.85 : 1.05;
      boss.aiTimer = boss.slamTotalTime;
      const aimDist = Math.min(dist, 165);
      boss.slamTarget = {
        x: boss.x + (dx / dist) * aimDist,
        y: boss.y + (dy / dist) * aimDist,
      };
      boss.slamRadius = enraged ? 140 : 122;
    }
  } else if (boss.aiState === "telegraph_slam") {
    boss.aiTimer -= dt;
    if (boss.aiTimer <= 0) {
      // Lunge slightly toward slam center & execute slam!
      boss.x = boss.x * 0.65 + boss.slamTarget.x * 0.35;
      boss.y = boss.y * 0.65 + boss.slamTarget.y * 0.35;
      sound.playBossSlam();
      addScreenShake(game, 14);

      game.rings.push({
        x: boss.slamTarget.x,
        y: boss.slamTarget.y,
        r: 18,
        maxR: boss.slamRadius,
        color: "#ef4444",
        life: 0.34,
        maxLife: 0.34,
        lineWidth: 10,
      });
      spawnParticles(game.particles, boss.slamTarget.x, boss.slamTarget.y, "#f87171", 24, {
        speedMin: 80,
        speedMax: 270,
        sizeMin: 4,
        sizeMax: 9,
        glow: true,
      });

      const pd = Math.hypot(player.x - boss.slamTarget.x, player.y - boss.slamTarget.y);
      if (pd <= boss.slamRadius + player.r * 0.5) {
        const kx = pd > 1 ? (player.x - boss.slamTarget.x) / pd : 0;
        const ky = pd > 1 ? (player.y - boss.slamTarget.y) / pd : 1;
        damagePlayer(game, enraged ? 28 : 22, kx * 340, ky * 340);
      }

      boss.aiState = "recover";
      boss.aiTimer = enraged ? 0.8 : 1.15;
    }
  }

  boss.x += boss.vx * dt;
  boss.y += boss.vy * dt;
  resolveEntityCollision(boss, map);

  // Body bump damage
  const bodyDist = Math.hypot(player.x - boss.x, player.y - boss.y);
  if (bodyDist <= player.r + boss.r - 4) {
    const nx = bodyDist > 1 ? (player.x - boss.x) / bodyDist : 1;
    const ny = bodyDist > 1 ? (player.y - boss.y) / bodyDist : 0;
    damagePlayer(game, 14, nx * 260, ny * 260);
  }
}
