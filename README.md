# Sunlit Vale — Elemental Action RPG

A lightweight, instant-loading 2D top-down anime-style elemental Action RPG inspired by *Genshin Impact*, built with pure HTML5, CSS3, `<canvas>`, Web Audio API, and modular Vanilla JavaScript.

Zero external libraries, zero image/audio downloads — everything is rendered and synthesized procedurally at **60 FPS** inside a responsive 16:9 (`1280×720`) viewport.

---

## Features

- **3 Switchable Elemental Heroes (`1`, `2`, `3`):**
  - **Ignis (Pyro Mage):** Fireballs, Fiery Ring AoE (`E`), Meteor Shower (`Q`).
  - **Aqualin (Hydro Archer):** Water Bolts, Healing/Wet Rain Zone (`E`), Piercing Tidal Wave (`Q`).
  - **Glacia (Cryo Swordsman):** 3-hit Dash-Slash combo, Ice Nova (`E`), Off-field Spinning Ice Shards (`Q`).
- **Elemental Reaction System:**
  - `Pyro + Hydro` → **VAPORIZE** (`2.0×` burst damage + steam cloud)
  - `Pyro + Cryo` → **MELT** (`2.0×` critical damage + shockwave)
  - `Hydro + Cryo` → **FREEZE** (freezes enemy solid; hit with melee for **SHATTER** `1.75×` bonus!)
- **Open-Area Map & 3-Stage Story Quest:**
  - Explore **Sunlit Vale** — Village Shrine, Elder Mira NPC, Crystal River & Wooden Bridge, Sunlit Meadow (6 Elemental Slimes), Golden Treasure Chest, and Ancient Stone Ruins Boss Arena.
  - Battle the **Ancient Ruin Golem** with clear red telegraphed slam circles and a top Boss HP bar.
- **Portal-Ready Polish:**
  - Live animated Title Screen, Pause Menu (`Esc`/`P`), procedural Web Audio SFX with Mute toggle (`M`), hitstop, screen shake, floating elemental damage numbers, off-screen quest waypoint indicator, and `localStorage` best clear time tracking.

---

## How to Play

See [HOW_TO_PLAY.md](./HOW_TO_PLAY.md) for the full hero skill breakdown, elemental reaction tips, and quest walkthrough.

**Quick Controls:**
- **Move:** `W A S D` / Arrow Keys
- **Aim & Attack:** Mouse + `Left Click`
- **Dash (i-frames):** `Space` or `Shift`
- **Skill / Burst:** `E` / `Q`
- **Switch Hero:** `1` / `2` / `3`
- **Interact:** `F`
- **Pause / Mute:** `Esc` or `P` / `M`

---

## Running Locally

Because the project uses native ES modules (`<script type="module">`), serve the folder over HTTP:

```bash
python3 -m http.server 8000
```

Then open **http://localhost:8000** in your browser.

*(Alternatively, use VS Code Live Server or `npx serve .`.)*

---

## Pushing to GitHub & Deploying to GitHub Pages

1. Create a new empty repository on GitHub (e.g., `sunlit-vale`).
2. Add your remote and push:
   ```bash
   git remote add origin https://github.com/<your-username>/sunlit-vale.git
   git push -u origin main
   ```
3. *(Optional)* Enable **GitHub Pages** in your repository **Settings → Pages → Deploy from branch (`main` / `/ (root)`)** — `.nojekyll` is already included so the game loads immediately at `https://<your-username>.github.io/sunlit-vale/`.

---

## Project Structure

```text
sunlit-vale/
├── index.html          # Responsive 16:9 game shell & HUD markup
├── style.css           # Anime RPG HUD styling & overlays
├── README.md           # Project overview & setup
├── HOW_TO_PLAY.md      # Player guide, controls & reaction combos
├── .gitignore
├── .nojekyll           # Static hosting compatibility for GitHub Pages
└── src/
    ├── audio.js        # Procedural Web Audio API sound effects
    ├── combat.js       # Attacks, skills, bursts, AI & elemental reactions
    ├── constants.js    # Tuning values, hero defs, colors & dialogues
    ├── entities.js     # Hero party, slimes, boss, particles & orbs
    ├── main.js         # 60 FPS delta-time game loop, input & quest flow
    ├── map.js          # Sunlit Vale world layout & collision resolution
    ├── renderer.js     # Cel-shaded 2D canvas & portrait rendering
    └── ui.js           # HUD updates, dialogue, boss bar & localStorage
```
