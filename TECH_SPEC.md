# Technical specification

Use browser-native ESM, Three.js, cannon-es and Vite. The client samples hardware, adapts commands to a fixed 60 Hz world, interpolates presentation, schedules Web Audio and stores preferences and progress locally. Headless Node imports the same simulation. All model and texture assets are local. Desktop wrapping is a future integration point.

### Stack, Split-Screen & Performance Budget
* **Stack:** Three.js + Rapier3D (or Cannon-es) + Vite/ESM, runnable locally (`npm install && npm run dev` + clean static production build), abstracted for future Electron/Tauri desktop wrapping.
* **Determinism:** Fixed 60Hz simulation step with accumulator + render interpolation across 60/120/144Hz monitors.
* **60 FPS 4-Player Split-Screen / Shared-Camera Budget:** Hot Potato & Yard Sale support crisp dynamic shared-arena camera (zooms smoothly to frame all players like *Smash Bros*) **plus** optional 2P/3P/4P split-screen toggle in Settings (multi-gamepad + P1/P2 shared keyboard). Mandatory `InstancedMesh` for fences, grass props, spectators, splinters, and sparks; fewer than 35 shared materials per arena; zero per-frame allocations via strict object pooling.

### Modular JSON Arena Pipeline
Assemble all 16 arenas from declarative JSON files compiled via `ArenaCompiler.build(json)`:
```json
{
  "schemaVersion": "1.0",
  "id": "hotpotato_maple_court",
  "mode": "HOT_POTATO",
  "theme": "SUBURBAN_AFTERNOON",
  "bounds": { "width": 44, "length": 44, "fenceHeight": 4.2 },
  "spawns": [
    { "pos": [-12, 0, -12], "yaw": 0.78 },
    { "pos": [12, 0, -12], "yaw": -0.78 },
    { "pos": [12, 0, 12], "yaw": -2.35 },
    { "pos": [-12, 0, 12], "yaw": 2.35 }
  ],
  "props": [
    { "prefab": "trampoline", "pos": [0, 0, 0], "destructible": false, "bounceForce": 26 },
    { "prefab": "gazebo", "pos": [-14, 0, 14], "destructible": true, "fineValue": 1800 },
    { "prefab": "propane_grill", "pos": [15, 0, 0], "destructible": true, "chainExplosion": true }
  ],
  "hazards": [
    { "type": "SPRINKLER", "pos": [8, 0, -6], "radius": 5.5, "slowFactor": 0.65 }
  ],
  "modeConfig": { "payloadPool": ["RUSSET", "SODA", "INSTANT_POT"], "defaultFuseSec": 7.5 }
}
```
* Mode extensions inside `modeConfig`: `LAUNCH_DAY` (procedural endless neighborhood chunk weights, wind bands, hazard density curves, upgrade shop table), `YARD_SALE` (4 quadrant bounds, 5 prized asset slots per yard, drone drop intervals), `BATTING_CAGE` (pitching machine emitter coords, moving target spline paths, time bonus table).

### Bot AI Architecture & 5-Tier Suburban Difficulty
Bots run on a 20Hz tactical brain tick (smooth 60Hz steering) using a clean FSM:
* **Hot Potato & Yard Sale States:**
  1. `INTERCEPT_PAYLOAD`: Computes ball trajectory with wall/bounce lookahead, sprints/dives to the predicted strike zone, and times swing release relative to payload arrival.
  2. `CHARGE_AND_AIM`: Selects weakest or closest rival (or intact prized yard asset in Yard Sale), applies topspin/slice curve to bend around props, or triggers a **Bunt Trap** when fuse remaining is less than 1.2s and a rival is within 5m.
  3. `EVADE_BLAST`: When fuse remaining is less than 0.9s and the bot cannot reach swing range in time, sprints/dives radially away from the blast zone or behind solid cover.
  4. `TRIGGER_SPECIAL`: Fires Clique Special contextually (*Click the Tongs Twice* when speed exceeds 75 mph; *By-Law Enforcement* on the current leader; *Extreme Carpool* to save a distant corner shot; *Ding-Dong Ditch* when cornered with a low fuse).
* **5 Difficulty Tiers (Zero Stat Cheating — Pure Perception & Timing Scaling):**
  1. **New Neighbor:** 360ms reaction delay, wide swing timing window (±140ms — frequent misses above 65 mph), basic straight shots, rarely dives or bunts.
  2. **Weekend Dad:** 240ms delay, ±90ms swing precision, uses basic curves, dodges obvious blasts, occasionally fires Specials.
  3. **Little League All-Star (Baseline):** 140ms delay, ±50ms precision, consistent volleys up to 110 mph, intentional bunts on short fuses, smart targeting in Yard Sale.
  4. **Block Captain:** 80ms delay, ±25ms precision, chains Perfect Crits, intentionally ricochets shots off fences/trampolines, actively baits rivals into propane blasts.
  5. **HOA Overlord:** 40ms delay, ±10ms razor timing, survives 150+ mph rallies, executes surgical 0.5s fuse bunts, times Clique Specials to counter incoming crits.

### Headless 300-Match Balance Harness
Keep `src/sim/SimulationWorld.ts` 100% DOM/Three.js-free. Build `scripts/run-balance-sim.ts` to run 300 fast-forward Hot Potato FFA/2v2 matches in Node and log telemetry into `DECISIONS.md`:
* **Assertions:** Each difficulty tier must beat the tier directly below it in at least **70%** of mirror matchups; in HOA Overlord mirror play, no single character or swinger may exceed a **55%** win rate (2v2) or **30%** win rate (4P FFA); average rally length before detonation stays between **4 and 11 hits**.

---

## Decisions from the pre-build review

Use Three.js instancing and cached procedural textures for a coherent toy neighborhood. Use cannon-es for the collision world and bounded arcade overrides for curve, contacts, catches and freeze. Use the standard Gamepad API for local seats. Keep the client local and bundle licensed typefaces. Learn from the readability of Team Reptile’s four-player exchanges. Defer the arsenal’s static texture generators and annotation libraries because the signs, lawn and projected rings must follow arena data and camera scale. Custom simulation shares the rules with Node and supports the four distinct win conditions.

- [Three.js](https://threejs.org/docs/#api/en/objects/InstancedMesh)
- [cannon-es, MIT](https://github.com/pmndrs/cannon-es)
- [Gamepad API](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API)
- [Lethal League Blaze, Team Reptile](https://store.steampowered.com/app/553310/Lethal_League_Blaze/)

## Current Maple Court implementation

Use `src/arenas/hotpotato_maple_court.json` for the production schema and arena values. The implemented Maple bounds are 33 by 33 meters with a 16.5-meter playable radius and an open visual street entrance. The circular sweep resolves a grazing bank at the boundary, then resumes normal flight. At 20 Hz the CPU coordinator assigns an interceptor per loose payload. Supporting players cover different lanes. A weighted choice on contact distributes ordinary drives among opponents and reachable space. Presentation listens to the same 60 Hz simulation events in both interfaces. The initial schema sketch above records the design-stage example.

## Verification order

Exercise controller and fuse in isolation, test twenty four-seat matches, then implement the extended modes. Examine the actual frame, first-minute teaching, pause and rematch. Measure the production build, collect errors across routes, run the deterministic 300-match series and retain the denominators for the character and gear checks. Simulated controllers supplement physical-device play.
