# CUL-DE-SMACK · UI, UX and graphics handoff

**Claude, take the playable beta through a presentation polish pass.** Start with one full game of Maple Court Hot Potato at normal speed. Improve the first minute until a new player can find their neighbor, follow the potato, make a deliberate return and explain why someone lost a heart. Carry that visual language through both builds. Ben wants to play the result.

## Open the game

On Ben’s PC, the working repository is `C:\Users\Ben\Documents\Projects\cul-de-smack`. It is a standalone project with uncommitted source on `main`. The source ZIP is portable. Use its extracted root on another machine. The preview addresses below work on Ben’s PC.

| Surface | Current preview | What you’re looking at |
| --- | --- | --- |
| Maple Court exhibition | [Play the beta](http://127.0.0.1:4187/) | The version Ben has been playtesting. First return, swing practice, four tools, one human and three CPUs. |
| Full game | [Open the broadcast desk](http://127.0.0.1:4196/) | Four game modes, sixteen arenas, twelve neighbors, eight tools, season, settings, local multiplayer and split-screen. |

For live editing, use Node 22.12+ and run the following from the project root. On an existing checkout with dependencies installed, start at the second command.

```sh
npm ci
npm run dev -- --port 5187
```

Open [the editable exhibition](http://127.0.0.1:5187/?beta) and [the editable full game](http://127.0.0.1:5187/). If Vite prints another port, use it with the same two paths. Ports 4187 and 4196 serve built snapshots. Source edits appear immediately on the dev server. After verification on Ben’s PC, refresh 4196 with `npm run build` and 4187 with `npx vite build --mode exhibition --outDir .local/beta-maple --emptyOutDir false`.

## Where the first pass will pay off

1. **Keep the rally in one glance.** In the opening serve, the silver potato passes over gray asphalt. Its yellow landing ring, P1’s swing arc and the Big Swing pickup sit within a few feet of each other. “Coming to you” is across the screen at bottom left. Give the potato, the player and the return window distinct shapes or motion. Reserve the strongest cue for the next playable action. Try the same exchange on mute. [Opening serve](docs/qa/beta-serve.png)
2. **Teach by letting people hit something.** Ben said he was “barely playing.” The lesson already waits for one successful swing and shows another player lose a heart. Keep that short payoff. Give a returning player a clear route into a match. Introduce bunt when a short drop is useful and charge when a rival is in range. Separate a fuse ending the rally, a heart lost and a match won in the feedback. [Exhibition opening](docs/qa/beta-intro.png)
3. **Make the tools and contact readable at playing distance.** Big Swing can enlarge a rubber chicken, frying pan or spatula too. The small pop on an ordinary tap, the brief sit and circling stars on a powered whack, and a potato return should read as three different outcomes. Give a protected rival a subtle recovery cue people can read in motion. Use the actual animated models in the tool selector so the choice means something before the match. [Powered rubber-chicken contact](docs/qa/big-swing-tag.png) · [Current lineup](docs/qa/lineup.png)
4. **Make Maple Court look lived in from the game camera.** Keep the asphalt bulb, open street entrance, seven house fronts, garage driveways and sidewalks. Vary porch silhouettes, rooflines, parked cars and front-yard details where they help players recognize a location. Subdue background contrast around the ball. The art direction is a 1996 Saturday local-sports broadcast with an HOA keeping score. Evergreen, cream and fluorescent yellow, Barlow Condensed headlines and IBM Plex Mono numerals already give it an identity. [Broadcast title](docs/qa/title.png) · [Art bible](ART_BIBLE.md)
5. **Carry the improvements into couch play.** Four-player split puts several tiny figures and pickups in each quadrant, with one global “Release to return” call. Anchor identity and actionable prompts to the right viewport. Preserve keyboard focus, rebinding, subtitles and adjustable shake. Check results and the route to rematch at the same sitting distance. [Four-player split](docs/qa/split-four.png)

## Gameplay decisions from Ben’s playtests

| Interaction | Behavior the presentation must communicate |
| --- | --- |
| Controls | Arrows + **Z** swing, **X** bunt, **V** dash. WASD + **J**, **K**, **I** does the same. Space also swings. The two shots are swing and bunt. The full build also supports rebinding and controllers. |
| Swing and bunt | Tap to drive. Standing still returns along the incoming line. Moving while swinging chooses direction. A bunt is a short, soft drop. Full charge takes **0.25 seconds**. Release by the potato to flick toward the closest rival’s position at that instant. They can move clear or return it. |
| Tapping a neighbor | An ordinary swing produces a soft tap and a small pop. Big Swing gives a direct whack a **0.45-second** seated stun. A charged potato hit can seat a rival for **1.45 seconds**. The stars circle above the seated player. Standing up gives the target **2.5 seconds** of protection shared across attackers and both stun sources. Direct whacks preserve hearts and rally ownership. |
| Flight and CPU play | The regular potato travels straight between contacts. Grazing wall rebounds send it back into the street at impact. One CPU pursues each loose potato while the others cover separate lanes. CPUs choose rivals and open lanes across the field. The first serve goes to the human in solo play. Later serves rotate among surviving players. |
| Stakes and pickups | The last hitter is safe when the potato pops. Other players within the blast lose a heart. Three lost hearts eliminate a neighbor. Big Swing adds reach and exit speed for 8 seconds. Energy Drink adds 40% running speed for 7 seconds. Oven Mitt absorbs one blast within 12 seconds. |

## Implementation map

| Change | Start here |
| --- | --- |
| Exhibition entry, rules, prompts and controls | [Beta](src/beta.ts), [beta styles](src/betaplay.css) |
| Full menus, scoreboard, prompts, settings and focus | [Broadcast desk](src/desk.ts), [broadcast styles](src/broadcast.css), [controls](src/input.ts), [saved bindings](src/save.ts) |
| Cameras, player labels, trails, arcs, poses and effects | [Field renderer](src/view/field.ts), [shared styles](src/style.css), [impact effects](src/view/impacts.ts), [contact audio](src/sound.ts) |
| Characters, tools, payloads, housing and pickups | [Cast](src/view/cast.ts), [model kit](src/view/kit.ts), [Maple street](src/view/culdesac.ts), [pickups](src/view/powerups.ts), [venue dressing](src/view/venues.ts) |
| Rules and events used by both presentations | [Simulation](src/sim/SimulationWorld.ts), [match](src/sim/match.ts), [CPU returns](src/sim/returns.ts), [shot practice](src/sim/guided.ts) |

The renderer already receives `swat`, `flick`, `dizzy`, `boost`, `shield`, `violation` and `ruling` events. Use those signals, the displayed player’s bindings, charge state and protection timer. The handoff scope covers local presentation code, procedural models, materials, animation, audio feedback and interaction design. Bring proposed rule changes to Ben separately. New generated illustration requests go to Codex.

## Verified baseline

The source builds and all 19 simulation tests pass. The production browser check opened all 16 arenas, completed the ten-block season, won Yard Sale against the two highest tiers and reached a 14-hit Batting Cage combo. The four-way split sample measured 8.3 ms median and 9.9 ms at the 95th percentile on the test desktop. Treat those numbers as a baseline for the same setup. The powered-contact frame uses a staged opponent and real keyboard input. The first-serve frame comes from an ordinary match. [Browser results](docs/qa/qa.json) · [Contact and cooldown trace](docs/qa/contacts.json)

## What to return to Ben

Deliver a playable local build and matched before-and-after frames for the opening serve, powered whack and four-player split. Play the sequence at actual speed and at a 1280 × 720 window. Check one smaller desktop window, keyboard-only navigation, pause/resume, a missed swing, a close return and a heart loss. A short normal-speed clip is the clearest proof of timing if available.

Run `npm test` and `npm run build`. With the dev server on 5187, run `npm run qa` for full-game flows and `npx tsx scripts/contact-check.ts` for the direct whack and cooldown. Read the league balance results as their own workstream. Ben reviews the local build before publication. [Known issues](KNOWN_ISSUES.md) · [Measured balance results](DECISIONS.md)
