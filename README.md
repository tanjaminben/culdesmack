# CUL-DE-SMACK

A local couch arcade game for one to four neighbors. The National Cul-de-Sac Athletic Association sanctions the swings. The HOA sends the bills.

## Play

Play in a browser at [tanjaminben.github.io/culdesmack](https://tanjaminben.github.io/culdesmack/). The Maple Court exhibition is at [`?beta`](https://tanjaminben.github.io/culdesmack/?beta). A phone or tablet gets a thumb stick and SWING, BUNT and DASH buttons.

To run it locally, use Node.js 22.12 or newer and npm. Run these commands in this directory.

```sh
npm install
npm run dev
```

Open the printed localhost address. Select **First return** for a guided serve or **Play** to choose an event. In Hot Potato the last hitter is immune when the fuse expires. Everyone else inside the blast loses a heart. Three lost hearts eliminates a neighbor.

The standalone Maple Court exhibition opens at `/?beta`. Its **Practice swing & bunt** court lets you practice against a stationary neighbor and change tools from the rules menu. `/?practice` opens the original engineering graybox. Build the full static game with `npm run build` and serve it using `npm run preview`. Serve the contents of `dist/` over HTTP.

## Controls

| Action | Arrows layout | WASD layout | Standard controller |
| --- | --- | --- | --- |
| Move | Arrow keys | W A S D | Left stick |
| Drive a return | Tap Z | Tap J or Space | Tap A / Cross |
| Charge a flick | Hold Z, release near the potato | Hold J or Space, release | Hold A / Cross, release |
| Bunt, a short soft tap | X | K | B / Circle |
| Dash | V | I | Either trigger |
| Aim independently | Main keyboard aim cluster is configurable | T F G H | Right stick |
| Pause | Escape | Escape | Start |

Every neighbor and every tool plays with the same three moves: swing, bunt and dash. The eight tools differ only in power, reach and speed, and each spends nine rating points across the three. The lineup and the exhibition show the ratings as bars.

Left-click also drives and right-click bunts in the full game. In the exhibition, **H** opens the rules and tool selector. Hold a swing for a quarter second to flick at the nearest opponent. A clean connection seats them for 1.45 seconds. An on-time return or the start of a dash can counter it.

For shared keyboard play, assign one seat to **Keyboard 1** and another to **Keyboard 2**. P1 uses WASD and J/K/I. P2 uses arrows with Enter, slash and right Shift. Settings lists every binding and accepts a replacement key, gamepad button or signed stick direction. Assign each additional controller in the lineup. Split view follows the number of local seats. Progress, upgrades, unlocks and settings save in the current browser and origin.

## Events

- **Hot Potato** supports free-for-all, 2v2, and a ten-block season. Neighbors vary their returns across opponents and open space. One CPU pursues a loose potato while the others cover different lanes. A normal swing sends a stationary batter’s return back along the incoming line. Hold a movement direction to aim across the court. A grazing bank kicks farther into the street on consecutive wall contacts. A second bank with nobody touching the potato in between sends it back through the middle of the street. The outgoing ball keeps that heading until another contact.
- **Court pickups** activate when you run through them in Hot Potato or Yard Sale. Big Swing gives a larger tool and harder hits for eight seconds. Swinging directly at a neighbor makes a small pop. With Big Swing, a rival sits for 0.45 seconds and gets 2.5 seconds of protection on standing. Energy Drink gives 40 percent extra running speed for seven seconds. Oven Mitt can absorb one blast within twelve seconds. The HUD shows your active timers.
- **Launch Day** uses three swing releases for loft, power and foil timing. Hold swing to glide, release to dive, and steer across the street to line up a bounce. Spend your bounty between runs.
- **Yard Sale** tracks five actual properties per lot. Drone drops introduce multiple payloads. Power-up crates change the action. Simultaneous foreclosure gives the tied households a flamingo apiece for sudden death.
- **Batting Cage Blitz** gives two minutes of regulation. Return pitches into moving targets for a combo and bonus seconds. Three unreturned pitches close the garage.

## Reproduce checks

| Command | Checks |
| --- | --- |
| `npm test` | Straight flight, wall containment, physical prop impacts, charge contact, dodges, stun recovery, shot flight and content counts. |
| `npm run balance` | Deterministic 300-match series. Updates the measured section in DECISIONS.md and returns a failing exit code for any open assertion. |
| `npm run qa` | Browser controls, all sixteen venues, mode clears, the season, upgrades, persistence and split-screen timing. |
| `npx tsx scripts/court-check.ts` | Opens Maple Court, walks P1 through the pickups and checks the enlarged frying pan and HUD. |
| `npx tsx scripts/flight-check.ts` | Chrome records the horizontal path of a rebound while P1 changes direction and fires a shot into a physical Maple Court grill. |
| `npx tsx scripts/contact-check.ts` | An ordinary player tap, powered whack, recovery protection and repeat after cooldown through the real beta controls. |
| `npx tsx scripts/circle-check.ts 40 --strict` | Plays 80 seeded Maple Court matches without a browser and fails when an untouched potato laps the court. |
| `npx tsx scripts/polish-check.ts` | Keyboard-only menus, the serve beat, pause and resume, a missed swing and a 960 by 540 window in the exhibition. |
| `npx tsx scripts/mobile-check.ts` | Three emulated phones play the exhibition and the full game with real touch gestures and report anything off screen. |
| `npx tsx scripts/playthrough.ts` | A scripted pilot plays one exhibition match at normal speed and records video, event frames and a timeline. |
| `npx tsx scripts/shot-check.ts` | The exhibition’s four selectable tools, both strokes, a quarter-second charge and seated stun in Chrome. |

The browser checks default to a local server at port 5187. Set `NCSAA_URL` to the game server you want to check. They use an installed Chrome or Playwright Chromium. The full browser QA uses the opt-in `?proof` URL to accelerate long fixtures with ordinary controller commands. The physics rules are shared with unaccelerated play. Tests use a fresh browser profile.

## Studio documents

The December 2026 presentation pass started from [Claude’s handoff](CLAUDE_HANDOFF.md). Rally cues live in [src/view/cues.ts](src/view/cues.ts) and touch controls in [src/touch.ts](src/touch.ts).

- [Game design](GDD.md), [art bible](ART_BIBLE.md), [technical specification](TECH_SPEC.md)
- [Decisions and balance results](DECISIONS.md), [known issues](KNOWN_ISSUES.md), [studio post-mortem](POSTMORTEM.md)
- [Steam store copy](STEAM_STORE.md), [30-second launch trailer shot list](TRAILER.md)
