import { ELEMENT_COLORS, QUEST_STAGE, STORAGE_BEST_TIME_KEY } from "./constants.js";
import { renderPortrait } from "./renderer.js";

export function formatTime(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export function getBestTimeMs() {
  try {
    const raw = localStorage.getItem(STORAGE_BEST_TIME_KEY);
    if (!raw) return null;
    const val = Number(raw);
    return Number.isFinite(val) && val > 0 ? val : null;
  } catch {
    return null;
  }
}

export function saveBestTimeMs(ms) {
  try {
    const prev = getBestTimeMs();
    if (prev === null || ms < prev) {
      localStorage.setItem(STORAGE_BEST_TIME_KEY, String(Math.round(ms)));
      return true;
    }
  } catch {
    // ignore storage errors
  }
  return false;
}

export function createUIController(callbacks) {
  const els = {
    questPanel: document.getElementById("quest-panel"),
    questTitle: document.getElementById("quest-title"),
    questDesc: document.getElementById("quest-desc"),
    questProgressWrap: document.getElementById("quest-progress-wrap"),
    questProgressBar: document.getElementById("quest-progress-bar"),
    questProgressText: document.getElementById("quest-progress-text"),

    bossHud: document.getElementById("boss-hud"),
    bossAuraBadge: document.getElementById("boss-aura-badge"),
    bossHpText: document.getElementById("boss-hp-text"),
    bossHpFill: document.getElementById("boss-hp-fill"),
    bossHpTrail: document.getElementById("boss-hp-trail"),

    statsChip: document.getElementById("stats-chip"),
    timerDisplay: document.getElementById("timer-display"),
    reactionsDisplay: document.getElementById("reactions-display"),
    comboBadge: document.getElementById("combo-badge"),
    comboCount: document.getElementById("combo-count"),

    btnMute: document.getElementById("btn-mute"),
    iconSoundOn: document.getElementById("icon-sound-on"),
    iconSoundOff: document.getElementById("icon-sound-off"),
    btnPause: document.getElementById("btn-pause"),

    bannerToast: document.getElementById("banner-toast"),
    interactPrompt: document.getElementById("interact-prompt"),
    interactText: document.getElementById("interact-text"),

    dialogueBox: document.getElementById("dialogue-box"),
    dialogueSpeaker: document.getElementById("dialogue-speaker"),
    dialogueText: document.getElementById("dialogue-text"),
    dialogueNextBtn: document.getElementById("dialogue-next-btn"),

    bottomHud: document.getElementById("bottom-hud"),
    activeHeroName: document.getElementById("active-hero-name"),
    activeHeroRole: document.getElementById("active-hero-role"),
    atkBuffBadge: document.getElementById("atk-buff-badge"),
    hpBarFill: document.getElementById("hp-bar-fill"),
    hpBarText: document.getElementById("hp-bar-text"),
    staminaBarFill: document.getElementById("stamina-bar-fill"),

    skillEBtn: document.getElementById("skill-e-btn"),
    skillESweep: document.getElementById("skill-e-sweep"),
    skillEIcon: document.getElementById("skill-e-icon"),
    skillECd: document.getElementById("skill-e-cd"),

    skillQBtn: document.getElementById("skill-q-btn"),
    skillQSweep: document.getElementById("skill-q-sweep"),
    skillQIcon: document.getElementById("skill-q-icon"),
    skillQCd: document.getElementById("skill-q-cd"),
    burstEnergyFill: document.getElementById("burst-energy-fill"),

    partyHud: document.getElementById("party-hud"),

    titleScreen: document.getElementById("title-screen"),
    bestTimeBadge: document.getElementById("best-time-badge"),
    bestTimeValue: document.getElementById("best-time-value"),
    btnPlay: document.getElementById("btn-play"),

    pauseScreen: document.getElementById("pause-screen"),
    btnResume: document.getElementById("btn-resume"),
    btnRestartPause: document.getElementById("btn-restart-pause"),

    defeatScreen: document.getElementById("defeat-screen"),
    btnRetry: document.getElementById("btn-retry"),

    victoryScreen: document.getElementById("victory-screen"),
    victoryTime: document.getElementById("victory-time"),
    victoryReactions: document.getElementById("victory-reactions"),
    victoryCombo: document.getElementById("victory-combo"),
    victoryRecord: document.getElementById("victory-record"),
    btnPlayAgain: document.getElementById("btn-play-again"),
  };

  let partyCards = [];
  let bannerTimer = null;

  els.btnPlay.addEventListener("click", callbacks.onPlay);
  els.btnMute.addEventListener("click", callbacks.onToggleMute);
  els.btnPause.addEventListener("click", callbacks.onTogglePause);
  els.btnResume.addEventListener("click", callbacks.onTogglePause);
  els.btnRestartPause.addEventListener("click", callbacks.onRestart);
  els.btnRetry.addEventListener("click", callbacks.onRestart);
  els.btnPlayAgain.addEventListener("click", callbacks.onRestart);
  els.dialogueNextBtn.addEventListener("click", callbacks.onAdvanceDialogue);
  els.skillEBtn.addEventListener("click", callbacks.onSkillE);
  els.skillQBtn.addEventListener("click", callbacks.onSkillQ);

  function buildPartyCards(party) {
    els.partyHud.innerHTML = "";
    partyCards = party.map((hero, idx) => {
      const card = document.createElement("div");
      card.className = "party-card";
      card.innerHTML = `
        <div class="portrait-wrap">
          <canvas class="portrait-canvas" width="80" height="80"></canvas>
          <svg class="portrait-sweep" viewBox="0 0 40 40">
            <circle cx="20" cy="20" r="18"></circle>
          </svg>
        </div>
        <div class="party-info">
          <div class="party-name-row">
            <span class="party-hero-name">${hero.name}</span>
            <span class="party-key">${idx + 1}</span>
          </div>
          <div class="party-hp-bg"><div class="party-hp-fill"></div></div>
          <div class="party-energy-bg"><div class="party-energy-fill"></div></div>
        </div>
      `;
      const portraitCanvas = card.querySelector(".portrait-canvas");
      renderPortrait(portraitCanvas, hero);
      card.addEventListener("click", () => callbacks.onSwitchHero(idx));
      els.partyHud.appendChild(card);

      return {
        card,
        sweepCircle: card.querySelector(".portrait-sweep circle"),
        hpFill: card.querySelector(".party-hp-fill"),
        energyFill: card.querySelector(".party-energy-fill"),
      };
    });
  }

  function setMuted(muted) {
    els.iconSoundOn.classList.toggle("hidden", muted);
    els.iconSoundOff.classList.toggle("hidden", !muted);
  }

  function showBanner(text, duration = 2600) {
    els.bannerToast.textContent = text;
    els.bannerToast.classList.remove("hidden");
    if (bannerTimer) clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => {
      els.bannerToast.classList.add("hidden");
    }, duration);
  }

  function updatePhase(phase) {
    const playing = phase === "playing";
    const inRun = phase === "playing" || phase === "paused";
    els.titleScreen.classList.toggle("hidden", phase !== "title");
    els.pauseScreen.classList.toggle("hidden", phase !== "paused");
    els.defeatScreen.classList.toggle("hidden", phase !== "defeat");
    els.victoryScreen.classList.toggle("hidden", phase !== "victory");

    els.questPanel.classList.toggle("hidden", !inRun);
    els.bottomHud.classList.toggle("hidden", !inRun);
    els.statsChip.classList.toggle("hidden", !inRun);
    els.btnPause.classList.toggle("hidden", !inRun);

    if (!playing) {
      els.interactPrompt.classList.add("hidden");
    }

    if (phase === "title") {
      const best = getBestTimeMs();
      if (best !== null) {
        els.bestTimeBadge.classList.remove("hidden");
        els.bestTimeValue.textContent = formatTime(best);
      } else {
        els.bestTimeBadge.classList.add("hidden");
      }
    }
  }

  function updateDialogue(dialogueState) {
    if (!dialogueState.active) {
      els.dialogueBox.classList.add("hidden");
      return;
    }
    els.dialogueBox.classList.remove("hidden");
    els.dialogueSpeaker.textContent = dialogueState.speaker;
    els.dialogueText.textContent = dialogueState.lines[dialogueState.index] || "";
    const isLast = dialogueState.index >= dialogueState.lines.length - 1;
    els.dialogueNextBtn.textContent = isLast ? "Accept / Close" : "Continue";
  }

  function showVictory(stats, isNewBest) {
    els.victoryTime.textContent = formatTime(stats.elapsedMs);
    els.victoryReactions.textContent = String(stats.reactionsTriggered);
    els.victoryCombo.textContent = String(stats.maxCombo);
    els.victoryRecord.classList.toggle("hidden", !isNewBest);
  }

  function syncHUD(game) {
    const { player, party, boss } = game;
    const active = party[player.activeIndex];

    // Timer & Reactions
    els.timerDisplay.textContent = formatTime(game.elapsedMs);
    els.reactionsDisplay.textContent = `${game.reactionsTriggered} Reaction${
      game.reactionsTriggered === 1 ? "" : "s"
    }`;

    if (game.combo >= 2 && game.comboTimer > 0) {
      els.comboBadge.classList.remove("hidden");
      els.comboCount.textContent = String(game.combo);
    } else {
      els.comboBadge.classList.add("hidden");
    }

    // Quest Tracker
    if (game.questStage === QUEST_STAGE.TALK_MIRA) {
      els.questTitle.textContent = "The Stolen Crystal";
      els.questDesc.textContent = "Speak with Elder Mira at the Shrine (press F).";
      els.questProgressWrap.classList.add("hidden");
    } else if (game.questStage === QUEST_STAGE.DEFEAT_SLIMES) {
      els.questTitle.textContent = "Clear the Sunlit Meadow";
      els.questDesc.textContent = "Cross the bridge & defeat 6 Elemental Slimes using reactions.";
      els.questProgressWrap.classList.remove("hidden");
      const pct = Math.min(100, (game.slimesDefeated / 6) * 100);
      els.questProgressBar.style.width = `${pct}%`;
      els.questProgressText.textContent = `${game.slimesDefeated} / 6 Slimes`;
    } else if (game.questStage === QUEST_STAGE.OPEN_CHEST) {
      els.questTitle.textContent = "Ruins Treasure";
      els.questDesc.textContent = "Open the Golden Treasure Chest at the ruins entrance (press F).";
      els.questProgressWrap.classList.add("hidden");
    } else if (game.questStage === QUEST_STAGE.DEFEAT_BOSS) {
      els.questTitle.textContent = "Ancient Ruin Golem";
      els.questDesc.textContent = "Defeat the Ruin Golem! Dodge red slam circles with Space.";
      els.questProgressWrap.classList.add("hidden");
    } else {
      els.questTitle.textContent = "Crystal Restored";
      els.questDesc.textContent = "Sunlit Vale is at peace.";
      els.questProgressWrap.classList.add("hidden");
    }

    // Boss Bar
    if (boss && !boss.dead && boss.awake) {
      els.bossHud.classList.remove("hidden");
      const pct = Math.max(0, (boss.hp / boss.maxHp) * 100);
      els.bossHpFill.style.width = `${pct}%`;
      els.bossHpTrail.style.width = `${pct}%`;
      els.bossHpText.textContent = `${Math.ceil(boss.hp)} / ${boss.maxHp}`;
      if (boss.aura) {
        els.bossAuraBadge.classList.remove("hidden");
        els.bossAuraBadge.textContent = boss.aura;
        els.bossAuraBadge.style.background = ELEMENT_COLORS[boss.aura].main;
      } else {
        els.bossAuraBadge.classList.add("hidden");
      }
    } else {
      els.bossHud.classList.add("hidden");
    }

    // Interaction prompt
    if (game.nearbyPrompt && !game.dialogue.active && game.phase === "playing") {
      els.interactPrompt.classList.remove("hidden");
      els.interactText.textContent = game.nearbyPrompt;
    } else {
      els.interactPrompt.classList.add("hidden");
    }

    // Active Hero Bars & Skills
    if (active) {
      const elCol = ELEMENT_COLORS[active.element];
      els.activeHeroName.textContent = active.name;
      els.activeHeroRole.textContent = active.element;
      els.activeHeroRole.style.background = elCol.main;
      els.atkBuffBadge.classList.toggle("hidden", player.atkBuffMult <= 1.01);

      els.hpBarFill.style.width = `${(active.hp / active.maxHp) * 100}%`;
      els.hpBarText.textContent = `${Math.ceil(active.hp)} / ${active.maxHp}`;
      els.staminaBarFill.style.width = `${(player.stamina / player.maxStamina) * 100}%`;

      // Skill E
      els.skillEIcon.textContent = active.skillGlyph;
      const eRatio = active.skillCd > 0 ? active.skillCd / active.skillCooldown : 0;
      els.skillESweep.style.strokeDashoffset = String(119.38 * eRatio);
      els.skillEBtn.classList.toggle("ready", active.skillCd <= 0);
      if (active.skillCd > 0) {
        els.skillECd.classList.remove("hidden");
        els.skillECd.textContent = active.skillCd.toFixed(1);
      } else {
        els.skillECd.classList.add("hidden");
      }

      // Burst Q
      els.skillQIcon.textContent = active.burstGlyph;
      const energyPct = Math.min(100, (active.energy / active.burstCost) * 100);
      els.burstEnergyFill.style.height = `${energyPct}%`;
      const qRatio = active.burstCd > 0 ? active.burstCd / active.burstCooldown : 0;
      els.skillQSweep.style.strokeDashoffset = String(119.38 * qRatio);
      const qReady = active.burstCd <= 0 && active.energy >= active.burstCost;
      els.skillQBtn.classList.toggle("ready", qReady);
      if (active.burstCd > 0) {
        els.skillQCd.classList.remove("hidden");
        els.skillQCd.textContent = active.burstCd.toFixed(1);
      } else {
        els.skillQCd.classList.add("hidden");
      }
    }

    // Party cards
    const switchRatio = player.switchCd > 0 ? player.switchCd / 0.6 : 0;
    partyCards.forEach((pc, idx) => {
      const h = party[idx];
      if (!h) return;
      pc.card.classList.toggle("active", idx === player.activeIndex);
      pc.card.classList.toggle("ko", h.hp <= 0);
      pc.hpFill.style.width = `${(h.hp / h.maxHp) * 100}%`;
      pc.energyFill.style.width = `${Math.min(100, (h.energy / h.burstCost) * 100)}%`;
      pc.sweepCircle.style.strokeDashoffset = String(113.1 * (1 - switchRatio));
    });
  }

  return {
    buildPartyCards,
    setMuted,
    showBanner,
    updatePhase,
    updateDialogue,
    showVictory,
    syncHUD,
  };
}
