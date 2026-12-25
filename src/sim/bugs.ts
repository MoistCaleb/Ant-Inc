import type { World } from './world';
import { CITY, COUNTRY, STREET } from './config';
import { BERTHS, BUOYS, LANES } from './atlas';
import { CAPITAL } from './country';
import { WAR } from './war';

export type BugKind = 'mower' | 'startup' | 'subscription' | 'van' | 'lobby' | 'kraken' | 'replyall' | 'headhunter' | 'hiddenfee' | 'auditor' | 'fasttrack' | 'identity' | 'consultant' | 'spy' | 'downsizer' | 'redtape' | 'landlord' | 'roach' | 'corner' | 'upward' | 'freelunch' | 'multitasker' | 'automation' | 'papertrail' | 'moonlighter' | 'vested' | 'handcuffs' | 'ratrace' | 'chairman' | 'commuter' | 'jogger' | 'courier' | 'neighbour' | 'gardener' | 'inspector' | 'agency' | 'rush' | 'bus' | 'riot' | 'engine' | 'copter' | 'security' | 'mayor' | 'holiday' | 'rig' | 'convoy' | 'tanks' | 'duster' | 'president' | 'cruise' | 'freighter' | 'hovercraft' | 'jets' | 'blimp' | 'summit' | 'trolley' | 'interns' | 'chairs' | 'lawyers' | 'printer' | 'drone' | 'chute' | 'cow' | 'tourists' | 'tenants' | 'rover' | 'satellite' | 'cheese' | 'whale' | 'roadster' | 'termites' | 'saucer' | 'parcels' | 'anteater';

export interface BugType {
  id: BugKind;
  name: string;
  species: string;
  /** How it fights, for the player. */
  how: string;
  fact: string;
  hp: number;
  /** Damage of one bite, and seconds between bites. */
  bite: number;
  every: number;
  speed: number;
  radius: number;
  sight: number;
  /** How far from home it strays. */
  range: number;
  /** Food in the body, before the colony's size is counted. */
  food: number;
  /** Closest it lives to the nest. */
  from: number;
  /** Lives here instead of the yard. */
  region?: 'kitchen' | 'pantry' | 'street' | 'city' | 'country' | 'earth' | 'campus' | 'moon' | 'space';
  /** In the City: people going about their day, or a team sent to take an address back. */
  city?: 'prey' | 'team' | 'boss';
  /** A human. Runs, tires, hides indoors, and is carried home whole. Brave ones come at you instead. */
  person?: 'runs' | 'brave';
  /** Hits everyone this close to whoever it aims at. */
  splash?: number;
  /** Runs the place. There is only ever one, and it never comes back. */
  boss?: { x: number; y: number };
  /** Only turns up when something goes wrong at a place we have left. Its strength is measured against ours. */
  trouble?: true;
  /** Bugs beaten before the first of these turns up, and how many there are. */
  after: number;
  many: number;
}

const list: BugType[] = [
  {
    id: 'mower', trouble: true, name: 'The Ride-On Mower', species: 'Sent by the Homeowners Association',
    how: 'Mows whatever is in front of it, and does not look down. Come at it from the side or from behind.',
    fact: 'Yellow meadow ants build mounds that can last for decades, as long as nobody mows them.',
    hp: 1, bite: 1, every: 1, speed: 13, radius: 9, sight: 13, range: 999, food: 3000, from: 0, after: Infinity, many: 0,
  },
  {
    id: 'startup', trouble: true, region: 'kitchen', name: 'Founder', species: 'Cockroach, in a gilet',
    how: 'Eats the food and calls it growth. Runs from one pile to the next.',
    fact: 'Cockroaches choose a home as a group. Once enough of them settle in one place, the rest follow.',
    hp: 1, bite: 0, every: 1, speed: 13, radius: 5, sight: 9, range: 999, food: 300, from: 0, after: Infinity, many: 0,
  },
  {
    id: 'subscription', trouble: true, region: 'pantry', name: 'The Subscription', species: 'Pantry moth, premium plan',
    how: 'Out of reach on the wing. It has to come down to eat, and that is when to cancel it.',
    fact: 'The caterpillars of pantry moths can chew their way into sealed plastic bags.',
    hp: 1, bite: 0, every: 1, speed: 20, radius: 9, sight: 9, range: 999, food: 3000, from: 0, after: Infinity, many: 0,
  },
  {
    id: 'van', trouble: true, region: 'street', name: 'The Ice Cream Van', species: 'Four wheels and a tune',
    how: 'Comes to wherever the most staff are, and does not brake. Everything round the wheels goes flat.',
    fact: 'In Britain an ice cream van may only play its chimes for twelve seconds at a time.',
    hp: 1, bite: 8, every: 0.5, speed: 10, radius: 11, sight: 40, range: 130, food: 60000, from: 0, after: Infinity, many: 0, splash: 6,
  },
  {
    id: 'lobby', trouble: true, region: 'country', city: 'prey', name: 'The Lobbyists', species: 'Humans, in a very long car',
    how: 'Always on the way to lunch. Follow the roads and cut one off at a time.',
    fact: 'A hotel in Washington says lobbyists are named after its lobby. The word is older than the story.',
    hp: 1, bite: 0, every: 1, speed: 10, radius: 5, sight: 14, range: 999, food: 300, from: 0, after: Infinity, many: 0,
  },
  {
    id: 'kraken', trouble: true, region: 'earth', city: 'boss', name: 'The Eight-Armed Merger', species: 'Giant octopus, chief negotiator',
    how: 'Slaps the coast with whichever arm is free, then goes under. Hit it while it is up.',
    fact: 'An octopus has about 500 million neurons, and most of them are in its arms.',
    hp: 1, bite: 12, every: 1.6, speed: 7, radius: 12, sight: 40, range: 999, food: 8000, from: 0, after: Infinity, many: 0, splash: 10,
  },
  {
    id: 'replyall', trouble: true, region: 'campus', city: 'prey', name: 'Re: Re: Re: Mug', species: 'Email, to everybody',
    how: 'Goes round and round the corridors, getting longer. Harmless, apart from the morning it takes.',
    fact: 'One reply-all storm at a software company in 1997 sent something like 15 million messages.',
    hp: 1, bite: 0, every: 1, speed: 14, radius: 6, sight: 14, range: 999, food: 220, from: 0, after: Infinity, many: 0,
  },
  {
    id: 'headhunter', name: 'Headhunter', species: 'Ant-eating spider, Zodarion',
    how: 'Bites, backs off, and comes in again.',
    fact: 'Zodarion spiders eat nothing but ants. They strike and retreat before the ant can hit back.',
    hp: 26, bite: 3, every: 2.4, speed: 8.5, radius: 1.8, sight: 13, range: 26, food: 90, from: 58, after: 0, many: 4,
  },
  {
    id: 'hiddenfee', name: 'Hidden Fee', species: 'Antlion larva',
    how: 'Never moves. Waits at the bottom of a pit.',
    fact: 'Antlions dig pits in loose soil and flick sand at ants to knock them down to the jaws at the bottom.',
    hp: 40, bite: 3, every: 2.4, speed: 0, radius: 2.6, sight: 3.6, range: 0, food: 110, from: 62, after: 0, many: 3,
  },
  {
    id: 'auditor', name: 'Auditor', species: 'Ground beetle',
    how: 'Slow and armoured. Untrained workers barely scratch it.',
    fact: 'Ground beetles are heavily armoured night hunters, with hard wing cases that shield the whole back.',
    hp: 110, bite: 4, every: 2.2, speed: 6, radius: 2.8, sight: 12, range: 30, food: 320, from: 95, after: 1, many: 3,
  },
  {
    id: 'fasttrack', name: 'Fast Track', species: 'Tiger beetle',
    how: 'Blistering dashes with pauses in between. Hit it while it is stopped.',
    fact: 'Tiger beetles run so fast that they go blind, and have to keep stopping to find their prey again.',
    hp: 60, bite: 3, every: 1.2, speed: 30, radius: 2, sight: 22, range: 44, food: 200, from: 80, after: 3, many: 2,
  },
  {
    id: 'identity', name: 'Identity Thief', species: 'Assassin bug, Acanthaspis petax',
    how: 'Wears the ants it eats. Every victim makes it tougher.',
    fact: 'Young assassin bugs pile dead ants on their backs. Jumping spiders attack the ones without a pile about ten times as often.',
    hp: 80, bite: 3, every: 2.6, speed: 4.5, radius: 2.2, sight: 11, range: 28, food: 260, from: 85, after: 6, many: 2,
  },
  {
    id: 'consultant', name: 'Consultant', species: 'Alcon blue caterpillar',
    how: 'Harmless, until it reaches the nest and eats a share of the food. Guards let it past: it smells like family.',
    fact: 'It smells so much like an ant larva that ants carry it home and feed it mouth to mouth, ahead of their own young.',
    hp: 70, bite: 0, every: 9, speed: 2.6, radius: 1.8, sight: 0, range: 999, food: 420, from: 90, after: 10, many: 1,
  },
  {
    id: 'spy', name: 'Corporate Spy', species: 'Ant-mimicking spider, Cosmophasis',
    how: 'Looks and smells like staff. Nobody notices until it bites.',
    fact: 'This jumping spider wears the scent of the green tree ants it robs, and takes larvae straight from their jaws.',
    hp: 55, bite: 3, every: 3.4, speed: 7.5, radius: 1.5, sight: 14, range: 60, food: 300, from: 60, after: 15, many: 2,
  },
  {
    id: 'downsizer', name: 'Downsizer', species: 'Ant-decapitating fly, Pseudacteon',
    how: 'Hovers out of reach and dives. Hit it when it lands, or use acid.',
    fact: 'Its larva grows inside the head of a fire ant until the head falls off. One fly can stop hundreds of ants from foraging.',
    hp: 45, bite: 3, every: 3, speed: 12, radius: 1.6, sight: 18, range: 40, food: 260, from: 75, after: 20, many: 2,
  },
  {
    id: 'redtape', name: 'Red Tape', species: 'Centipede',
    how: 'Long, quick and bites constantly. Bring soldiers.',
    fact: 'Centipedes hunt with a pair of front legs that have become venomous claws.',
    hp: 480, bite: 5, every: 0.8, speed: 9, radius: 3.2, sight: 16, range: 40, food: 1000, from: 150, after: 26, many: 2,
  },
  {
    id: 'landlord', name: 'The Landlord', species: 'Wolf spider',
    how: 'Owns the patio. Collects rent in ants.',
    fact: 'Wolf spiders build no web. They run their prey down, helped by some of the best eyesight of any spider.',
    hp: 34000, bite: 14, every: 0.28, speed: 8, radius: 7.5, sight: 24, range: 34, food: 2500, from: 0, after: Infinity, many: 0, boss: { x: 0, y: -248 },
  },
  {
    id: 'roach', region: 'kitchen', name: 'Middle Manager', species: 'German cockroach',
    how: 'Harms nobody. Finds the nearest food and eats it all. Stop it before the pile is gone.',
    fact: 'German cockroaches live almost entirely in buildings, alongside people. They hardly ever survive out in the wild.',
    hp: 2600, bite: 0, every: 9, speed: 15, radius: 4, sight: 9, range: 999, food: 130, from: 120, after: 0, many: 3,
  },
  {
    id: 'corner', region: 'kitchen', name: 'Corner Office', species: 'American house spider',
    how: 'Never leaves its web. Anyone who walks in stays in.',
    fact: 'House spiders spin tangled webs in corners. Any that catch nothing are abandoned, and the spider tries somewhere else.',
    hp: 4200, bite: 9, every: 0.7, speed: 0, radius: 5, sight: 9, range: 0, food: 190, from: 90, after: 0, many: 3,
  },
  {
    id: 'upward', region: 'kitchen', name: 'Upward Mobility', species: 'Jumping spider',
    how: 'Stalks, then leaps. Hit it between jumps.',
    fact: 'Jumping spiders have no big jumping muscles. They straighten their back legs by pumping fluid into them.',
    hp: 3200, bite: 8, every: 0.6, speed: 36, radius: 3, sight: 26, range: 60, food: 170, from: 100, after: 2, many: 3,
  },
  {
    id: 'freelunch', region: 'kitchen', name: 'Free Lunch', species: 'Ant bait station',
    how: 'Not a bug. It smells wonderful, and anyone who goes near takes some. Have it dismantled.',
    fact: 'The poison in ant bait works slowly on purpose, so that workers have time to share it mouth to mouth at home.',
    hp: 5200, bite: 40, every: 0.5, speed: 0, radius: 4.5, sight: 13, range: 0, food: 60, from: 95, after: 5, many: 2,
  },
  {
    id: 'multitasker', region: 'kitchen', name: 'Multitasker', species: 'House centipede',
    how: 'Fifteen pairs of legs and a different ant in each. Bring everyone.',
    fact: 'House centipedes lasso prey with their legs, and can hold on to several victims while eating another.',
    hp: 15000, bite: 9, every: 0.22, speed: 17, radius: 5, sight: 22, range: 70, food: 420, from: 170, after: 9, many: 2,
  },
  {
    id: 'automation', region: 'kitchen', name: 'Automation', species: 'Robot vacuum',
    how: 'Cleans in straight lines and takes staff, trails and all. The front is the dangerous end.',
    fact: 'Early robot vacuums did not map the room at all. They bumped into things, turned, and tried again.',
    hp: 90000, bite: 1, every: 1, speed: 15, radius: 11, sight: 13, range: 999, food: 3000, from: 0, after: Infinity, many: 0, boss: { x: 262, y: -120 },
  },
  {
    id: 'papertrail', region: 'pantry', name: 'Paper Trail', species: 'Silverfish',
    how: 'Came for the glue in the boxes and stayed for our food. Stop it before it finishes a pile.',
    fact: 'Silverfish live on starch. They scrape the paste out of book bindings and from behind wallpaper.',
    hp: 9000, bite: 0, every: 9, speed: 24, radius: 4, sight: 9, range: 999, food: 420, from: 90, after: 0, many: 3,
  },
  {
    id: 'moonlighter', region: 'pantry', name: 'Moonlighter', species: 'Indian meal moth',
    how: 'Flutters from pile to pile leaving hungry children behind. Get it while it sits.',
    fact: 'The adult moths do not eat your flour. Their caterpillars do that, and leave silk all over it.',
    hp: 7000, bite: 0, every: 9, speed: 28, radius: 3.5, sight: 9, range: 999, food: 380, from: 100, after: 2, many: 2,
  },
  {
    id: 'vested', region: 'pantry', name: 'Vested Interest', species: 'Grain weevil',
    how: 'Slow, thick-skinned and always in the way.',
    fact: 'A mother grain weevil chews a hole in a kernel, lays one egg inside and seals it up. The child eats its way out.',
    hp: 26000, bite: 9, every: 0.5, speed: 11, radius: 4, sight: 18, range: 50, food: 700, from: 90, after: 3, many: 3,
  },
  {
    id: 'handcuffs', region: 'pantry', name: 'Golden Handcuffs', species: 'Mousetrap',
    how: 'Generous cheese, sudden terms. It needs a moment to reset, so go in numbers.',
    fact: 'The wooden snap trap was patented in the 1890s and has hardly changed since.',
    hp: 22000, bite: 60, every: 1.1, speed: 0, radius: 6.5, sight: 14, range: 0, food: 260, from: 80, after: 0, many: 3,
  },
  {
    id: 'ratrace', region: 'pantry', name: 'Rat Race', species: 'House mouse',
    how: 'Fast, warm and enormous. Grow first.',
    fact: 'A house mouse can squeeze through a gap about as wide as a pencil.',
    hp: 60000, bite: 12, every: 0.28, speed: 30, radius: 8, sight: 26, range: 90, food: 1600, from: 130, after: 8, many: 2,
  },
  {
    id: 'chairman', region: 'pantry', name: 'The Chairman', species: 'Domestic cat',
    how: 'Sleeps on the job. Everyone in while its eyes are closed, and hold on when they open.',
    fact: 'Cats sleep for around half the day or more, mostly in short naps they can wake from in a moment.',
    hp: 800000, bite: 14, every: 0.16, speed: 21, radius: 15, sight: 40, range: 95, food: 9000, from: 0, after: Infinity, many: 0, boss: { x: 105, y: -140 },
  },
  {
    id: 'commuter', region: 'street', person: 'runs', name: 'Commuter', species: 'Human, in a hurry',
    how: 'Looks at a small bright rectangle, not at you. Runs badly in those shoes.',
    fact: 'One study put a human at about 125,000 calories. A mammoth is worth 3.6 million, but those are hard to find near a bus stop.',
    hp: 5200, bite: 0, every: 9, speed: 8, radius: 2.2, sight: 15, range: 999, food: 2600, from: 0, after: 0, many: 6,
  },
  {
    id: 'jogger', region: 'street', person: 'runs', name: 'Jogger', species: 'Human, by choice',
    how: 'Already running when you get there. Cut it off, do not chase it.',
    fact: 'Humans sweat better than almost any other animal, so they can keep running in heat that stops a horse.',
    hp: 6500, bite: 0, every: 9, speed: 13, radius: 2.2, sight: 20, range: 999, food: 3400, from: 0, after: 3, many: 3,
  },
  {
    id: 'courier', region: 'street', person: 'runs', name: 'Courier', species: 'Human, with a parcel',
    how: 'Goes to every single door, so you know where it will be.',
    fact: 'The word "courier" comes from the Latin for "to run".',
    hp: 5600, bite: 0, every: 9, speed: 10, radius: 2.2, sight: 14, range: 999, food: 4400, from: 0, after: 8, many: 2,
  },
  {
    id: 'neighbour', region: 'street', person: 'brave', name: 'Concerned Neighbour', species: 'Human, in a dressing gown',
    how: 'Has a slipper and knows how to use it. Get round behind.',
    fact: 'Insects feel a slipper coming: tiny hairs on their bodies pick up the moving air.',
    hp: 26000, bite: 9, every: 0.8, speed: 9, radius: 2.4, sight: 26, range: 70, food: 5200, from: 0, after: 6, many: 2, splash: 3,
  },
  {
    id: 'gardener', region: 'street', person: 'brave', name: 'Hose Pipe Harold', species: 'Human, retired',
    how: 'Washes away anybody who cannot float.',
    fact: 'Water beads on an ant instead of soaking in, so a wet ant is mostly just annoyed.',
    hp: 34000, bite: 7, every: 0.5, speed: 6, radius: 2.4, sight: 30, range: 60, food: 6500, from: 0, after: 14, many: 2, splash: 5,
  },
  {
    id: 'inspector', region: 'street', person: 'brave', name: 'Inspector', species: 'Human, licensed',
    how: 'Boiler suit, tank, clipboard. The soap sinks any raft, so go in fast.',
    fact: 'Soap breaks the skin on water. A raft of fire ants that shrugs off a flood sinks in seconds once there is soap in it.',
    hp: 70000, bite: 8, every: 0.4, speed: 9, radius: 2.4, sight: 28, range: 90, food: 11000, from: 0, after: 30, many: 2, splash: 6,
  },
  {
    id: 'agency', region: 'street', name: 'The Agency', species: 'Pest control van',
    how: 'Six wheels of opinion. It sprays from the roof, all the way round, and has to stop to refill.',
    fact: 'People have fought ants with poison for a century. There are still something like 20 quadrillion of us.',
    hp: 2400000, bite: 9, every: 0.3, speed: 11, radius: 14, sight: 42, range: 130, food: 60000, from: 0, after: Infinity, many: 0, splash: 7, boss: { x: -190, y: -112 },
  },
  {
    id: 'rush', region: 'city', city: 'prey', name: 'Rush Hour', species: 'Humans, a crowd of them',
    how: 'Walks into you while looking at its phones. All of them.',
    fact: 'People in a packed crowd start to flow like a liquid, with waves running through it. Ants with somewhere to be hardly ever jam.',
    hp: 60000, bite: 0, every: 9, speed: 7, radius: 4, sight: 14, range: 999, food: 60, from: 0, after: 0, many: 6,
  },
  {
    id: 'bus', region: 'city', city: 'prey', name: 'The Number 9', species: 'Bus, full',
    how: 'Never stops. Not even at stops. Surround it.',
    fact: 'All the ants on Earth together hold more carbon than all the wild birds and mammals put together. They would need a lot of buses.',
    hp: 240000, bite: 0, every: 9, speed: 15, radius: 6, sight: 14, range: 999, food: 260, from: 0, after: 4, many: 3,
  },
  {
    id: 'riot', region: 'city', city: 'team', name: 'Riot Squad', species: 'City police',
    how: 'Shields in front. They hold a door until somebody moves them. Take Police HQ and they stop coming.',
    fact: 'Turtle ants use their flat heads as shields. One soldier can plug the front door with her face.',
    hp: 500000, bite: 7, every: 0.6, speed: 13, radius: 6, sight: 20, range: 999, food: 180, from: 0, after: Infinity, many: 0, splash: 5,
  },
  {
    id: 'engine', region: 'city', city: 'team', name: 'Fire Engine', species: 'City fire service',
    how: 'Hoses everybody off the walls. Rafts laugh at it. Take the fire station and it stays parked.',
    fact: 'Fire ants under water link up so tightly that the whole raft traps air, and even the ones at the bottom can breathe.',
    hp: 650000, bite: 8, every: 0.4, speed: 19, radius: 7, sight: 26, range: 999, food: 180, from: 0, after: Infinity, many: 0, splash: 8,
  },
  {
    id: 'copter', region: 'city', city: 'team', name: 'Traffic Copter', species: 'Channel 6, live',
    how: 'Sprays from above and drops low to film it. Bite it when it comes down. Take Channel 6 to ground it.',
    fact: 'Ants fly too, once. Young queens and males leave the nest on wings, often every nest in town on the same afternoon.',
    hp: 380000, bite: 7, every: 0.7, speed: 30, radius: 6, sight: 24, range: 999, food: 120, from: 0, after: Infinity, many: 0, splash: 6,
  },
  {
    id: 'security', region: 'city', city: 'team', name: 'Hired Security', species: 'Humans, by the hour',
    how: 'City Hall pays them once nobody else will come. Same shields, less conviction.',
    fact: 'Some trees hire ants. Bullhorn acacias give them rooms and food, and the ants bite anything that touches the tree.',
    hp: 200000, bite: 5, every: 0.7, speed: 12, radius: 6, sight: 20, range: 999, food: 160, from: 0, after: Infinity, many: 0, splash: 5,
  },
  {
    id: 'mayor', region: 'city', city: 'boss', name: 'The Mayor', species: 'Human, elected, on a crane',
    how: 'A very large boot on a very tall crane. It circles City Hall and stamps on anything with six legs. Everyone at once, from every side.',
    fact: 'In a big colony nobody gives orders. The queen lays eggs, and the work sorts itself out from millions of small meetings.',
    hp: 9000000, bite: 15, every: 1.8, speed: 8, radius: 13, sight: 40, range: 999, food: 4000, from: 0, after: Infinity, many: 0, splash: 12, boss: { x: 0, y: -200 },
  },
  {
    id: 'holiday', region: 'country', city: 'prey', name: 'The Family Holiday', species: 'Humans, in a house on wheels',
    how: 'Nobody has spoken since the last petrol station. They will be glad of the company.',
    fact: 'Some ants go on holiday too. When their food moves, army ants pack up the queen and the young and march after it at night.',
    hp: 90000, bite: 0, every: 9, speed: 11, radius: 4, sight: 14, range: 999, food: 90, from: 0, after: 0, many: 5,
  },
  {
    id: 'rig', region: 'country', city: 'prey', name: 'Big Rig', species: 'Lorry, eighteen wheels',
    how: 'Forty tonnes of snacks, no brakes to speak of. Bring everybody.',
    fact: 'Leafcutter ants run lorries of their own. On a good trail thousands an hour come home, each under a piece of leaf.',
    hp: 300000, bite: 0, every: 9, speed: 15, radius: 5, sight: 14, range: 999, food: 300, from: 0, after: 3, many: 3,
  },
  {
    id: 'convoy', region: 'country', city: 'team', name: 'National Guard', species: 'Humans, weekends only',
    how: 'Trucks from the capital. They park outside a city of ours until it changes its mind.',
    fact: 'In big-headed ants, only the soldiers have the big heads. The rest of the colony does everything else.',
    hp: 600000, bite: 7, every: 0.6, speed: 15, radius: 5, sight: 20, range: 999, food: 200, from: 0, after: Infinity, many: 0, splash: 5,
  },
  {
    id: 'tanks', region: 'country', city: 'team', name: 'Tank Column', species: 'Army, the human kind',
    how: 'Slow and thick. One bang clears a car park. Take Fort Enormous and they run out of tanks.',
    fact: 'There are army ants on two sides of the world, and neither has a base. They camp in a new spot, made of themselves.',
    hp: 900000, bite: 10, every: 1.5, speed: 10, radius: 5, sight: 26, range: 999, food: 240, from: 0, after: Infinity, many: 0, splash: 8,
  },
  {
    id: 'duster', region: 'country', city: 'team', name: 'Crop Duster', species: 'Biplane, with opinions',
    how: 'Sprays from high up, then swoops low to check its work. That is when you jump. Take Area Fifty-Something to ground it.',
    fact: 'Some ants glide. Knock a turtle ant off a branch and it steers back to its own tree trunk in the air.',
    hp: 420000, bite: 7, every: 0.7, speed: 34, radius: 5, sight: 24, range: 999, food: 140, from: 0, after: Infinity, many: 0, splash: 6,
  },
  {
    id: 'president', region: 'country', city: 'boss', name: 'The Big White House', species: 'House, with tracks fitted',
    how: 'The President is inside and will not come out. It rolls round the capital and stamps VETO on anything with six legs.',
    fact: 'An ant colony has no president. When rock ants choose a new home, scouts vote with their feet, and the place with enough feet in it wins.',
    hp: 10000000, bite: 16, every: 1.7, speed: 7, radius: 12, sight: 40, range: 999, food: 6000, from: 0, after: Infinity, many: 0, splash: 12, boss: { x: COUNTRY.capital.x, y: COUNTRY.capital.y + COUNTRY.ring },
  },
  {
    id: 'cruise', region: 'earth', city: 'prey', name: 'The Cruise', species: 'Humans, four thousand, all inclusive',
    how: 'Nineteen decks and one buffet. It goes round in circles until somebody boards it.',
    fact: 'Some ants can swim. One that lives in the mangroves of Australia nests in mud that the tide covers, and paddles across the pools.',
    hp: 200000, bite: 0, every: 9, speed: 8, radius: 5, sight: 14, range: 999, food: 90, from: 0, after: 0, many: 5,
  },
  {
    id: 'freighter', region: 'earth', city: 'prey', name: 'Container Ship', species: 'Ship, four hundred metres',
    how: 'Everything anybody ever ordered is on it. Slow, and it cannot turn round.',
    fact: 'Ants travel the world as cargo. Fire ants and Argentine ants both reached new continents hidden in freight.',
    hp: 500000, bite: 0, every: 9, speed: 7, radius: 6, sight: 14, range: 999, food: 260, from: 0, after: 3, many: 4,
  },
  {
    id: 'hovercraft', region: 'earth', city: 'team', name: 'Peacekeepers', species: 'Humans, blue hats, hovercraft',
    how: 'They go over land and sea alike, and keep the peace at you until you leave.',
    fact: 'Neighbouring colonies of Australian meat ants settle their borders by standing tall at each other. Hardly anybody gets hurt.',
    hp: 900000, bite: 8, every: 0.7, speed: 17, radius: 5, sight: 22, range: 999, food: 200, from: 0, after: Infinity, many: 0, splash: 6,
  },
  {
    id: 'jets', region: 'earth', city: 'team', name: 'Fighter Jets', species: 'Humans, very fast, not sure why',
    how: 'Loud, quick, and always low on fuel. Get them when they come down. Own all of Europe and they are grounded.',
    fact: 'In most ants only young queens and males have wings. After her one flight the queen breaks hers off for good.',
    hp: 700000, bite: 9, every: 1, speed: 42, radius: 5, sight: 24, range: 999, food: 160, from: 0, after: Infinity, many: 0, splash: 6,
  },
  {
    id: 'blimp', region: 'earth', city: 'team', name: 'The Big Can', species: 'Blimp, full of ant spray',
    how: 'Slow as a cloud, and it leaks on everybody. Jump when it sinks. Own all of Asia and nobody is left to blow it up.',
    fact: 'Ants have no lungs. Air comes in through a row of small holes along the sides of the body.',
    hp: 1200000, bite: 9, every: 0.8, speed: 11, radius: 6, sight: 26, range: 999, food: 240, from: 0, after: Infinity, many: 0, splash: 9,
  },
  {
    id: 'summit', region: 'earth', city: 'boss', name: 'The Emergency Summit', species: 'Every leader left, one icebreaker',
    how: 'It goes up and down the coast of Ant-arctica, still in session, and brings the gavel down on anything with six legs.',
    fact: 'Antarctica is the only continent with no native ants.',
    hp: 26000000, bite: 17, every: 1.7, speed: 7, radius: 12, sight: 40, range: 999, food: 8000, from: 0, after: Infinity, many: 0, splash: 12, boss: { x: BERTHS[3][0], y: BERTHS[3][1] },
  },
  {
    id: 'trolley', region: 'campus', city: 'prey', name: 'The Tea Trolley', species: 'Human, with an urn',
    how: 'Goes round all day with one biscuit left on it. Worth having for the urn.',
    fact: 'Many ants keep herds of aphids and drink the sweet honeydew that comes out of them. It is the nearest thing they have to a tea round.',
    hp: 500000, bite: 0, every: 9, speed: 9, radius: 5, sight: 14, range: 999, food: 90, from: 0, after: 0, many: 5,
  },
  {
    id: 'interns', region: 'campus', city: 'prey', name: 'The Interns', species: 'Humans, unpaid, lost',
    how: 'They were told to wait here. That was in March.',
    fact: 'Young ants mostly start with jobs inside the nest, such as minding the eggs. The dangerous work outdoors is left to the oldest.',
    hp: 900000, bite: 0, every: 9, speed: 11, radius: 6, sight: 16, range: 999, food: 220, from: 0, after: 3, many: 4,
  },
  {
    id: 'chairs', region: 'campus', city: 'team', name: 'Old Management', species: 'Humans, on swivel chairs',
    how: 'They charge down the corridors with brooms. Good on carpet, poor at corners.',
    fact: 'One small woodland ant, Myrmecina graminicola, gets away downhill by curling up and rolling.',
    hp: 1100000, bite: 9, every: 0.7, speed: 20, radius: 6, sight: 22, range: 999, food: 180, from: 0, after: Infinity, many: 0, splash: 6,
  },
  {
    id: 'lawyers', region: 'campus', city: 'team', name: 'The Legal Team', species: 'Humans, in one large briefcase',
    how: 'They serve papers on a department until it gives in. Take over Legal and they have nowhere to sit.',
    fact: 'Ant colonies settle arguments too. When workers of some species lay eggs without permission, the others find them and eat them.',
    hp: 1500000, bite: 9, every: 0.8, speed: 14, radius: 7, sight: 22, range: 999, food: 220, from: 0, after: Infinity, many: 0, splash: 7,
  },
  {
    id: 'printer', region: 'campus', city: 'team', name: 'The Photocopier', species: 'Machine, jammed since 1998',
    how: 'Fires paper in every direction and asks for toner. Take over the Print Room and somebody finds the plug.',
    fact: 'Weaver ants mark their ground with thousands of small spots, and can tell their own colony\'s from a stranger\'s.',
    hp: 1800000, bite: 10, every: 0.5, speed: 12, radius: 7, sight: 26, range: 999, food: 240, from: 0, after: Infinity, many: 0, splash: 7,
  },
  {
    id: 'drone', region: 'campus', city: 'team', name: 'The Productivity Drone', species: 'Machine, watching',
    how: 'Hovers over your shoulder and counts how often you blink. Bite it when it drops down to look. Take over IT to unplug it.',
    fact: 'A male ant is called a drone. He has wings, no father, and one job.',
    hp: 900000, bite: 8, every: 0.6, speed: 32, radius: 6, sight: 24, range: 999, food: 160, from: 0, after: Infinity, many: 0, splash: 6,
  },
  {
    id: 'chute', region: 'campus', city: 'boss', name: 'The Golden Parachute', species: 'Human, the last boss',
    how: 'Floats over the launch pad dropping filing cabinets, and drifts low now and then. With a parachute course, staff can pull him down and keep him there.',
    fact: 'Queen ants are the ones who arrive by air. Most land once, break off their own wings and never fly again.',
    hp: 28000000, bite: 18, every: 1.8, speed: 8, radius: 12, sight: 40, range: 999, food: 8000, from: 0, after: Infinity, many: 0, splash: 12, boss: { x: 0, y: -200 },
  },
  {
    id: 'cow', region: 'moon', city: 'prey', name: 'The Cow', species: 'Cow, went over once, came back',
    how: 'She jumped over it, and then she thought, why not. Full of milk and regret.',
    fact: 'Some ants keep aphids the way farmers keep cows. They guard the herd, move it to better leaves and stroke it for a drop of honeydew.',
    hp: 2000000, bite: 0, every: 9, speed: 10, radius: 5, sight: 14, range: 999, food: 160, from: 0, after: 0, many: 4,
  },
  {
    id: 'tourists', region: 'moon', city: 'prey', name: 'Space Tourists', species: 'Humans, very rich, one buggy',
    how: 'They paid to get away from it all. They were in the air when it all changed hands, and nobody has told them.',
    fact: 'When a colony outgrows its nest, many ants send scouts to look at new homes. They move only when enough scouts agree on one.',
    hp: 3200000, bite: 0, every: 9, speed: 13, radius: 6, sight: 16, range: 999, food: 320, from: 0, after: 3, many: 3,
  },
  {
    id: 'tenants', region: 'moon', city: 'team', name: 'The Old Tenants', species: 'Tardigrades, impossible to hurry',
    how: 'They amble up to a crater and lean on it. Very hard to hurt, very easy to catch.',
    fact: 'Dried-out tardigrades really were on a lander that crashed on the Moon in 2019. Nobody knows how they got on.',
    hp: 2600000, bite: 9, every: 1.1, speed: 9, radius: 7, sight: 20, range: 999, food: 260, from: 0, after: Infinity, many: 0, splash: 7,
  },
  {
    id: 'rover', region: 'moon', city: 'team', name: 'The Rover', species: 'Machine, still collecting samples',
    how: 'It has one job, and today you are the sample. Take over Parking, Long Stay and you will find the keys.',
    fact: 'Desert ants count their steps. Put on stilts, they walk straight past their own front door.',
    hp: 2200000, bite: 10, every: 0.7, speed: 19, radius: 6, sight: 24, range: 999, food: 240, from: 0, after: Infinity, many: 0, splash: 6,
  },
  {
    id: 'satellite', region: 'moon', city: 'team', name: 'The Dead Satellite', species: 'Machine, out of warranty',
    how: 'Comes down off its orbit, sweeps the ground with a dish and goes back up. Bite it when it dips. Take over the Old Dish to hang up on it.',
    fact: 'Ants talk by smell. One colony uses a dozen or more scents, each with a meaning of its own.',
    hp: 1700000, bite: 9, every: 0.6, speed: 30, radius: 6, sight: 24, range: 999, food: 220, from: 0, after: Infinity, many: 0, splash: 6,
  },
  {
    id: 'cheese', region: 'moon', city: 'boss', name: 'The Big Cheese', species: 'Cheese mite, the size of a church',
    how: 'Tunnels from crater to crater and comes up underneath people. Half the time nobody can get at it. Staff with their ears to the ground can dig it out and keep it out.',
    fact: 'Cheese mites are real. Some cheeses, such as Mimolette, are aged with live mites, which chew tiny holes in the rind.',
    hp: 28000000, bite: 20, every: 1.7, speed: 12, radius: 12, sight: 40, range: 999, food: 9000, from: 0, after: Infinity, many: 0, splash: 13, boss: { x: 0, y: -120 },
  },
  {
    id: 'whale', region: 'space', city: 'prey', name: 'The Space Whale', species: 'Whale, nobody asked',
    how: 'Drifts between worlds, singing. Enormous, gentle, and mostly food.',
    fact: 'Ants sing a little too. Many species rub a scraper on their waist against a file on their belly, and the others feel it.',
    hp: 2600000, bite: 0, every: 9, speed: 9, radius: 7, sight: 16, range: 999, food: 200, from: 0, after: 0, many: 3,
  },
  {
    id: 'roadster', region: 'space', city: 'prey', name: 'The Billionaire', species: 'Human, one car, no garage',
    how: 'Put his car in space, then himself in the car. Has been meaning to turn round.',
    fact: 'Ants have no idea who the richest ant is. Food goes from mouth to mouth until everybody has had some.',
    hp: 3600000, bite: 0, every: 9, speed: 17, radius: 5, sight: 16, range: 999, food: 380, from: 0, after: 3, many: 3,
  },
  {
    id: 'termites', region: 'space', city: 'team', name: 'Mound & Sons', species: 'Termites, family firm',
    how: 'They have been building since before there were ants, and they mention it. Slow, tough, and they never stop coming.',
    fact: 'Termites are not ants. They are cockroaches that took up building, and ants have been raiding them for millions of years.',
    hp: 3200000, bite: 10, every: 1, speed: 11, radius: 7, sight: 22, range: 999, food: 280, from: 0, after: Infinity, many: 0, splash: 7,
  },
  {
    id: 'saucer', region: 'space', city: 'team', name: 'The Visitors', species: 'Little green men, on holiday',
    how: 'Hovers over a world and beams bits of it up. Bite it when it dips. Take over Europa and you will have their towels.',
    fact: 'There really are green ants. In Australia people eat them, and they taste of lime.',
    hp: 2200000, bite: 9, every: 0.6, speed: 32, radius: 6, sight: 24, range: 999, food: 240, from: 0, after: Infinity, many: 0, splash: 6,
  },
  {
    id: 'parcels', region: 'space', city: 'team', name: 'The Other Delivery Company', species: 'Drones, next day or sooner',
    how: 'Leaves a card saying you were out, on a world you were standing on. Take over Ceres to close the warehouse.',
    fact: 'Leafcutters run deliveries as a relay. One ant drops a leaf on the trail, and another picks it up and carries on.',
    hp: 2000000, bite: 10, every: 0.7, speed: 26, radius: 6, sight: 24, range: 999, food: 240, from: 0, after: Infinity, many: 0, splash: 6,
  },
  {
    id: 'anteater', region: 'space', city: 'boss', name: 'The Great Anteater', species: 'Anteater, larger than some planets',
    how: 'Has one mouthful of everybody, steps out into the dark to digest it, and comes back feeling better. Give it something it cannot swallow.',
    fact: 'A real giant anteater stops at a nest for about a minute, eats a hundred or so ants, and leaves before they can get organised.',
    hp: 30000000, bite: 22, every: 1.8, speed: 13, radius: 12, sight: 42, range: 999, food: 9000, from: 0, after: Infinity, many: 0, splash: 13, boss: { x: 0, y: -120 },
  },
];
export const BUGS = Object.fromEntries(list.map((t) => [t.id, t])) as Record<BugKind, BugType>;

export interface Bug {
  id: number;
  type: BugType;
  x: number;
  y: number;
  px: number;
  py: number;
  h: number;
  hx: number;
  hy: number;
  hp: number;
  max: number;
  clock: number;
  goal: number;
  /** Seconds since something last hurt it. */
  calm: number;
  /** False while it passes for one of ours. */
  seen: boolean;
  /** Ants it has eaten. */
  meals: number;
  /** Height off the ground. */
  lift: number;
  /** Naps, for those who take them. */
  clock2: number;
  asleep: boolean;
  /** Seconds of panic left, and breath left to run with, from 1 to 0. */
  scared: number;
  puff: number;
  /** In the country: the place it is at, or left last, and the one it is driving to. */
  node: number;
  next: number;
}

const RESPAWN = 45;

/** Predators. They hold territories, eat ants, and turn into food when they lose. */
export class Bugs {
  readonly list: Bug[] = [];
  /** Total beaten, and whether the boss is gone for good. */
  kills = 0;
  eaten = 0;
  evicted = false;
  /** People who got indoors in time. */
  escaped = 0;
  private waiting: { kind: BugKind; at: number }[] = [];
  /** Kinds that have moved in so far. */
  readonly met = new Set<BugKind>();
  /** Called when a consultant gets in. */
  onFee?: () => void;
  private nextId = 1;
  private tick = 0;

  constructor(private readonly world: World) {}

  /** New kinds move in as word gets round. */
  private recruit(): void {
    for (const t of list) {
      if ((t.region ?? 'yard') !== this.world.region || this.kills < t.after || this.met.has(t.id)) continue;
      this.met.add(t.id);
      for (let n = 0; n < t.many; n++) this.settle(t.id);
    }
  }

  /** Finds a new bug somewhere to live, away from every nest of ours. */
  private settle(kind: BugKind): void {
    const w = this.world;
    const t = BUGS[kind];
    if (w.country) {
      this.dispatch(kind, 0, 0, Math.floor(w.random() * CAPITAL));
      return;
    }
    if (w.earth) {
      const k = Math.floor(w.random() * BUOYS.length);
      const b = this.add(t, BUOYS[k][0], BUOYS[k][1], 1);
      b.node = b.next = k;
      return;
    }
    if (w.moon || w.space) {
      const a = w.random() * Math.PI * 2;
      const b = this.add(t, Math.cos(a) * 290, Math.sin(a) * 225, 1);
      this.roam(b);
      return;
    }
    if (t.city) {
      // In from the next district, along a street.
      const side = w.random() < 0.5 ? CITY.avenues[0] : CITY.avenues[CITY.avenues.length - 1];
      this.reroute(this.add(t, side, CITY.streets[Math.floor(w.random() * CITY.streets.length)], 1));
      return;
    }
    if (t.person) {
      // Out of a front door, or along the pavement from the next street.
      const door = STREET.doors[Math.floor(w.random() * STREET.doors.length)];
      const side = w.random() < 0.5 ? w.place.west + 3 : w.place.east - 3;
      const inside = w.random() < 0.5;
      const b = inside ? this.add(t, door[0], door[1], 1) : this.add(t, side, STREET.walks[w.random() < 0.5 ? 0 : 1], 1);
      this.sendOff(b);
      return;
    }
    for (let n = 0; n < 60; n++) {
      const a = w.random() * Math.PI * 2;
      const d = t.from + w.random() ** 1.5 * (w.half - t.from - 12);
      const x = Math.cos(a) * d;
      const y = Math.sin(a) * d;
      if (!w.clear(x, y, t.radius + 2) || w.bases.some((b, i) => i > 0 && Math.hypot(b.x - x, b.y - y) < 55)) continue;
      if (this.list.some((b) => Math.hypot(b.x - x, b.y - y) < 34)) continue;
      // Nobody appears out of thin air on ground we know: a bug walks in from the edge, and a pit is dug where no ant is looking.
      const seen = w.isKnown(x, y);
      if (seen && !t.speed && w.anyoneNear(x, y, 60)) continue;
      const b = this.add(t, x, y, 1 + d / 260);
      if (seen && t.speed) {
        for (let r = w.half * 1.4; r > d; r -= 6) {
          if (!w.clear(Math.cos(a) * r, Math.sin(a) * r, t.radius + 2)) continue;
          b.x = b.px = Math.cos(a) * r;
          b.y = b.py = Math.sin(a) * r;
          break;
        }
      }
      return;
    }
    this.waiting.push({ kind, at: w.time + 10 });
  }

  private add(type: BugType, x: number, y: number, tough: number): Bug {
    const hp = type.hp * tough;
    const b: Bug = { id: this.nextId++, type, x, y, px: x, py: y, hx: x, hy: y, h: this.world.random() * 6.28, hp, max: hp, clock: 0, goal: this.world.country ? -1 : 0, calm: 99, seen: type.id !== 'spy', meals: 0, lift: 0, clock2: 0, asleep: false, scared: 0, puff: 1, node: CAPITAL, next: -1 };
    this.list.push(b);
    return b;
  }

  /** Somewhere else on the Moon, between the craters. */
  private roam(b: Bug): void {
    const w = this.world;
    const far = b.type.city === 'boss' ? 0.5 : 0.92;
    for (let k = 0; k < 40; k++) {
      b.hx = (w.random() * 2 - 1) * w.place.east * far;
      b.hy = (w.random() * 2 - 1) * w.place.south * far;
      if (Math.hypot(b.hx, b.hy) > 34 && w.clear(b.hx, b.hy, b.type.radius)) return;
    }
  }
  /** Any corner in the City will do, as long as it is a different one. */
  private reroute(b: Bug): void {
    const w = this.world;
    const near = b.type.city === 'boss';
    b.hx = near ? CITY.avenues[3 + Math.floor(w.random() * 2)] : CITY.avenues[Math.floor(w.random() * CITY.avenues.length)];
    b.hy = near ? CITY.streets[2 + Math.floor(w.random() * 3)] : CITY.streets[Math.floor(w.random() * CITY.streets.length)];
  }
  /** What a full crowd of ours takes off somebody in a second. */
  private get might(): number {
    const t = this.world.traits;
    return t.size * t.sting * (40 * WAR.soldierBite * t.power * (t.snap ? 1.8 : 1) + 50 * t.mob * t.grip);
  }
  /** Trouble: so many of them, as strong as we have become, with only a share of the work left to do. */
  harass(kind: BugKind, many: number, left: number): void {
    const w = this.world;
    const t = BUGS[kind];
    const n = Math.max(1, Math.ceil(many * left - 1e-6));
    const hp = this.might * (many > 1 ? 14 : 150);
    for (let k = 0; k < n; k++) {
      let [x, y] = [0, 0];
      let node = CAPITAL;
      if (w.country) {
        node = 1 + Math.floor(w.random() * (w.country.nodes.length - 1));
        [x, y] = [w.country.nodes[node].x, w.country.nodes[node].y + COUNTRY.ring];
      } else if (w.earth) [x, y] = BERTHS[3];
      else if (w.campus) [x, y] = [CITY.avenues[k % CITY.avenues.length], CITY.streets[(k * 2 + 1) % CITY.streets.length]];
      else for (let tries = 0; tries < 80; tries++) {
        const a = w.random() * Math.PI * 2;
        const d = 60 + w.random() * 50;
        [x, y] = [Math.cos(a) * d, Math.max(w.place.north + 20, Math.sin(a) * d)];
        if (w.clear(x, y, t.radius + 1) && (w.banks?.near(x, y) ?? 99) > t.radius + 1) break;
      }
      const b = this.add(t, x, y, hp);
      b.node = node;
      if (w.campus) this.reroute(b);
      if (many === 1) b.hp = Math.max(0.02, left) * b.max;
    }
  }
  /** Share of the trouble still about. */
  bother(kind: BugKind, many: number): number {
    let sum = 0;
    for (const b of this.list) if (b.type.id === kind && b.hp > 0) sum += b.hp / b.max;
    return sum / many;
  }
  /** City Hall sends somebody. */
  dispatch(kind: BugKind, x: number, y: number, node = CAPITAL): void {
    const t = BUGS[kind];
    const { country } = this.world;
    if (country) [x, y] = [country.nodes[node].x, country.nodes[node].y + COUNTRY.ring];
    const b = this.add(t, x, y, t.city === 'team' ? 1 + (this.world.city?.taken ?? 0) * 0.04 : 1);
    b.goal = -1;
    b.node = node;
    this.met.add(kind);
  }
  /** Along the streets, turning only at corners. True on arrival. */
  private drive(b: Bug, x: number, y: number, pace: number): boolean {
    const near = (lines: readonly number[], v: number) => lines.reduce((p, q) => (Math.abs(q - v) < Math.abs(p - v) ? q : p));
    let [tx, ty] = [x, y];
    if (Math.abs(b.y - y) > 0.5) {
      // The shortest way round. Setting off makes the same choice better, so nobody dithers in the middle of a block.
      const way = (v: number) => Math.abs(v - b.x) * 1.01 + Math.abs(v - x);
      const avenue = CITY.avenues.reduce((p, q) => (way(q) < way(p) ? q : p));
      const corner = Math.abs(b.x - near(CITY.avenues, b.x)) < 0.5 ? near(CITY.avenues, b.x) : avenue;
      [tx, ty] = Math.abs(b.x - corner) < 0.5 ? [b.x, y] : [corner, near(CITY.streets, b.y)];
    }
    const d = Math.hypot(tx - b.x, ty - b.y);
    if (d > 0.01) {
      const want = Math.atan2(ty - b.y, tx - b.x);
      const off = Math.atan2(Math.sin(want - b.h), Math.cos(want - b.h));
      b.h += Math.max(-0.12, Math.min(0.12, off));
      const step = Math.min(d, pace * Math.max(0.15, Math.cos(off)));
      b.x += ((tx - b.x) / d) * step;
      b.y += ((ty - b.y) / d) * step;
    }
    return Math.hypot(x - b.x, y - b.y) < 0.6;
  }
  /** Round a city on the ring road, off at the right turning, then straight to the next one. True once it is going round the right city. */
  private follow(b: Bug, to: number, pace: number): boolean {
    const country = this.world.country!;
    const { ring } = COUNTRY;
    const [fx, fy] = [b.x, b.y];
    if (b.next < 0) {
      if (b.node === to) return true;
      const at = country.nodes[b.node];
      const next = country.turning(b.node, to);
      const off = country.nodes[next];
      const out = Math.atan2(off.y - at.y, off.x - at.x);
      const now = Math.atan2(b.y - at.y, b.x - at.x);
      const left = Math.atan2(Math.sin(out - now), Math.cos(out - now));
      const turn = pace / ring;
      if (Math.abs(left) <= turn) b.next = next;
      const a = Math.abs(left) <= turn ? out : now + Math.sign(left) * turn;
      b.x = at.x + Math.cos(a) * ring;
      b.y = at.y + Math.sin(a) * ring;
    } else {
      const at = country.nodes[b.next];
      const d = Math.hypot(at.x - b.x, at.y - b.y);
      const step = Math.min(pace, Math.max(0, d - ring));
      b.x += ((at.x - b.x) / d) * step;
      b.y += ((at.y - b.y) / d) * step;
      if (d - step <= ring + 1e-6) [b.node, b.next] = [b.next, -1];
    }
    if (Math.hypot(b.x - fx, b.y - fy) > 1e-6) {
      const want = Math.atan2(b.y - fy, b.x - fx);
      b.h += Math.max(-0.15, Math.min(0.15, Math.atan2(Math.sin(want - b.h), Math.cos(want - b.h))));
    }
    return false;
  }
  /** Straight there, turning as it goes. True on arrival. */
  private sail(b: Bug, x: number, y: number, pace: number): boolean {
    const d = Math.hypot(x - b.x, y - b.y);
    if (d > 0.01) {
      const want = Math.atan2(y - b.y, x - b.x);
      b.h += Math.max(-0.07, Math.min(0.07, Math.atan2(Math.sin(want - b.h), Math.cos(want - b.h))));
      b.x += ((x - b.x) / d) * Math.min(d, pace);
      b.y += ((y - b.y) / d) * Math.min(d, pace);
    }
    return d < 1;
  }
  /** Like sailing, but round whatever is in the way. */
  private glide(b: Bug, x: number, y: number, pace: number): boolean {
    let [tx, ty] = [x, y];
    const d = Math.hypot(x - b.x, y - b.y);
    if (b.type.city !== 'boss' && d > 1) {
      const [ux, uy] = [(x - b.x) / d, (y - b.y) / d];
      for (const a of this.world.city!.list) {
        const keep = this.world.city!.radius + 8;
        const along = (a.x - b.x) * ux + (a.y - b.y) * uy;
        const off = (a.x - b.x) * uy - (a.y - b.y) * ux;
        if (along <= 0 || along > Math.min(d, 40) || Math.abs(off) >= keep) continue;
        const side = off > 0 ? -1 : 1;
        [tx, ty] = [a.x + uy * side * (keep + 3), a.y - ux * side * (keep + 3)];
        break;
      }
    }
    this.sail(b, tx, ty, pace);
    return d < 1.5;
  }
  /** Soaks or stamps on whoever is closest, and everybody round them. */
  private strikeOut(b: Bug): void {
    const w = this.world;
    const t = b.type;
    const prey = this.target.get(b.id) ?? -1;
    if (b.clock < t.every || prey < 0 || prey >= w.count || !w.exposed(prey)) return;
    const [x, y] = [w.x[prey], w.y[prey]];
    if (Math.hypot(x - b.x, y - b.y) > t.sight) return;
    b.clock = 0;
    const spiky = t.id === 'anteater' && w.traits.thorns;
    const bite = t.id === 'engine' && w.traits.raft ? 0 : spiky ? t.bite / 2 : t.bite;
    if (spiky) b.hp = Math.max(1, b.hp - b.max * 0.003);
    w.effect(t.city === 'boss' || t.id === 'tanks' || t.id === 'riot' || t.id === 'security' || t.id === 'chairs' || t.id === 'lawyers' || t.id === 'tenants' || t.id === 'rover' || t.id === 'termites' ? 'stomp' : 'spray', x, y);
    if (t.city === 'boss') Object.assign(w.city!.boot, { x, y, at: w.time });
    if (!bite) return;
    const was = w.lost;
    for (let i = 0; i < w.count; i++) if (w.exposed(i) && Math.hypot(w.x[i] - x, w.y[i] - y) < t.splash!) w.hurtAnt(i, i === prey ? bite : bite * 0.4);
    this.eaten += w.lost - was;
  }
  private stepCity(b: Bug, dt: number): void {
    const w = this.world;
    const t = b.type;
    const city = w.city!;
    const pace = t.speed * dt * (b.calm < 0.5 ? 0.3 : 1);
    if (t.city !== 'team') {
      if (w.earth) {
        if (t.city === 'boss') {
          // Up the coast and down again, one berth at a time.
          if (b.next < 0 || this.sail(b, BERTHS[b.next][0], BERTHS[b.next][1], pace)) {
            const at = b.next < 0 ? 3 : b.next;
            b.next = Math.max(0, Math.min(BERTHS.length - 1, at + (w.random() < 0.5 ? -1 : 1)));
          }
        } else if (this.sail(b, BUOYS[b.next][0], BUOYS[b.next][1], pace)) {
          const on = LANES.filter((l) => l.includes(b.next)).map(([p, q]) => (p === b.next ? q : p));
          const fresh = on.filter((k) => k !== b.node);
          const go = fresh.length ? fresh : on;
          b.node = b.next;
          b.next = go[Math.floor(w.random() * go.length)];
        }
      } else if (w.country) {
        // The Big White House never goes far. Everybody else is on their way across the country.
        if (b.goal < 0 || this.follow(b, b.goal, pace)) {
          const around = t.city !== 'boss' ? [...w.country.nodes.keys()] : b.node === CAPITAL ? w.country.neighbours(CAPITAL) : [CAPITAL];
          b.goal = around[Math.floor(w.random() * around.length)];
        }
      } else if (w.moon || w.space) {
        if (this.glide(b, b.hx, b.hy, pace)) this.roam(b);
      } else if (this.drive(b, b.hx, b.hy, pace)) this.reroute(b);
      // Under the floor half the time, until somebody listens.
      if (t.id === 'cheese') b.lift += ((!w.traits.squeak && w.time % 16 < 8 ? -16 : 0) - b.lift) * Math.min(1, dt * 1.6);
      if (t.id === 'kraken') b.lift += ((w.time % 19 < 6 ? -16 : 0) - b.lift) * Math.min(1, dt * 1.6);
      // Has a mouthful, steps back out into the dark to digest it, and comes back better. Unless it was all spikes.
      if (t.id === 'anteater') {
        const out = !w.traits.thorns && w.time % 40 > 26;
        b.lift += ((out ? 45 : 0) - b.lift) * Math.min(1, dt * 1.5);
        if (out) b.hp = Math.min(b.max, b.hp + b.max * 0.004 * dt);
      }
      // Up there out of reach half the time, until somebody learns to jump.
      if (t.id === 'chute') b.lift += ((!w.traits.glide && w.time % 14 < 7 ? 18 : 0.5) - b.lift) * Math.min(1, dt * 1.4);
      if (t.city === 'boss') {
        if (b.lift > -4 && (t.id !== 'anteater' || b.lift < 4)) this.strikeOut(b);
      }
      else if (b.calm < 0.5) {
        if (!b.scared) w.effect('scream', b.x, b.y);
        b.scared = 4;
      }
      b.scared = Math.max(0, b.scared - dt);
      return;
    }
    let a = city.list[b.goal];
    if (!a || a.state !== 'ours' || (w.earth && !a.threat && w.earth.cold(a.y))) {
      a = city.prize(b.x, b.y)!;
      b.goal = a ? a.id : -1;
    }
    this.strikeOut(b);
    if (!a) return;
    // Helicopters take the short way, and come down low now and then.
    let there: boolean;
    if (t.id === 'copter' || t.id === 'duster' || t.id === 'jets' || t.id === 'blimp' || t.id === 'drone' || t.id === 'satellite' || t.id === 'saucer' || t.id === 'parcels') {
      const [dx, dy] = [a.dx - b.x, a.dy + (w.country || w.earth || w.moon || w.space ? 4 : 12) - b.y];
      const d = Math.hypot(dx, dy);
      there = d < 3;
      if (!there) {
        const want = Math.atan2(dy, dx);
        b.h += Math.max(-2 * dt, Math.min(2 * dt, Math.atan2(Math.sin(want - b.h), Math.cos(want - b.h))));
        b.x += (dx / d) * Math.min(d, t.speed * dt);
        b.y += (dy / d) * Math.min(d, t.speed * dt);
      }
      const high = there ? ((w.time + b.id * 3) % 12 < 5 ? 11 : 0.4) : a.tall + 14;
      b.lift += (Math.max(high, there ? 0 : 24) - b.lift) * Math.min(1, dt * 1.6);
    } else if (w.earth) there = this.sail(b, a.dx, a.dy + 4, pace);
    else if (w.country) there = this.follow(b, a.id, pace);
    else if (w.moon || w.space) there = this.glide(b, a.x + (b.id % 3) * 8 - 8, a.y + city.radius + 9, pace);
    else there = this.drive(b, a.x + (b.id % 3) * 7 - 7, a.y + 40, pace);
    if (there) city.press(a, dt);
  }

  /** Gives a person somewhere to be. */
  private sendOff(b: Bug): void {
    const w = this.world;
    const doors = b.type.id === 'courier' || w.random() < 0.4;
    const d = STREET.doors[Math.floor(w.random() * STREET.doors.length)];
    [b.hx, b.hy] = doors ? [d[0], d[1]] : [w.random() < 0.5 ? w.place.west + 3 : w.place.east - 3, STREET.walks[w.random() < 0.5 ? 0 : 1]];
  }
  /** Somebody is suddenly on foot: a driver who gave up on a car, or a human we dropped. */
  bail(x: number, y: number, kind: BugKind = 'commuter'): void {
    const b = this.add(BUGS[kind], x, y, 1);
    b.scared = 6;
    this.sendOff(b);
  }
  /** Somebody worth setting out for: any human on ground we know, nearer ones more often. */
  lead(from: { x: number; y: number }): Bug | undefined {
    const w = this.world;
    let best: Bug | undefined;
    let bestAt = Infinity;
    for (const b of this.list) {
      if (!b.type.person || b.hp <= 0 || !w.isKnown(b.x, b.y)) continue;
      const at = (Math.hypot(b.x - from.x, b.y - from.y) + 30) * (0.4 + w.random());
      if (at < bestAt) [best, bestAt] = [b, at];
    }
    return best;
  }
  /** The nearest human to a point that hunters would go for. */
  quarry(x: number, y: number, range: number): Bug | undefined {
    let best: Bug | undefined;
    let bestD = range * range;
    for (const b of this.list) {
      if (!(b.type.person || b.type.city) || b.hp <= 0 || Math.abs(b.lift) > 0.8) continue;
      const d = (b.x - x) ** 2 + (b.y - y) ** 2;
      if (d < bestD) [best, bestD] = [b, d];
    }
    return best;
  }

  /** Whoever runs this place turns up. */
  openBoss(): void {
    const t = list.find((k) => k.boss && (k.region ?? 'yard') === this.world.region);
    if (!t?.boss || this.evicted || this.list.some((b) => b.type === t)) return;
    this.add(t, t.boss.x, t.boss.y, 1);
  }
  /** How far along beating the boss is, from 0 to 100. */
  get bossDown(): number {
    const b = this.list.find((k) => k.type.boss);
    return this.evicted ? 100 : b ? Math.floor((1 - b.hp / b.max) * 100) : 0;
  }

  /** The closest thing to a place that bites, on ground we know. */
  threat(x: number, y: number): Bug | undefined {
    let best: Bug | undefined;
    let bestD = Infinity;
    for (const b of this.list) {
      if (!b.type.bite || !b.seen || b.hp <= 0 || !this.world.isKnown(b.x, b.y)) continue;
      const d = Math.hypot(b.x - x, b.y - y);
      if (d < bestD) [best, bestD] = [b, d];
    }
    return best;
  }
  /** Whoever is leaning on an address of ours, the closest if there are several. */
  besieger(id: number, x: number, y: number): Bug | undefined {
    let best: Bug | undefined;
    let bestD = Infinity;
    for (const b of this.list) {
      if (b.type.city !== 'team' || b.goal !== id || b.hp <= 0) continue;
      const d = Math.hypot(b.x - x, b.y - y);
      if (d < bestD) [best, bestD] = [b, d];
    }
    return best;
  }

  /** The closest bug to a point that ants can see. */
  near(x: number, y: number, range: number, busy = false): Bug | undefined {
    let best: Bug | undefined;
    let bestD = range;
    for (const b of this.list) {
      // Guards wave these two through.
      if (!b.seen || b.type.id === 'consultant') continue;
      // Dinner can wait while something of ours is under attack.
      if (busy && !b.type.bite) continue;
      const d = Math.hypot(b.x - x, b.y - y) - b.type.radius;
      if (d < bestD) [best, bestD] = [b, d];
    }
    return best;
  }

  blast(x: number, y: number): void {
    for (const b of this.list)
      if (Math.hypot(b.x - x, b.y - y) < b.type.radius + WAR.gooRadius) b.hp -= WAR.gooBite;
  }

  step(dt: number): void {
    const w = this.world;
    this.tick++;
    this.recruit();
    for (let i = this.waiting.length - 1; i >= 0; i--)
      if (w.time >= this.waiting[i].at) this.settle(this.waiting.splice(i, 1)[0].kind);
    for (let i = this.list.length - 1; i >= 0; i--) {
      const b = this.list[i];
      if (b.hp <= 0) {
        this.list.splice(i, 1);
        this.kills++;
        if (!b.type.person) w.effect('dead', b.x, b.y);
        if (b.type.trouble) {
          if (w.city) w.scoop(b.x, b.y, b.type.food);
          else w.addBody(b.x, b.y, Math.round(b.type.food * (2.5 + w.count / 120)));
          continue;
        }
        if (b.type.city) {
          w.scoop(b.x, b.y, b.type.food);
          if (b.type.city === 'team' && w.city) w.city.repelled++;
        }
        if (b.type.boss) this.evicted = true;
        if (b.type.boss && !b.type.city) {
          // The body is dealt with below.
        } else if (b.type.person) {
          this.replace(b);
          w.effect('caught', b.x, b.y);
          w.carryOff(b, b.type.food * w.traits.carry * w.traits.neck);
          continue;
        } else if (b.type.city) {
          if (b.type.city === 'prey') this.replace(b);
          continue;
        } else this.waiting.push({ kind: b.type.id, at: w.time + RESPAWN });
        // The body feeds a big colony for a while, and a small one for longer.
        w.addBody(b.x, b.y, Math.round(b.type.food * (b.max / b.type.hp) * (2.5 + w.count / 120)));
        continue;
      }
      this.stepBug(b, dt, (this.tick + b.id) % 3 === 0);
    }
  }

  /** Somebody else will be along. Drivers were never on the list. */
  private replace(b: Bug): void {
    const { id, many } = b.type;
    const coming = this.list.filter((k) => k.type.id === id && k !== b).length + this.waiting.filter((k) => k.kind === id).length;
    if (coming < many) this.waiting.push({ kind: id, at: this.world.time + (b.type.person === 'brave' ? 30 : 8) + this.world.random() * 14 });
  }

  private target = new Map<number, number>();

  private stepBug(b: Bug, dt: number, look: boolean): void {
    const w = this.world;
    const t = b.type;
    b.px = b.x;
    b.py = b.y;
    b.clock += dt;
    b.calm += dt;
    const reach = t.radius + 1.4 + (w.region === 'street' ? 1 : 0);
    if (look) {
      let best = -1;
      let bestD = t.sight ** 2;
      let hurt = 0;
      const { traits } = w;
      const acid = traits.acid ? reach + 3.5 : reach;
      // Out of jaw range, though not always out of acid range.
      const flying = Math.abs(b.lift) > 0.8;
      const ignored = !b.seen || t.id === 'consultant';
      const armour = t.id === 'auditor' && traits.mob === 1 ? 0.5 : 1;
      for (let i = 0; i < w.count; i++) {
        const dx = w.x[i] - b.x;
        const dy = w.y[i] - b.y;
        const d = dx * dx + dy * dy;
        if (d >= bestD && d > acid * acid) continue;
        if (!w.exposed(i)) continue;
        if (d < bestD) [best, bestD] = [i, d];
        const soldier = w.isSoldier(i);
        if (flying && !(soldier && traits.acid)) continue;
        if (ignored && w.strike !== b) continue;
        if (d < reach * reach || (soldier && d < acid * acid)) hurt += soldier ? WAR.soldierBite * traits.power * (traits.snap ? 1.8 : 1) : w.striking(i) || t.person || t.city ? traits.mob * armour * traits.grip : WAR.workerBite * armour;
      }
      this.target.set(b.id, best);
      if (hurt) {
        // Only so many jaws fit around one bug, so even an army needs a few seconds.
        b.hp -= Math.min(hurt * traits.size * traits.sting * dt * 3, (b.max / 6) * dt * 3);
        b.calm = 0;
        b.seen = true;
      }
    }
    if (b.calm > 8) b.hp = Math.min(b.max, b.hp + b.max * 0.04 * dt);
    if (t.id === 'consultant') {
      this.stepConsultant(b, dt);
      return;
    }
    if (t.id === 'automation' || t.id === 'mower') {
      this.stepVacuum(b, dt);
      return;
    }
    if (t.id === 'chairman') {
      // Awake for a while, then asleep where it stands.
      b.asleep = b.clock2 > 16;
      b.clock2 = (b.clock2 + dt) % 26;
      if (b.asleep) return;
    }
    if (t.id === 'roach' || t.id === 'papertrail' || t.id === 'moonlighter' || t.id === 'startup' || t.id === 'subscription') {
      const to = w.graze(b.x, b.y, 45 * dt);
      const pace = t.speed * (traitsSlow(w, b) ? 0.4 : 1) * (to?.eating ? 0 : 1);
      if (t.id === 'moonlighter' || t.id === 'subscription') b.lift += ((to?.eating ? 0.2 : t.id === 'subscription' ? 9 : 5) - b.lift) * Math.min(1, dt * 3);
      this.move(b, to ? Math.atan2(to.y - b.y, to.x - b.x) + Math.sin(w.time * 3 + b.id) * 0.3 : b.h + 0.5, pace * dt, 6 * dt);
      return;
    }
    if (t.city) {
      this.stepCity(b, dt);
      return;
    }
    if (t.person === 'runs') {
      this.stepPerson(b, dt);
      return;
    }
    if (t.id === 'spy' && b.calm > 12 && b.clock > 12) b.seen = false;
    const prey = this.target.get(b.id) ?? -1;
    let want = b.h;
    let turn = 3.5;
    let pace = t.speed * (traitsSlow(w, b) ? 0.55 : 1);
    if (prey >= 0 && prey < w.count && w.exposed(prey)) {
      const dx = w.x[prey] - b.x;
      const dy = w.y[prey] - b.y;
      const d = Math.hypot(dx, dy);
      want = w.aim(b.x, b.y, w.x[prey], w.y[prey]);
      // Hoses and sprays have some reach.
      if (d < reach + (t.splash && t.id !== 'neighbour' ? 11 : 0)) {
        pace *= 0.1;
        if (b.clock > t.every) {
          b.clock = 0;
          const before = w.health[prey];
          if (t.splash) {
            // Rafts ride out clean water. Soap is another matter.
            const [x, y] = [w.x[prey], w.y[prey]];
            const bite = t.id === 'gardener' && w.traits.raft ? 0 : t.id === 'inspector' && w.traits.raft ? t.bite * 0.7 : t.bite;
            w.effect(t.id === 'neighbour' ? 'stomp' : 'spray', x, y);
            for (let i = 0; i < w.count; i++) if (i !== prey && bite && w.exposed(i) && Math.hypot(w.x[i] - x, w.y[i] - y) < t.splash) w.hurtAnt(i, bite * 0.35);
            w.hurtAnt(prey, bite);
          } else w.hurtAnt(prey, t.bite);
          b.seen = true;
          if (before > 0 && w.health[prey] <= 0) {
            this.eaten++;
            b.meals++;
            if (t.id === 'identity' && b.meals <= 12) {
              b.max += t.hp * 0.12;
              b.hp = Math.min(b.max, b.hp + t.hp * 0.2);
            }
          }
        }
      }
      // Bite, then back away until ready to bite again.
      if (t.id === 'headhunter' && b.clock < t.every * 0.55 && d < 7) {
        want += Math.PI;
        pace = t.speed * 0.8;
        turn = 12;
      }
    } else {
      if (w.random() < dt * 0.5) b.goal = w.random() * Math.PI * 2;
      want = b.goal;
      if (Math.hypot(b.hx - b.x, b.hy - b.y) < t.range * 1.2) pace *= 0.35;
    }
    if (t.id === 'fasttrack') {
      // Runs blind, stops to look, runs again.
      const beat = (w.time + b.id * 0.7) % 2.1;
      if (beat > 0.6) {
        pace = 0;
        turn = 9;
      } else turn = 0.8;
    }
    if (t.id === 'upward') {
      // Sits still to aim, then clears everybody's heads.
      const beat = (w.time + b.id * 0.7) % 2.2;
      if (beat > 0.55) {
        pace = 0;
        turn = 7;
        b.lift = 0;
      } else {
        turn = 0.5;
        b.lift = Math.sin((beat / 0.55) * Math.PI) * 5;
      }
    }
    if (t.id === 'downsizer') {
      const diving = b.clock > t.every * 0.8 && prey >= 0;
      const down = diving || b.clock < 0.9;
      b.lift += ((down ? 0.2 : 4) - b.lift) * Math.min(1, dt * 5);
    }
    const home = Math.hypot(b.hx - b.x, b.hy - b.y);
    if (home > t.range || (Math.hypot(b.x, b.y) < 40 && !t.person)) want = w.aim(b.x, b.y, b.hx, b.hy);
    if (!t.speed) {
      if (t.id === 'hiddenfee') b.h += 0.4 * dt;
      return;
    }
    this.move(b, want, pace * dt, turn * dt);
  }

  private move(b: Bug, want: number, pace: number, turn: number): void {
    const m = this.world.walk(b.x, b.y, b.h, want, pace, turn, b.type.id === 'downsizer');
    b.x = m.x;
    b.y = m.y;
    b.h = m.h;
  }

  /** Walks where it was going until it sees us. Then it runs, puffs, and makes for the nearest front door. */
  private stepPerson(b: Bug, dt: number): void {
    const w = this.world;
    const t = b.type;
    const near = this.target.get(b.id) ?? -1;
    const spotted = near >= 0 && near < w.count && Math.hypot(w.x[near] - b.x, w.y[near] - b.y) < t.sight;
    if (spotted || b.calm < 0.5) {
      if (!b.scared) w.effect('scream', b.x, b.y);
      b.scared = 5;
      // Nothing travels faster than bad news.
      if (!w.traits.propaganda && this.tick % 10 === 0)
        for (const o of this.list) if (o.type.person === 'runs' && !o.scared && Math.hypot(o.x - b.x, o.y - b.y) < 34) o.scared = 3;
    }
    b.scared = Math.max(0, b.scared - dt);
    let pace = t.speed * 0.6;
    let want = Math.atan2(b.hy - b.y, b.hx - b.x);
    if (b.scared) {
      b.puff = Math.max(0, b.puff - dt / (t.id === 'jogger' ? 9 : 5));
      pace = t.speed * (b.puff > 0 ? 1.6 : 0.55);
      if (!b.puff && w.random() < dt * 0.4) b.puff = 0.5;
      let best = Infinity;
      for (const [x, y] of STREET.doors) {
        const d = Math.hypot(x - b.x, y - b.y);
        if (d < best) [best, want] = [d, Math.atan2(y - b.y, x - b.x)];
      }
      if (spotted) {
        // Away from whoever is closest, but not for long: the door is that way.
        const away = Math.atan2(b.y - w.y[near], b.x - w.x[near]);
        want = Math.atan2(Math.sin(want) + Math.sin(away) * 0.9, Math.cos(want) + Math.cos(away) * 0.9);
      }
    } else b.puff = Math.min(1, b.puff + dt * 0.15);
    // Heavy, with several of us round each leg.
    if (traitsSlow(w, b)) pace *= 0.35;
    this.move(b, want, pace * dt, 6 * dt);
    const safe = b.scared && STREET.doors.some(([x, y]) => Math.hypot(x - b.x, y - b.y) < 6);
    if (!safe && Math.hypot(b.hx - b.x, b.hy - b.y) > 6) return;
    if (safe) this.escaped++;
    this.list.splice(this.list.indexOf(b), 1);
    this.replace(b);
  }

  /** Straight on until something is in the way, then a new direction. Whatever is in front goes up the pipe. */
  private stepVacuum(b: Bug, dt: number): void {
    const w = this.world;
    const r = b.type.radius;
    const free = (h: number, d: number) => {
      const x = b.x + Math.cos(h) * d;
      const y = b.y + Math.sin(h) * d;
      // It has learnt not to drive into the hole.
      return w.clear(x, y, r - 3) && (w.banks?.near(x, y) ?? 99) > r - 2 && (Math.hypot(x, y) > 30 || Math.hypot(x, y) > Math.hypot(b.x, b.y));
    };
    if (b.clock > 1) {
      b.clock = 0;
      if (!free(b.h, 5)) for (let k = 0; k < 24; k++) {
        b.goal = w.random() * Math.PI * 2;
        if (free(b.goal, 22)) break;
      }
      else b.goal = b.h;
    }
    const off = Math.atan2(Math.sin(b.goal - b.h), Math.cos(b.goal - b.h));
    b.h += Math.max(-1.6 * dt, Math.min(1.6 * dt, off));
    if (Math.abs(off) < 0.1 && free(b.h, 3)) {
      const pace = b.type.speed * (traitsSlow(w, b) ? 0.35 : 1) * dt;
      b.x += Math.cos(b.h) * pace;
      b.y += Math.sin(b.h) * pace;
    }
    if (this.tick % 5) return;
    w.mop(b.x, b.y, r);
    for (let i = 0; i < w.count; i++) {
      const dx = w.x[i] - b.x;
      const dy = w.y[i] - b.y;
      const d = Math.hypot(dx, dy);
      if (d > r + 1 || !w.exposed(i) || (dx * Math.cos(b.h) + dy * Math.sin(b.h)) / (d || 1) < 0.45 || w.random() > 0.09) continue;
      w.hurtAnt(i, 1e6);
      this.eaten++;
    }
  }

  /** Strolls to the nest, helps itself, and leaves as a butterfly. */
  private stepConsultant(b: Bug, dt: number): void {
    this.move(b, this.world.aim(b.x, b.y, 0, 0) + Math.sin(this.world.time * 0.7) * 0.4, b.type.speed * dt, 3 * dt);
    if (Math.hypot(b.x, b.y) > 3) return;
    this.onFee?.();
    this.list.splice(this.list.indexOf(b), 1);
    this.waiting.push({ kind: b.type.id, at: this.world.time + RESPAWN * 2 });
  }
}

/** Mobbed bugs are held by the legs. */
const traitsSlow = (w: World, b: Bug) => w.traits.mob > 1 && b.calm < 0.5;
