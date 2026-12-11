# AenaJob

**2D Isometric *Arcade* Stealth & Workplace Survival Game built with Phaser 3, TypeScript, and Web Audio API**

Control **Óscar**, an airport staff member whose only goal is to survive each 60-second shift without getting saddled with actual work—dodging patrolling Duty Supervisors (*El Encargado*), ducking behind airport obstacles, pretending to look busy, and surviving lost foreign tourists with the ultimate panic button: **`GROMENAGUER`**.

---

## Features

- **Habbo-Style 2:1 Isometric Dioramas:** Programmatically generated pixel-art tilesets, Y-sorted airport props, 8-directional character spritesheets, and distinct non-rectangular airport terminal silhouettes.
- **Line-of-Sight & "Fake-Busy" Stealth:** Dynamic ray-clipped vision cones blocked by pillars, counters, and moving cleaning carts. Hold **`Shift` / `Space`** to inspect an imaginary clipboard and shrink detection radii, or visit coffee corners for `-10%` Marrón relief.
- **"English Survival Mode" Encounters:** When a Lost Tourist makes eye contact, time slows into a 5-second rapid-fire prompt with **`1 · YES`**, **`2 · NO`**, and **`3 · GROMENAGUER`**.
- **Languages (`ES` · `EN` · `GROMENAGUER`):** Switch UI and Óscar's dialogue between Spanish, English, and Chiquitistaní while Lost Tourists always speak English.
- **Real-Time 8-Bit Web Audio Synth:** Synthesized chiptune airport lounge music (playing on the main menu and in-game) that shifts pitch and speeds up dynamically as shift time runs out (`<= 15s` and `<= 7s`), plus PA chimes, alert stings, gibberish speech, and fanfare SFX.

---

## Terminal Stages (60s Each)

1. **`TERM-01` — Check-In Hall / Zona de Facturación:** Survive 60s in the stepped check-in vestibule and reach the green staff elevator once the clock hits `00:00`.
2. **`TERM-02` — Duty-Free Dogleg / Curva Duty-Free:** Cross the curved perfume & kiosk labyrinth to the staff exit before `00:00`.
3. **`TERM-03` — Boarding Finger-Pier / Espigón de Embarque:** Survive 60s in a 3-gate airport pier crowded with wide-cone passengers, a moving cleaning cart, and a **rideable wheeled floor scrubber** (`E` to mount/dismount—tourists ignore you while you drive!).
4. **`TERM-04` — VIP Twin Skybridge / Pasarela VIP y Control:** Cross the twin-wing skybridges while evading two synchronized Supervisors within 60s.

---

## Controls

| Action | Desktop | Touch / Mouse |
| :--- | :--- | :--- |
| **Move** | `W A S D` or `Arrow Keys` | Click/tap any floor tile (A* pathfinding) or toggle **PAD** |
| **Fake-Busy Pose** | Hold `Shift` or `Space` | Hold **FAKE BUSY** touch button |
| **Ride / Dismount Scrubber (`TERM-03`)** | `E` | Click parked machine or tap HUD **RIDE SCRUBBER [E]** |
| **Dialogue Response** | `1` (`YES`), `2` (`NO`), `3` (`GROMENAGUER`) | Click/tap choice buttons |

---

## Development

```bash
npm install
npm run dev
```

### Available Scripts

- `npm run dev` — Start the Vite development server.
- `npm run generate:assets` — Regenerate all isometric pixel-art PNG assets into `public/assets/`.
- `npm test` — Run the Vitest unit test suite (`tests/`).
- `npm run build` — Run TypeScript typechecking (`tsc --noEmit`) and bundle the production build into `docs/`.

---

## GitHub Pages Deployment

`npm run build` outputs the static site (with relative `./assets/...` paths and `.nojekyll`) directly to `docs/`.

To publish on GitHub Pages:
1. Push the repository (including `docs/`) to `main`.
2. In your GitHub repository go to **Settings → Pages** and select **Deploy from a branch** → **`main`** / **`/docs`** (or **GitHub Actions** using `.github/workflows/deploy.yml`).

---

## Design Reference

See [aenaJob_game_design_document_gdd.md](aenaJob_game_design_document_gdd.md) for the original Game Design Document.
