# AenaJob — Game Design Document (GDD)

> **2D Isometric *Arcade* Stealth & Workplace Survival Built with Phaser 3**
>
> **Languages:** Español (ES) · English (EN) · Chiquitistaní (`GROMENAGUER`)
>
> **Audio:** Real-time 8-bit synthesis (Web Audio API)
>
> **Hosting:** Static deployment on GitHub Pages

---

## 1. Vision and Concept

**AenaJob** is a 2D isometric *arcade* stealth-comedy game inspired by the classic room dioramas of *Habbo Hotel* and tactical stealth-evasion mechanics, set inside the terminals, boarding gates, and staff corridors of an **Aena airport**.

The player controls **Óscar**, an airport staff member whose sole objective is to **survive his shift without being assigned any actual work**, avoiding supervisors looking for volunteers and dodging lost foreign tourists trying to ask him for directions.

### Core Design Pillars

1. **Habbo-Style Isometric Dioramas:** Detailed 2D isometric rooms built with pixel/raster tilemaps, depth-sorted props (duty-free shelves, seating rows, vending machines, check-in counters), and expressive character sprites—no bare geometric primitives.
2. **Line-of-Sight & "Busy-Walk" Stealth:** Tactical movement around cones of vision, pretending to inspect clipboards/radios to blend in, and ducking behind airport obstacles.
3. **The "Gromenaguer" Panic Mechanic:** If a tourist breaks Óscar's stealth and corners him, his limited English triggers a rapid-fire 3-option survival prompt (`YES`, `NO`, `GROMENAGUER`) where the wrong choice escalates the incident.
4. **Data-Driven Expansion:** Terminal zones, NPC patrol routes, and dialogue encounters are decoupled into JSON/TypeScript modules for static hosting on GitHub Pages.

---

## 2. Visual Direction and Art Pipeline (Isometric Pixel / Raster Art)

To capture the *Habbo Hotel* aesthetic in Phaser 3 without runtime primitives, the visual pipeline relies on **2:1 isometric tilesets and depth-sorted spritesheets**:

### Protagonist Spritesheet — Óscar

* **Character Design:**
  * 25–35-year-old man with short, messy dark hair, a well-defined short beard, thick eyebrows, strong jawline, fair skin, and straight nose (evoking a casual, rustic-modern Oscar Isaac / Chris Hemsworth look).
  * Wearing a **casual blue t-shirt**, dark work trousers, sneakers, and an airport lanyard/badge.
* **Animation States (4-Diagonal / 8-Directional):**
  * **Idle:** Casual stance, checking watch or looking away from passersby.
  * **Walk / Brisk Stride:** Smooth isometric grid movement with responsive acceleration.
  * **"Fake-Busy" Pose:** Inspecting a clipboard or adjusting his lanyard near airport props to shrink his detection radius.
  * **Panic / Sweating:** Classic pixel sweat-drop frame when entering a tourist's vision cone.
  * **"Gromenaguer" Gesture:** Confident hand-wave and heroic nod animation triggered during dialogue encounters.

### Modular Isometric Airport Tilesets & Depth Sorting

* **Tiles & Props:** Polished terminal floor tiles, security belt stanchions, boarding gate desks, luggage carts, potted airport plants, coffee machines, and Aena-inspired blue/green directional signage.
* **Depth Sorting (`Y-Sorting`):** Every character, chair, pillar, and luggage trolley dynamically updates its `depth` based on its isometric screen `Y` coordinate (`setDepth(sprite.y)`) so Óscar cleanly walks in front of and behind obstacles.
* **Asset Loading for GitHub Pages:** All spritesheets, tilesets, and JSON/data definitions load via relative paths (`./assets/...` with Vite `base: './'`).

---

## 3. Gameplay Loop and Mechanics

### Core Loop

1. **Scout the Terminal Room:** Enter an isometric airport zone and identify patrol paths of **Supervisors** and sightlines of **Lost Tourists**.
2. **Complete "Fake-Busy" Checkpoints:** Move between safe zones (e.g., the staff coffee corner, behind a duty-free display, or an empty gate desk) until the **Shift Clock** runs down.
3. **Break Eye Contact:** Avoid entering NPC vision cones. Turning away or placing an obstacle (pillar, luggage cart, vending machine) between Óscar and a tourist prevents them from initiating eye contact.
4. **Survive the Shift:** Reach the staff exit elevator once the shift timer hits `00:00` without filling the **Workload / Marrón Meter** to 100%.

### The Tourist Interception Mechanic ("English Survival Mode")

When a foreign tourist spots Óscar and catches his eye, time slows down into an *arcade* dialogue box:

* **Tourist Prompt (Randomly generated English):**
  * *"Excuse me, where is gate B42 for the connecting flight to Düsseldorf?"*
  * *"Can you help me rebook my delayed baggage?"*
  * *"Is this the queue for passport control or tax-free refund?"*
* **Óscar's 3-Button Survival Wheel:**
  1. **`YES`:** High risk. Occasionally satisfies a simple yes/no confirmation (*"Is this Terminal 1?"*), but if they asked for help, they follow Óscar around, steadily filling the **Marrón Meter**.
  2. **`NO`:** Blunts the interaction immediately. Confuses the tourist long enough for Óscar to slip away, though a nearby supervisor might notice the rudeness.
  3. **`GROMENAGUER`:** The wildcard panic button. Óscar delivers a confident, nonsensical Chiquitistaní-English hybrid with a heroic nod. Has a strong chance to completely short-circuit the tourist's brain (stunning them in confusion while Óscar escapes) or trigger a funny awkward stare-down.

### NPC Archetypes

* **Lost Tourists (Single & Family Groups):** Slow movement, wide frontal "eye-contact" cones, armed with unfolded paper maps and rolling suitcases.
* **The Duty Supervisor (El Encargado):** Fast patrol routes with a clipboard. If he spots Óscar standing idle in the open, he immediately assigns a task (`+40%` Marrón Meter).
* **The Maintenance / Cleaning Cart:** Moving environmental obstacle that temporarily blocks tourist line-of-sight—ideal for mobile cover.

---

## 4. Controls

### Keyboard

* **Isometric Movement (4-diagonal or 8-way):** `W A S D` or `Arrow Keys`
* **"Fake-Busy" Pose (reduces detection radius near props):** `Shift` or `Space`
* **Dialogue Choice:** `1` = `YES`, `2` = `NO`, `3` = `GROMENAGUER`
* **Quick HUD Toggles:** Mute/unmute audio, language toggle (`ES | EN`), and level select

### Mouse / Touch (Classic Habbo Feel)

* Click/tap any floor tile to pathfind (A* isometric grid pathfinding) or use an on-screen virtual D-pad, paired with tactile buttons for `YES / NO / GROMENAGUER`.

---

## 5. Level Progression (Data-Driven)

Each terminal level is defined in its own data module (`term-01`, `term-02`, `term-03`, `term-04`, etc.) referencing crafted isometric tilesets, NPC patrol waypoints, tourist spawn timers, and shift durations.

1. **`TERM-01` — Check-In Hall / Zona de Facturación (Starter Shift)**
   * **Goal:** Survive a 60-second morning rush without taking on extra duties.
   * **Layout:** Long check-in islands, belt barriers for breaking line-of-sight, and 3 wandering tourists.
2. **`TERM-02` — Duty-Free Labyrinth / Laberinto Duty-Free**
   * **Goal:** Cross from the perfume aisle to the staff corridor while dodging aggressive tourist groups and 1 patrolling supervisor.
   * **New Elements:** Tall display shelves that block vision cones completely, plus narrow chokepoints.
3. **`TERM-03` — Boarding Gates B20–B35 / Puertas de Embarque**
   * **Goal:** Survive a delayed-flight announcement wave (double tourist density) for 90 seconds.
   * **New Elements:** Angry delayed passengers with wider vision cones and a moving cleaning cart to hide behind.
4. **`TERM-04` — VIP Lounge & Control Corridor / Sala VIP y Pasillo Técnico**
   * **Goal:** Evade two synchronized supervisors and reach the clock-out terminal before shift end.

---

## 6. Real-Time 8-Bit Music & SFX (Web Audio API)

All music and sound effects are synthesized in real time via the browser's **Web Audio API**:

* **Synthesized Voices:**
  * **Lead (`square`):** Jaunty, elevator-meets-chiptune airport lounge melody.
  * **Bass (`triangle`):** Stealthy walking bassline that shifts tempo when spotted.
  * **Percussion / PA Effects (filtered white noise):** Soft hi-hat groove and terminal ambience.
* **Sound Effects:**
  * Airport PA chime (`bing-bong` arpeggio) on level start.
  * Classic `!` alert sting when a tourist makes eye contact.
  * 8-bit speech gibberish for tourist questions.
  * Triumphant fanfare when Óscar hits `GROMENAGUER` and escapes.

---

## 7. Technical Architecture (Phaser 3 + GitHub Pages)

* **Engine:** Phaser 3 (`Arcade Physics` or isometric grid coordinates projected to 2D screen space) + lightweight A* pathfinding for click-to-move *Habbo* navigation.
* **Scene Flow:**
  * `BootScene`: Loads isometric tilesets & Óscar's spritesheet.
  * `TerminalScene`: Renders the isometric room, depth sorting, vision cones, and NPC patrols.
  * `HudScene`: Displays the Shift Clock, Marrón Meter, and the `YES / NO / GROMENAGUER` dialogue overlay.
* **Build & Hosting:** Vite + TypeScript with `base: './'` for static deployment on **GitHub Pages**.

---

## 8. Recommended Build Order

1. **Project & Isometric Grid Setup:** Initialize Vite + TypeScript + Phaser 3 (`base: './'`), isometric coordinate projection (`cartToIso` / `isoToCart`), `Y-sorting`, and A* tile navigation.
2. **8-Bit Synthesizer:** Build the real-time Web Audio API airport lounge music and alert SFX module.
3. **Playable `TERM-01`:** Wire up Óscar's spritesheet, NPC vision cones, the Marrón Meter, and the `YES / NO / GROMENAGUER` dialogue prompt.
4. **Content Expansion:** Add `TERM-02` through `TERM-04` via data modules and polish animations and *game feel*.