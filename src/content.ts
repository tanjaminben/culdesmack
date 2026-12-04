import type {Arena} from './sim/types'
import a0 from './arenas/hotpotato_maple_court.json'
import a1 from './arenas/hot_pool.json'
import a2 from './arenas/hot_deck.json'
import a3 from './arenas/hot_lot.json'
import a4 from './arenas/hot_tennis.json'
import a5 from './arenas/hot_night.json'
import a6 from './arenas/launch_oak.json'
import a7 from './arenas/launch_golf.json'
import a8 from './arenas/launch_parade.json'
import a9 from './arenas/yard_hedges.json'
import a10 from './arenas/yard_outlet.json'
import a11 from './arenas/yard_trailer.json'
import a12 from './arenas/yard_country.json'
import a13 from './arenas/cage_mall.json'
import a14 from './arenas/cage_diamond.json'
import a15 from './arenas/cage_drivein.json'
export const arenas=[a0,a1,a2,a3,a4,a5,a6,a7,a8,a9,a10,a11,a12,a13,a14,a15] as unknown as Arena[]
export const roster=[
  {
    "name": "Greg “Medium Rare” Miller",
    "first": "Greg",
    "stats": [
      6,
      9,
      5,
      7
    ],
    "look": "Grass-stained white sneakers, cargo shorts, tongs holstered at hip",
    "bio": "Has not sat down at a cookout since the Bush administration."
  },
  {
    "name": "Dale “Lawn Striper” Kowalski",
    "first": "Dale",
    "stats": [
      7,
      8,
      6,
      6
    ],
    "look": "Wraparound Oakley shades, tucked polo",
    "bio": "Maintains a 1.75-inch Bermuda cut with military-grade hostility."
  },
  {
    "name": "Big Lou “Propane” Vasquez",
    "first": "Big Lou",
    "stats": [
      4,
      10,
      4,
      9
    ],
    "look": "Flame-print apron, welding gloves",
    "bio": "Once deflected a rogue Instant Pot back over a two-story colonial."
  },
  {
    "name": "Karen “Section 8.4” Vance",
    "first": "Karen",
    "stats": [
      7,
      6,
      9,
      8
    ],
    "look": "Crisp visor, laser tape-measure, laminated binder",
    "bio": "Can cite an unapproved mailbox color from 120 yards away."
  },
  {
    "name": "Arthur “Deed Restriction” Pendelton",
    "first": "Arthur",
    "stats": [
      5,
      7,
      8,
      9
    ],
    "look": "Sweater vest, khaki slacks, stern clipboard",
    "bio": "Measures grass height daily with stainless steel calipers."
  },
  {
    "name": "Deb “Architectural Review” Chen",
    "first": "Deb",
    "stats": [
      8,
      6,
      8,
      7
    ],
    "look": "Power-walk visor, twin wrist weights",
    "bio": "Rejected a beige shed three times for being \"aggressively taupe.\""
  },
  {
    "name": "Tanya “Match Point” Sterling",
    "first": "Tanya",
    "stats": [
      9,
      6,
      10,
      6
    ],
    "look": "Pleated tennis skirt, sweatband, oversized iced tumbler",
    "bio": "Dominated the 2004 County Mixed Doubles and never mentally left the court."
  },
  {
    "name": "Marge “Baseline” O'Malley",
    "first": "Marge",
    "stats": [
      7,
      8,
      9,
      7
    ],
    "look": "Neon windbreaker, double-strung racquet",
    "bio": "Returns 130 mph potatoes while organizing a PTA bake sale by Bluetooth."
  },
  {
    "name": "Chloe “Dropshot” Morales",
    "first": "Chloe",
    "stats": [
      10,
      5,
      9,
      7
    ],
    "look": "Athleisure hoodie, visor",
    "bio": "Her bunts stop so dead they violate Newton's First Law."
  },
  {
    "name": "Toby “No Helmet” Mercer",
    "first": "Toby",
    "stats": [
      10,
      5,
      7,
      8
    ],
    "look": "Backward cap, scraped knees, energy-drink aura",
    "bio": "Banned from three neighborhood pools and one mini-golf franchise."
  },
  {
    "name": "Maya “Fence Hopper” Okafor",
    "first": "Maya",
    "stats": [
      9,
      7,
      8,
      7
    ],
    "look": "Oversized hoodie, taped baseball bat",
    "bio": "Has never used a front gate in her recorded lifetime."
  },
  {
    "name": "Gramps “Get Off My Lawn” Henderson",
    "first": "Gramps",
    "stats": [
      5,
      9,
      6,
      10
    ],
    "look": "Bathrobe, orthopedic slippers, brass golf driver",
    "bio": "Built the first concrete Wiffle bat in 1978 and refuses to apologize."
  }
]
export const gearNames=['Aluminum Little League Bat','Oversized 90s Tennis Racquet','12-Inch Cast-Iron Skillet','Titanium Golf Driver','Concrete-Filled Wiffle Bat','Foam Pool Noodle','Rubber Chicken','Barbecue Spatula']
export const gearOpen=(id:number,unlocks:number)=>id===2||id>=6||id<unlocks
export const cliques=['The Grill Dads','The HOA Board','The Racket Moms','The Cul-de-Sac Menaces']
export const specials=['Click the Tongs Twice','By-Law Enforcement','Extreme Carpool','Ding-Dong Ditch']
export const modes={hot:'Hot Potato',launch:'Launch Day',yard:'Yard Sale',cage:'Batting Cage Blitz',practice:'Batting Lab'}
export const upgrades=['Extra Foil Layers','Overclocked Microwave Fuse','Rocket-Fizz Core','Aero-Butter Coating']
export const upgradeCost=[120,180,260,210]
