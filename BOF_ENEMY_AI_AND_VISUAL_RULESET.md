# Bullets of Fury — Master Enemy AI, Fodder, Elite & Living Pixel-Glow Ruleset

Official game-wide director specification governing **all Stages 1–9** (Elites, Fodder Tanks, Fodder Cannons/Turrets, Fodder Jets, Elemental Orbs, and Zero-Generation Living Sprite Enhancements).

---

## 1. Zero-Gen Living 16-Bit Visual Enhancement Rules (ALL Units)
Every enemy and modular piece across every stage must feel rich, alive, and hand-animated **using existing sprites without regenerating art**:

1. **Pixel-Extracted Emissive Glow (No Blurry HTML Circles):**
   - Extract hot/emissive/accent interior pixels (cores, vents, eyes, bridge grilles, magma cracks, frost crystals, plasma coils, hazard stripes) into a cached offscreen glow mask directly from the unit's own sprite sheet.
   - Composite additively (`lighter`) with **dual-frequency idle breathing** (slow heat wave + subtle micro-shimmer) and **rapid strobe ramp during attack `tell`**.
2. **Continuous Micro-Animation & Physical Weight:**
   - **Hovering / Air Units:** Subtle out-of-phase hover float + 2–4% engine breath + velocity-driven banking tilt (no stiff sliding decals, no weird 3D flips).
   - **Recoil & Charge Rumble:** Barrels/turrets physically kick back along `-heading` when firing; heavy units micro-rumble during charge `tell` and rapid-fire salvos.
   - **Measured Anchors:** Every thruster plume, muzzle flash, laser beam, and turret mount is anchored to pixel-measured coordinates on the hull sprite — ZERO floating flames, ZERO beam-to-tip gaps.
   - **Speed-Reactive Thrusters:** 4-frame animated thrusters stretch `1.3–1.65×` on dashes/dives/overflights and shed stage-colored elemental spark wakes.
3. **Readable Damage & Destruction Feedback:**
   - **Hit Flash:** Crisp pure-white flash on small/medium units; **soft translucent white overlay (`0.26–0.38` alpha)** on large carriers/bosses so hull artwork and doors remain readable under sustained fire.
   - **Low-HP Distress:** Units below `45%` HP emit occasional smoke/ember sparks.
   - **Sprite Hygiene:** Connected-component cleanup removes stray cut-off neighbor-cell pixels; bypass stale hot-atlas tiles whenever a sheet is cleaned.

---

## 2. Universal Elite Unit Rules (All Stages 1–9)
An **Elite** is a High-Value Target — never beefed-up cannon fodder:

- **Visual Rank & Presence:**
  - Distinct elemental/role **pixel-glow rim & pulsing core**, unique afterburner wake color, and a **compact overhead segmented HP bar** so players instantly identify priority threats.
  - Optional single-break **Elemental/Armor Shield** on heavy elites (shatters cleanly with burst VFX before hull HP drops).
- **Ace Pilot AI (Arcade-101):**
  - **NEVER stops dead in mid-air** while aiming or shooting — always flies continuous banking, curving, zig-zag, or kamikaze arcs facing its exact flight vector (`head = Math.atan2(vy, vx)`).
  - **Incoming-Fire Evasion:** Reads incoming player rounds and executes a tactical afterburner sidestep/evasion juke on cooldown (scaling cleanly from Normal → Hard → Furious).
  - **Telegraphed Combos:** Clear warning tells (**target lock-on retinas `enemyLockOn`** for missiles/ambushes; **FOV cones + circular tip muzzle flashes** for lasers/heavy bursts) → signature attack → aggressive reposition/kamikaze pass.
- **High-Value Bounty:** Elevated score payout, medal/powerup drop chance, and multi-burst mini-explosion on kill.

### Elite Archetype Specializations
| Archetype | Weapon & Projectile Rules | Signature Flight & Combat Pattern |
| :--- | :--- | :--- |
| **Heavy Machine Gunner** | Twin/quad **non-shootable** heavy-caliber slugs, visible recoil & hot muzzle flashes | Narrow FOV tell → sweeping suppressive lane-denial bursts while banking across arena |
| **Elite Bomber** | Heating-up **shootable elemental warheads** painting ground retinas + molten/elemental impact bursts | Fast carpet passes dropping 2–4 staggered warheads denying safe lanes, escorted by homing missiles |
| **Stealth Fighter** | **Optical Cloak Shimmer** (`~28%` alpha + glowing thruster eyes) + precision ambush bursts | Flanks cloaked to Axel's blind spot → sharp **uncloak flash + target retina lock** → burst & re-cloak dash |
| **Ace Fighter Jet** | Heavy twin/quad cannons + **curving shootable homing rockets** | Flypast over Axel → north tail-chase launching curving rockets → airbrake 180° ambush fakes & zig-zag kamikaze dives |
| **Missile Specialist** | **Multi-lock target retinas** → shootable **homing/curving elemental missiles** | Wide curving rocket arcs that visibly bend toward Axel; rewards missile interception or tight bait-and-dodge |
| **Laser Specialist** | **FOV lanes + circular tip muzzle flashes** → gapless high-velocity beams | Spin-up / lock-in tell → synchronized multi-beam or sweeping laser cuts carving readable safe corridors |

### Elemental Orb Elite Rules (Stages 2–9)
All elemental orbs are animated, high-contrast, readable projectiles with **one stage-defining mechanic**:
- **Magma (Stage 2):** Detonates into **hot lava shrapnel** fragments on burst/range-out.
- **Frost (Stage 3):** Shatters into a **radial ice-shard ring** + brief chill mist.
- **Wind (Stage 4/Sky):** Cyclone vortex orb that **gently tugs Axel's drift** + launches crescent wind blades.
- **Lightning (Stage 5/Storm):** **Paired arc orbs** tethered by a live electric tripwire beam (destroy either orb to sever!).
- **Chromium (Stage 6/Metal):** Reflective mirror-orb that **ricochets once off screen edges** or resists light chips until cracked.
- **Toxic (Stage 7):** Bursts into a **lingering drifting acid cloud** denying a small zone briefly.
- **Void/Plasma (Stage 8):** Descent-style hunter-drone plasma orbs with phase-flicker & precision photon lances.
- **Water (Stage 9):** Hydro-pressure orb that ruptures into a **vertical mini hydro-geyser** when shot or expired.

---

## 3. Fodder Enemy Rulesets (Tanks, Cannons/Turrets, Jets)

### A. Fodder Tanks
- **Terrain Legality (Strict):** Stay 100% inside flat drivable roads/mesas/cliffs — NEVER clip over cliff edges, water/lava pits, bridge rails, or painted terrain obstacles (e.g., mini-volcano cones). NEVER slide sideways (`enemyEntrySweep` excluded).
- **Movement & Stance:** Roll down with the terrain, halt cleanly at firing vantage points, rotate turret barrels smoothly toward Axel, and visibly kick back on shot.
- **Archetypes:**
  - *Standard Dual-Missile Tank:* Locks target retina → fires pair of shootable homing/straight missiles (no generic MG spray).
  - *Rapid-Missile Variant (Palette Swap):* Black/gray/stage-accented variant firing staggered rapid missile salvos.
  - *Elemental Tank (Flamethrower / Cryo / Acid / Cannon):* Short-to-mid-range elemental cone or heavy cannon shell with clear FOV tell.
- **Pixel Glow:** Engine vents, viewport slits, and glowing elemental barrels pulse continuously at idle and brighten during firing tells.

### B. Fodder Cannons & Ground Turrets
- **Anchored & Stationary:** Mounted dead-still on flat cliffs, bunkers, or mesa centers — ZERO bobbing, ZERO drifting off terrain geometry.
- **Tracking & Tells:** Smooth barrel tracking toward Axel (difficulty-scaled turn speed); centered FOV cones for MG/laser turrets, target lock-on retina (`enemyLockOn`) for missile turrets.
- **Ordnance & Anchoring:** Muzzle flashes anchored dead-center on barrel tips; non-shootable MG slugs/lasers, shootable missiles.
- **Pixel Glow:** Turret power coils, optic lenses, and laser capacitors pulse at idle and rapidly strobe during charge `tell`.

### C. Fodder Jets
- **Brisk Arcade-101 Flight:** Enter swiftly (never crawling), bank smoothly along readable curves/diagonals, NEVER hover frozen in place, NEVER do 3D sprite-flip artifacts, and always face their exact flight direction (`head = Math.atan2(vy, vx)`).
- **No Unwarned South/Rear Surprise Spawns:** Regular enemies MUST NOT pop in from the bottom (south) edge behind the player without an explicit pre-entry edge warning & audio alert; flank ambushes enter strictly from upper-left/upper-right flanks with a `0.85s` edge warning telegraph and are suppressed during carrier/miniboss/boss set-pieces.
- **Crisp TTK & Anti-Stacking:** Tuned low-to-medium HP so waves feel punchy and killable across Normal, Hard, and Furious; soft anti-stacking separation keeps formations readable with zero overlapping blobs; cap large jets to at most 2 simultaneous on screen.
- **Archetypes:**
  - *Skimmer / Striker:* Fast horizontal/diagonal passes firing dual shootable homing elemental missiles.
  - *Dart / Interceptor:* Agile swoop → sidestep juke dash → kamikaze dive + warhead/missile drop.
  - *Carpet Bomber:* Steady upper-arena pass dropping staggered heating-up elemental warheads onto ground retinas, then afterburner escape.
  - *Wasp / Gunfighter:* Quick pincer bursts of non-shootable slugs + lateral juke dash.
- **Pixel Glow:** Cockpit canopies, wing vents, and fuselage core seams pulse with pixel-extracted emissive glow; anchored 4-frame thrusters flare brighter on dashes & exits.
