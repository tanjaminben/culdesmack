# CUL-DE-SMACK

A local arcade broadcast for one to four neighbors. Each player gets a meaningful first return within the opening serve. A rally should progress from readable to ridiculous. The person who last returned the spud has immunity when its timer rings. Solo modes have different verbs and scoring systems.

## The association

The league dates its founding to the 1996 Miller cookout. A kitchen mishap, a foil-wrapped russet, a panicked swing and the Hendersons’ pool produced the first officially measured splash. The county seismograph supplied the replay. Channel 06 purchased the rights the next morning.

### Arcade Physics & Feel Constants (60Hz Fixed Timestep)
Use a real 3D physics engine (Rapier3D or Cannon-es) for collisions, ricochets, ragdolls, and debris, layered with heavy arcade overrides so hitting feels heroic and explosive rather than finicky.

| Parameter | Target Value | Arcade Feel Purpose |
|---|---|---|
| **Player Sprint / Lunge** | 11 / 21 m/s | Snappy on-foot positioning with instant stop/start |
| **Coyote / Swing Buffer** | 120ms / 150ms | Forgiving jumps and pre-buffered swings near impact |
| **Swing Hitbox Generosity** | 2.6m arc (+0.4m vertical) | Feels responsive in 3D without cheap whiffs |
| **Payload Speed Ramp** | 22 → 160+ m/s | Starts readable; escalates to supersonic chaos |
| **Dynamic Hit-Stop Freeze** | 45ms → 280ms | Scales linearly with payload speed; anime freeze-frame at 100+ mph |
| **Perfect Crit Window** | 6 frames (100ms) | Triggers +35% speed burst, +0.8s fuse steal, and shockwave ring |
| **Curve Magnus Force** | 1.8x lateral spin | Extreme Mario Tennis banana-curves and backspin drops |
| **Blast Impulse Radius** | 6.5m (11m Propane/Pot) | Sends fences, lawn chairs, and neighbors into orbit |

### Controls and trajectories

| Action | Arrows layout | WASD layout | Controller |
| --- | --- | --- | --- |
| Drive | Z | J or Space | A / Cross |
| Bunt, a short tap | X | K | B / Circle |
| Dash | V | I | Trigger |
| Jump | N | U | Left bumper |
| Clique special | B | O | Y / Triangle |

A quick swing crosses the body. The bunt braces the tool horizontally and kills about 85 percent of the incoming speed. Stand still to drive an incoming potato back along its line, or move as you swing to choose a direction. The second keyboard has its own mapping in the full game. Each input can be rebound in Settings.

A swing held for at least 0.25 seconds becomes a flick. Release it in range and it leaves the tool toward the nearest opponent’s position at contact. A hit makes the opponent sit down for 1.45 seconds with yellow stars circling their head. Stepping aside, batting it back or starting a dash can beat the flick.

The potato follows its outgoing heading and gravity. A wall reflects the impact. If that rebound already points within 36 degrees of a local receiver, the wall can adjust the launch angle by up to four degrees at the contact. A grazing shot leaves the rim sooner with progressively steeper rebounds. The potato travels in a straight horizontal line between these contacts. Hedges, grills and parked cars can still interrupt a return. A separately marked first-return lesson waits for a first-time player at the bat. Live matches run at their normal pace.

Hold swing in Launch Day to glide on thermals. Release to dive onto a trampoline, slide or grill.

### Eight neighborhood tools

The original six league tools use the unlock track. The baseball bat, frying pan, rubber chicken and spatula are available at the start.
1. **Aluminum Little League Bat** *(Default)*: Iconic hollow *PING!* Generous sweet spot, balanced speed and launch angle.
2. **Oversized 90s Tennis Racquet**: Tight *THWACK!* +40% curve spin, fastest swing recovery, slight dip in raw knockback.
3. **12-Inch Cast-Iron Skillet**: Deafening metallic *CLANG!* Its longer recovery follows a hard return. A critical potato return shaves half a second off the fuse.
4. **Titanium Golf Driver**: Crisp *TINK-CRACK!* A partly charged drive gets extra lift.
5. **Concrete-Filled Wiffle Bat**: Heavy plastic *THUNK!* Illegal in 14 counties; adds unpredictable knuckleball wobble mid-flight.
6. **Foam Pool Noodle** *(Secret Unlock)*: Comically limp squeak on normal swings (zero speed gain), transforms into a blinding white-hot tactical nuke *only* on a 2-frame Perfect Crit.

7. **Rubber Chicken.** A red comb, dangly feet and a two-note squeak sell its ordinary bat timing.
8. **Barbecue Spatula.** A slotted silver blade and springy metallic rattle distinguish it from the deeper pan clang.

### Walk-over power-ups

Hot Potato and Yard Sale place three color-coded pickups on the ground. Any neighbor can collect one. Big Swing lasts eight seconds, increases the equipped tool’s reach from 2.60 to 4.03 meters and raises drive exit speed by 24 percent, up to the regular speed cap. A direct swing makes a contact pop. While Big Swing is active a rival caught in the arc sits for 0.45 seconds. A player who stands up has 2.5 seconds of protection from another stun, shared across attackers and charged flicks. The energy drink raises running speed by 40 percent for seven seconds. The oven mitt absorbs one blast within twelve seconds. The pads return after 15, 13 and 19 seconds respectively. Yard Sale also retains its property crates.

### The 5 Explosive Payloads
1. **Foil-Wrapped Russet Potato** *(Standard)*: Over-microwaved, jammed with a ticking kitchen timer. Balanced bounce and escalating speed.
2. **Shaken 2-Liter Root Beer**: Fizzing cap acts as a rocket thruster—curves wildly and accelerates mid-flight.
3. **Pressurized Instant Pot**: Heavy arc, deafening steam whistle, massive 2x crater blast radius.
4. **Propane Grill Tank**: Slower flight, explodes on hard wall impact or detonation into a 3-ring secondary fireball chain.
5. **Aunt Linda's Tuna Casserole**: Ceramic dish shatters on a Power-Smack, splitting into 3 mini ticking side-dishes.

## 3. ROSTER, CLIQUES & BROADCAST COMMENTARY

### 12 Playable Suburban Legends (Stats 1–10: Run / Pwr / Crv / Clt)
* **THE GRILL DADS — Special: *Click the Tongs Twice*** (2.5s guaranteed Perfect Crit window + ignites any payload hit into a flaming meteor)
  1. **Greg "Medium Rare" Miller** (6/9/5/7) — Grass-stained white sneakers, cargo shorts, tongs holstered at hip. *Has not sat down at a cookout since the Bush administration.*
  2. **Dale "Lawn Striper" Kowalski** (7/8/6/6) — Wraparound Oakley shades, tucked polo. *Maintains a 1.75-inch Bermuda cut with military-grade hostility.*
  3. **Big Lou "Propane" Vasquez** (4/10/4/9) — Flame-print apron, welding gloves. *Once deflected a rogue Instant Pot back over a two-story colonial.*
* **THE HOA BOARD — Special: *By-Law Enforcement*** (Drops glowing yellow zoning tape across an opponent's area for 3s, shrinking their swing arc 35% and slowing movement)
  4. **Karen "Section 8.4" Vance** (7/6/9/8) — Crisp visor, laser tape-measure, laminated binder. *Can cite an unapproved mailbox color from 120 yards away.*
  5. **Arthur "Deed Restriction" Pendelton** (5/7/8/9) — Sweater vest, khaki slacks, stern clipboard. *Measures grass height daily with stainless steel calipers.*
  6. **Deb "Architectural Review" Chen** (8/6/8/7) — Power-walk visor, twin wrist weights. *Rejected a beige shed three times for being "aggressively taupe."*
* **THE RACKET MOMS — Special: *Extreme Carpool*** (3s hyper-speed lateral blitz + double banana-curve topspin on next swing)
  7. **Tanya "Match Point" Sterling** (9/6/10/6) — Pleated tennis skirt, sweatband, oversized iced tumbler. *Dominated the 2004 County Mixed Doubles and never mentally left the court.*
  8. **Marge "Baseline" O'Malley** (7/8/9/7) — Neon windbreaker, double-strung racquet. *Returns 130 mph potatoes while organizing a PTA bake sale by Bluetooth.*
  9. **Chloe "Dropshot" Morales** (10/5/9/7) — Athleisure hoodie, visor. *Her bunts stop so dead they violate Newton's First Law.*
* **THE CUL-DE-SAC MENACES — Special: *Ding-Dong Ditch*** (Instant 6m blink behind the payload + spawns a sizzling decoy potato that bursts into harmless butter confetti)
  10. **Toby "No Helmet" Mercer** (10/5/7/8) — Backward cap, scraped knees, energy-drink aura. *Banned from three neighborhood pools and one mini-golf franchise.*
  11. **Maya "Fence Hopper" Okafor** (9/7/8/7) — Oversized hoodie, taped baseball bat. *Has never used a front gate in her recorded lifetime.*
  12. **Gramps "Get Off My Lawn" Henderson** (5/9/6/10) — Bathrobe, orthopedic slippers, brass golf driver. *Built the first concrete Wiffle bat in 1978 and refuses to apologize.*

### Broadcast Commentary (300+ Reactive Lines)
Pair **SKIP** (breathless Saturday-afternoon baseball announcer) with **BARBARA** (ice-cold HOA President tallying property damage live). Render via a snappy lower-third TV ticker + punchy Web Audio vocal-cadence stingers (plus an optional throttled Web Speech API toggle in Settings).
* *Example (140 mph Crit):* SKIP: "OH! GREG JUST CLICKED THE TONGS AND LAUNCHED THAT RUSSET THROUGH THE GAZEBO!" / BARBARA: "Remarkable exit velocity, Skip—and that brings the Miller household's outstanding fines to $4,850."
* *Example (Detonation):* SKIP: "SHE WHIFFED THE BUNT! THE INSTANT POT HAS GONE CRITICAL!" / BARBARA: "Reminder to residents: vaporized hedges must be replanted within 14 business days."
* **Post-Match Awards:** Cul-de-Sac MVP, Most HOA Violations, Biggest Crater, Sweet-Spot Menace.

## 4. FOUR MODES & THE 16-ARENA COMPENDIUM

### Mode 1: HOT POTATO (Main Event — 4P FFA or 2v2 Arena — 6 Arenas)
Four neighbors sprint, dive, and bat one ticking thermonuclear payload across a destructible suburban yard. Last player to hit it is *SAFE*; hitting escalates speed and speeds up the fuse until someone misses a timing window or gets bunt-trapped. Every explosion leaves charred craters, shatters fences, and knocks back everyone in range. Includes **HOA Season Mode** (10-block neighborhood circuit, rival cul-de-sac, Block Party Playoffs, and a trophy that is a cheaply spray-painted golden lawn flamingo).
1. **Maple Court Cul-de-Sac.** Seven homes face a circular asphalt bulb with an open street entrance. Driveways connect garages to the street and porch walks connect front doors to the public sidewalk. An invisible circular property line rebounds shots in front of the houses. Parked station wagons pop shots upward and a working lawn sprinkler slows footing on the east lawn.
2. **The Hendersons' Pool Deck:** Glowing cyan above-ground pool in center (splashing slows movement, skipping low shots skims across water), surrounded by bouncy lounge chairs.
3. **Split-Level Backyard:** Raised cedar deck overlooking a lower lawn, featuring two giant **Backyard Trampolines** that rocket low line-drives skyward.
4. **Under-Construction Lot:** Framed 2x4 walls, concrete mixer, and stacked plywood ramps—every detonation blasts away more temporary framing until the yard is an open crater.
5. **Community Tennis Club:** Chain-link cage that traps high-speed ricochets like a pinball machine; automatic ball-hopper fires decoy tennis balls every 20 seconds.
6. **Nighttime Block Party:** Lit by glowing string lights and flaming citronella tiki torches; grazing a tiki torch ignites the potato for a +40% blast radius.

### Mode 2: LAUNCH DAY (Solo Distance & Destruction — Whack-a-Kass on Steroids — 3 Corridors)
Step onto the tee box, read the leaf-blower crosswind arrow, and nail a snappy **3-Beat Swing Meter** (Loft Angle → Power → Foil Sweet-Spot). Crack the pressurized potato over rooftops, then **pilot it mid-air**: hold to flatten spin and glide on BBQ smoke thermals; release to dive-bomb onto bouncing hazards that trigger massive chain explosions! Final Score = **Distance (Yards) × HOA Property Damage ($)**. Spend earned HOA Fine Bounty between runs on absurd upgrades (Extra Foil Layers, Overclocked Microwave Fuse, Rocket-Fizz Core, Aero-Butter Coating).
7. **Oak Ridge Suburbia:** Endless rolling cul-de-sacs lined with **Trampolines** (massive vertical bounce), **Slip-n-Slides** (frictionless speed skip), **Inflatable Pools** (soft bounce + splash), and **Lit Propane Grills** (secondary explosion that blasts the potato 80 yards higher and faster).
8. **Golf Course Estates:** Rolling fairways, water hazards (dive-skip across ponds), zooming **Golf Carts** (direct hit triggers a spinning mega-ricochet), and glass clubhouse skylights.
9. **Main Street Parade Strip:** Smash past strip malls, bounce off **Car-Dealership Inflatable Tube Men** (chaotic upward slingshot), clip passing **Ice Cream Trucks** (mega bonus + jingle explosion), and detonate inside the County Courthouse fountain.

### Mode 3: YARD SALE (4-Player Multi-Ball Chaos — 4 Quad-Courts)
Four adjoining backyards separated by low destructible hedges. Multiple ticking payloads drop simultaneously from passing HOA drones. Drive, bunt or curve payloads into rival yards to blow up their **5 Prized Yard Assets** (Inflatable Flamingo, Prize Hydrangeas, Gazebo, Kiddie Pool, Riding Mower). Last yard with intact property wins! Crates drop **Sprinkler Deluge**, **Jumbo Spud**, **Double Fuse**, and **Leaf-Blower Hurricane**.
10. **Hedge Maze Acres:** Classic 4-quadrant lawns divided by trim hedges that burn away as blasts land.
11. **Patio Furniture Outlet:** Paved concrete lot packed with explosive display grills and rolling umbrella tables.
12. **Trailer Park Tornado:** A wandering mini dust-devil sweeps the center intersection every 15 seconds, pulling live potatoes and spitting them out at random angles.
13. **Country Club Lawn:** Pristine putting greens with sand bunkers (slow footsteps) and marble birdbaths that ricochet shots at razor angles.

### Mode 4: BATTING CAGE BLITZ (Solo 2-Min Score Attack — Crazy Taxi × Home Run Derby — 3 Streets)
Stand in the driveway batter's box while triple pitching machines fire ticking potatoes, shaken sodas, and propane tanks across the street. Chain timed swings to smash moving suburban targets—each hit adds **+2 to +5 seconds** to the clock and cranks your combo multiplier before an unreturned bomb blows up your own garage.
14. **Strip Mall Parking Lot:** Snipe shopping-cart corrals, neon signs, roving security carts, and giant waving tube men.
15. **Little League Diamond #4:** Blast bombs over the scoreboard, shatter the snack-shack roof, and snipe hovering HOA surveillance drones.
16. **Drive-In Theater Lot:** Aim through parked classic sedans to shatter giant bonus targets projected directly onto the 60-foot movie screen.

---

## Match contract

Local players choose their seat, neighbor and unlocked equipment. Empty seats use the selected bot tier. P1 and P2 can share a keyboard. Every eliminated neighbor receives a Property-Value Devaluation. Regulation lasts two minutes with stocks in Hot Potato. Noise-Ordinance Curfew settles stalled matches. Instant rematch reuses the field and roster. HOA Season comprises ten block fixtures, including a rivalry and Block Party Playoffs. A final win earns a golden lawn flamingo.

## Acceptance

Pass the graybox bat/fuse gate before the four-seat Maple Court slice. Run twenty matches before adding the three remaining modes. Exercise a full season, a grill-assisted distance run above 1,500 yards, a high-tier property win and a sustained batting-cage combo. The simulation and the shipped game use the same rules. Report observed results and any missing hardware or audience evidence in the repository.
