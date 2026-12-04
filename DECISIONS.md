# Studio decisions

- The standalone game has its own local Git repository. SWIVEL is a separate product.
- The primary camera faces down the block from the south sideline. Screen-right is world +X and screen-up is world -Z. A stationary batter sends an ordinary return back along the incoming line. Moving or using independent aim chooses the launch direction.
- The first serve travels toward the first human. Every fresh payload gets a distinct arrival beat and a ground ring. The last hitter keeps blast immunity.
- Use cannon-es for the yard and fixed time for match logic. Keep powered returns and cartoon property effects in the game simulation. Retain the graybox as a repeatable practice fixture.
- All assets, effects, type and audio are local. Sound starts on the first user gesture. The Steam copy and trailer plan are local editorial deliverables.

## Playtest changes

The first outdoor build lost the potato behind the enclosure. A seeded ninety-second replay counted nine P1 hits and 3,440 out-of-bounds frames. Continuous contacts fixed tunneling. An early assist then tracked the player after a bank and paused the ball at the bat. Ben called that flight unnatural. Match play now uses a physical reflection with at most four degrees of adjustment at contact. After impact, moving players cannot alter the heading. The charged flick likewise targets a position on release and can miss.

Maple Court has a round asphalt bulb, an open street entrance, seven inward-facing homes and an invisible 16.5-meter property line. Garage driveways, public sidewalks and front-door paths physically meet in the scene. The opening power-ups are placed far enough from spawn to require movement. Big Swing gives 55 percent extra reach, a wider arc and 24 percent extra exit speed on a drive. A direct powered whack seats a rival for 0.45 seconds. Stun protection follows the receiver across attackers for 2.5 seconds after recovery. Energy Drink gives 40 percent more running speed. Oven Mitt absorbs one player blast. The clock runs only during play.

The solo beta used to send nearly every CPU return back to P1. In sixteen matching novice fixtures, there were 45 exchanges from CPU to a different CPU and 779 from CPU to P1 while all four players were in. After route selection and separate coverage assignments, the counts are 699 and 482. Hard CPU overlap fell from 76,014 of 109,733 measured frames to 7 of 70,761. Nine of 258 unsplit payloads still detonated after at most two hits. None of those nine popped before three seconds. Ordinary missed returns can still let the fuse expire.

Three grazing wall-shot fixtures used to follow the perimeter for more than 1.5 laps in three seconds. All three now reached the inner street in 0.42 seconds after two banks. Separate checks cover straight flight after a bank and a fast shot striking a grill. The two available strokes are swing and bunt. Full power arrives in fifteen simulation ticks. A direct tool whack and a returned potato have separate contact events and effects.

Ben saw the potato go in circles again in December 2026. Eighty seeded Maple Court matches showed the cause: a round wall preserves the direction a ball circulates, so an untouched rebound traced a polygon around the court until the fuse ran out. With one human and three CPUs, 5.87 percent of flights lapped the court twice or more and the worst lapped nine times. The second consecutive bank with no touch in between now sends the potato through the centre of the court at its present pace. The turn happens at the wall and nothing steers the flight afterwards. The same audit now measures 0.08 percent and a worst case of two. The series mean moved from 10.17 to 10.83 returns per detonation.

The original whitebox produced a 137 mph return and about 112 ms of contact freeze from the 120 mph fixture. The first twenty completed Maple matches averaged 4.84 returns per detonation with a high of 18. The normal rematch path took 52–71 ms on this desktop. These measurements describe the original gates. The series below measures the current rules and arena.

Early mixed-kit pods gave some tools more appearances than others. The final schedule crosses all twelve characters through every starting position and gives each of the eight tools the same number of appearances. All 300 matches count, including losses and untouched serves. The harness exits nonzero on any failed requirement.

## Measured 300-match series

Maple Court, three stocks, 120-second regulation. Seed ranges and the seat crossover schedule are fixed in the harness. The adjacent test uses 30 matched-equipment team games per boundary. The Overlord sample contains 60 mixed-kit team games and 120 four-player free-for-alls. An appearance means one character slot in a played game. Each twelve-game block gives every character one game per starting position and every tool six appearances. The roster and tool orders are independently shuffled.

- Weekend Dad over New Neighbor — 93.3% (28/30)
- Little League All-Star over Weekend Dad — 76.7% (23/30)
- Block Captain over Little League All-Star — 73.3% (22/30)
- HOA Overlord over Block Captain — 76.7% (23/30)

| Entrant | 2v2 | FFA |
| --- | --- | --- |
| Greg | 65.0% (13/20) | 27.5% (11/40) |
| Dale | 45.0% (9/20) | 30.0% (12/40) |
| Big Lou | 65.0% (13/20) | 35.0% (14/40) |
| Karen | 45.0% (9/20) | 17.5% (7/40) |
| Arthur | 40.0% (8/20) | 27.5% (11/40) |
| Deb | 35.0% (7/20) | 20.0% (8/40) |
| Tanya | 55.0% (11/20) | 32.5% (13/40) |
| Marge | 55.0% (11/20) | 25.0% (10/40) |
| Chloe | 40.0% (8/20) | 27.5% (11/40) |
| Toby | 75.0% (15/20) | 25.0% (10/40) |
| Maya | 40.0% (8/20) | 20.0% (8/40) |
| Gramps | 40.0% (8/20) | 12.5% (5/40) |
| Aluminum Little League Bat | 46.7% (14/30) | 28.3% (17/60) |
| Oversized 90s Tennis Racquet | 50.0% (15/30) | 31.7% (19/60) |
| 12-Inch Cast-Iron Skillet | 53.3% (16/30) | 23.3% (14/60) |
| Titanium Golf Driver | 46.7% (14/30) | 25.0% (15/60) |
| Concrete-Filled Wiffle Bat | 56.7% (17/30) | 23.3% (14/60) |
| Foam Pool Noodle | 43.3% (13/30) | 16.7% (10/60) |
| Rubber Chicken | 53.3% (16/30) | 35.0% (21/60) |
| Barbecue Spatula | 50.0% (15/30) | 16.7% (10/60) |

Completed 300/300 games. Recorded 86371 returns in 7974 detonations, including untouched serves. Mean 10.832 returns per detonation.

- difficulty gate PASS
- teams gate OPEN
- ffa gate OPEN
- rallies gate PASS
