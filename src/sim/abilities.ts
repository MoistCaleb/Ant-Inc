/** Everything the colony can evolve. Each one is a real ant trait. Data only: effects live in Colony.applyTraits. */

export type RankId = 'jaws' | 'stride' | 'queen' | 'dig' | 'antennae' | 'soldier' | 'size' | 'neck' | 'scaffold' | 'honeydew' | 'freight' | 'assembly' | 'drill' | 'garden' | PerkId;
/** What comes with each company we buy, in the order we buy them. */
export type PerkId = 'ladder' | 'shared' | 'scent' | 'ambush' | 'remedies' | 'reign';
export const PERKS: PerkId[] = ['ladder', 'shared', 'scent', 'ambush', 'remedies', 'reign'];
export type TraitId = 'wings' | 'trap' | 'queens' | 'plug' | 'thorns' | 'tandem' | 'sun' | 'crop' | 'trunk' | 'bivouac' | 'team' | 'acid' | 'medics' | 'snap' | 'bomb' | 'super' | 'counting' | 'mob' | 'depot' | 'marks' | 'alarm' | 'grip' | 'farm' | 'sting' | 'swarm' | 'raft' | 'propaganda' | 'budding' | 'bridges' | 'shorts' | 'quorum' | 'candidates' | 'stitched' | 'larder' | 'union' | 'gardens' | 'drivers' | 'bulldog' | 'antifreeze' | 'links' | 'desk' | 'reserve' | 'email' | 'naps' | 'shredder' | 'glide' | 'bubble' | 'hop' | 'moonlight' | 'armour' | 'compass' | 'squeak';

export interface Rank {
  id: RankId;
  name: string;
  species: string;
  fact: string;
  cost: number;
  growth: number;
  max: number;
  /** Describes the effect at a given rank. */
  effect(rank: number): string;
}

export interface Trait {
  id: TraitId;
  name: string;
  species: string;
  fact: string;
  cost: number;
  effect: string;
}

export const CARRY = (r: number) => 1 + 0.25 * r;
export const SPEED = (r: number) => 1 + 0.1 * r;
export const LAY = (r: number) => 1 + 0.25 * r;
export const DIG = (r: number) => 1 + 0.25 * r;
export const VALUE = (r: number) => 1 + 0.08 * r;
export const POWER = (r: number) => 1 + 0.2 * (r - 1);
/** Length of an ant, next to an ordinary one. */
export const SIZE = (r: number) => 1 + 0.3 * r;
/** How hard a crowd leans on a door, with others to stand on. */
export const SCAFFOLD = (r: number) => 1 + 0.5 * r;
/** What a city pays, once it is looked after. */
export const HONEY = (r: number) => 1 + 0.25 * r;
/** Pace at sea, and what overseas pays, with everybody hidden in the cargo. */
export const FREIGHT = (r: number) => 1 + 0.25 * r;
/** What a department gets done in a day. */
export const DRILL = (r: number) => 1 + 0.25 * r;
export const GARDEN = (r: number) => 1 + 0.2 * r;
export const ASSEMBLY = (r: number) => 1 + 0.25 * r;
/** What a human is worth once we can carry all of it. */
export const NECK = (r: number) => 1 + 0.25 * r;
export const SMELL = (r: number) => 1 + 0.35 * r;

/** What managers add to what the divisions pay. */
export const LADDER_UP = (r: number) => 1 + 0.25 * r;
/** What supply lines add. */
export const SHARED = (r: number) => 1 + 0.25 * r;
/** What the next company costs. */
export const SCENT = (r: number) => 1 - 0.05 * r;
/** What a comet is worth. */
export const AMBUSH = (r: number) => 1 + 0.3 * r;
/** What trouble costs, and what sorting it out pays. */
export const REMEDY = (r: number) => 1 - 0.2 * r;
export const TONIC = (r: number) => 1 + 0.5 * r;
/** Everything. */
export const REIGN = (r: number) => 1 + 0.1 * r;

const times = (n: number) => `${n.toFixed(2).replace(/0$/, '')}×`;

export const RANKS: Rank[] = [
  {
    id: 'queen', name: 'Driver queen', species: 'Driver ant, Dorylus',
    fact: 'A driver ant queen can lay 3 to 4 million eggs in about 25 days.',
    cost: 6, growth: 2.3, max: 10, effect: (r) => `${times(LAY(r))} egg laying`,
  },
  {
    id: 'jaws', name: 'Zinc-edged jaws', species: 'Leafcutter ant, Atta',
    fact: 'Leafcutters harden their jaws with zinc, which keeps the cutting edge sharp.',
    cost: 12, growth: 2.5, max: 10, effect: (r) => `${times(CARRY(r))} food per load`,
  },
  {
    id: 'dig', name: 'Mega-nest diggers', species: 'Leafcutter ant, Atta sexdens',
    fact: 'One leafcutter nest can throw up a mound of around 40 tonnes of soil.',
    cost: 50, growth: 2.4, max: 10, effect: (r) => `${times(DIG(r))} soil per load`,
  },
  {
    id: 'stride', name: 'Silver stride', species: 'Saharan silver ant, Cataglyphis bombycina',
    fact: 'The fastest ant known. It covers about 108 body lengths every second.',
    cost: 900, growth: 2.3, max: 8, effect: (r) => `${times(SPEED(r))} walking speed`,
  },
  {
    id: 'antennae', name: 'High-definition antennae', species: 'Florida carpenter ant, Camponotus floridanus',
    fact: 'Ants have around 400 smell receptors, four to five times more than most insects.',
    cost: 200, growth: 2.4, max: 8, effect: (r) => `${times(SMELL(r))} smell range, ${times(VALUE(r))} food quality`,
  },
  {
    id: 'soldier', name: 'Big-headed soldiers', species: 'Big-headed ant, Pheidole',
    fact: 'Their soldiers have huge heads packed with jaw muscle. Faced with fierce rivals, colonies raise bigger ones.',
    cost: 30000, growth: 1.7, max: 10, effect: (r) => `${times(POWER(r))} soldier strength`,
  },
  {
    id: 'size', name: 'Mass gainer', species: 'Big-headed ant, Pheidole',
    fact: 'Big-headed ants all carry an old, sleeping plan for giant "supersoldiers". Scientists woke it up with one hormone, and very well-fed colonies sometimes do it by themselves.',
    cost: 500000, growth: 1.8, max: 5, effect: (r) => `${times(SIZE(r))} the size, with carrying, biting and toughness to match`,
  },
  {
    id: 'neck', name: 'Neck day', species: 'Allegheny mound ant, Formica exsectoides',
    fact: 'Engineers pulled on the neck joint of this ant until it gave way. It held up to about 5,000 times the weight of the ant.',
    cost: 2000000, growth: 1.6, max: 8, effect: (r) => `Nothing gets dropped on the way home. Every human is worth ${times(NECK(r))} the food`,
  },
  {
    id: 'scaffold', name: 'Living scaffold', species: 'Army ant, Eciton burchellii',
    fact: 'On a steep slope some army ants stop, grip the surface and let the others walk over them. Once the scaffold is up, almost nobody falls, even on a sheer drop.',
    cost: 50000000, growth: 1.7, max: 6, effect: (r) => `${times(SCAFFOLD(r))} the pressure on every front door, and as much on the upstairs windows`,
  },
  {
    id: 'honeydew', name: 'Honeydew ranching', species: 'Cornfield ant, Lasius neoniger',
    fact: 'Cornfield ants got their name from a tiny louse on the roots of corn. They look after it like cattle, and drink the sugar that comes out.',
    cost: 400000000, growth: 1.8, max: 6, effect: (r) => `Every city is kept fed and calm, and pays ${times(HONEY(r))} the tax`,
  },
  {
    id: 'freight', name: 'Stowaways', species: 'Longhorn crazy ant, Paratrechina longicornis',
    fact: 'Longhorn crazy ants are among the most widespread ants on Earth. They got there by hiding in our ships.',
    cost: 3000000000, growth: 1.8, max: 6, effect: (r) => `${times(FREIGHT(r))} the pace at sea and ${times(FREIGHT(r))} the pay from every country overseas. The first helping also lands you half as far away again`,
  },
  {
    id: 'drill', name: 'Zinc teeth', species: 'Leafcutter ant, Atta',
    fact: 'Zinc is woven into the cutting edge of a leafcutter\'s jaws, as single atoms. It keeps them as sharp as a scalpel.',
    cost: 400000000000, growth: 1.75, max: 8, effect: (r) => `${times(DRILL(r))} drilling on every crust`,
  },
  {
    id: 'garden', name: 'Planet gardening', species: 'Farming ant, Philidris nagasau',
    fact: 'In Fiji these ants plant seeds in the bark of trees, feed the seedlings, and later move into the plants they have grown.',
    cost: 2500000000000, growth: 1.75, max: 8, effect: (r) => `${times(GARDEN(r))} profit from every world`,
  },
  {
    id: 'assembly', name: 'Assembly line', species: 'Leafcutter ant, Atta',
    fact: 'Leafcutters work in a line. One drops the leaf, others cut it smaller and smaller, and more press the pieces into the garden.',
    cost: 40000000000, growth: 1.9, max: 8, effect: (r) => `${times(ASSEMBLY(r))} work from every department`,
  },
  {
    id: 'ladder', name: 'Career ladder', species: 'Carpenter ant, Camponotus fellah',
    fact: 'Scientists glued tiny barcodes to carpenter ants and followed them for 41 days. The young ones nurse, then they clean, and the old ones go out for the food.',
    cost: 2e14, growth: 1.35, max: 5, effect: (r) => `${times(LADDER_UP(r))} what managers add to the divisions`,
  },
  {
    id: 'shared', name: 'Shared larders', species: 'Hairy wood ant, Formica lugubris',
    fact: 'One colony of these wood ants can live in many nests at once. Workers walk the trails between them, carrying food from a nest that has it to a neighbour that does not.',
    cost: 6e14, growth: 1.35, max: 5, effect: (r) => `${times(SHARED(r))} what supply lines add`,
  },
  {
    id: 'scent', name: 'Smells like the boss', species: 'Amazon ant, Polyergus',
    fact: 'A young Amazon ant queen walks into the nest of another species, kills the queen, and takes on her smell. The workers then treat her as their own.',
    cost: 1.8e15, growth: 1.35, max: 5, effect: (r) => `${Math.round((1 - SCENT(r)) * 100)}% off every company we buy`,
  },
  {
    id: 'ambush', name: 'Under the leaf', species: 'Cecropia ant, Azteca andreae',
    fact: 'These ants hide side by side under the edge of a velvety leaf, jaws out. Their claws hook into it like Velcro, and together they have held a locust about 7,000 times the weight of one of them.',
    cost: 5e15, growth: 1.35, max: 5, effect: (r) => `${times(AMBUSH(r))} the food from every comet`,
  },
  {
    id: 'remedies', name: 'Home remedies', species: 'Leafcutter ant, Acromyrmex',
    fact: 'Many leafcutters wear a white coat of living bacteria. It makes medicine that keeps mould out of their gardens.',
    cost: 1.6e16, growth: 1.35, max: 5, effect: (r) => `${Math.round((1 - REMEDY(r)) * 100)}% off what trouble costs us, and ${times(TONIC(r))} the bonus for sorting it out in person`,
  },
  {
    id: 'reign', name: 'Long reign', species: 'Black garden ant, Lasius niger',
    fact: 'One black garden ant queen is said to have lived for almost 29 years in captivity. No grown insect is on record as living longer.',
    cost: 5e16, growth: 1.45, max: 99, effect: (r) => `${times(REIGN(r))} all income`,
  },
];

export const TRAITS: Trait[] = [
  {
    id: 'counting', name: 'Step counting', species: 'Desert ant, Cataglyphis fortis',
    fact: 'Desert ants measure distance by counting steps. Put them on stilts and they walk straight past home.',
    cost: 150, effect: 'Survey parties walk faster and map half as far again on every side.',
  },
  {
    id: 'mob', name: 'Mob tactics', species: 'Weaver ant, Oecophylla',
    fact: 'Weaver ants grab big prey by every leg and pull, pinning it down while more arrive.',
    cost: 400, effect: 'Strike teams hit two and a half times as hard, and a bug being mobbed can barely move.',
  },
  {
    id: 'tandem', name: 'Tandem running', species: 'Rock ant, Temnothorax albipennis',
    fact: 'A leader walks a nestmate to food, waiting whenever it falls behind. Led ants got to food in 201 seconds instead of 310.',
    cost: 60, effect: 'Foragers lead nestmates to their find. Ants that know the way walk there 50% faster.',
  },
  {
    id: 'sun', name: 'Sunbathing', species: 'Red wood ant, Formica',
    fact: 'In spring, wood ants bask in crowds on their mound, which is built to soak up the sun.',
    cost: 500, effect: 'Brood is brought up to the warm mound. Eggs hatch twice as fast and the queen lays 50% more.',
  },
  {
    id: 'crop', name: 'Social stomach', species: 'Most ants, including Lasius',
    fact: 'Ants have a second stomach just for sharing. They carry food home in it and feed it to nestmates mouth to mouth.',
    cost: 1200, effect: 'Foragers fill up on the way: 50% more food per trip. Watch for swollen amber bellies.',
  },
  {
    id: 'links', name: 'Living bridges', species: 'Army ant, Eciton hamatum',
    fact: 'Army ants link legs across a gap and let everyone run over them. When the traffic stops, the bridge gets up and leaves.',
    cost: 1500, effect: 'Staff lie down across the stream, or hang down the cliff, wherever it saves enough trips. Everyone also walks 10% faster.',
  },
  {
    id: 'trunk', name: 'Trunk trails', species: 'Leafcutter ant, Atta',
    fact: 'Leafcutters clear real roads. One colony clears about 2.7 km of trail a year.',
    cost: 5000, effect: 'Worn paths become roads. Ants move up to 40% faster on them.',
  },
  {
    id: 'bivouac', name: 'Living bivouac', species: 'Army ant, Eciton burchellii',
    fact: 'Army ants build their nest out of themselves: hundreds of thousands of workers linked claw to claw.',
    cost: 25000, effect: 'Ants hang in living curtains inside the nest. 40% more room.',
  },
  {
    id: 'team', name: 'Team haul', species: 'Longhorn crazy ant, Paratrechina longicornis',
    fact: 'Crazy ants carry huge loads together. The crowd supplies the muscle while one informed ant steers.',
    cost: 45000, effect: 'Six ants carry a giant chunk home, worth three loads each.',
  },
  {
    id: 'acid', name: 'Acid spray', species: 'Red wood ant, Formica',
    fact: 'Wood ants spray formic acid at anything that threatens the nest. Up close it smells of vinegar.',
    cost: 80000, effect: 'Soldiers spray acid over the front line, hitting rivals before they get close.',
  },
  {
    id: 'medics', name: 'Battlefield medics', species: 'Matabele ant, Megaponera analis',
    fact: 'They carry their wounded home and treat infected wounds. Only 22% of treated ants died, against 90% left alone.',
    cost: 120000, effect: 'Two in three ants that would have died limp home and recover.',
  },
  {
    id: 'snap', name: 'Trap jaws', species: 'Trap-jaw ant, Odontomachus bauri',
    fact: 'Their jaws snap shut at up to 230 km/h. They also fire them at the ground to fling themselves out of trouble.',
    cost: 130000, effect: 'Every few seconds a soldier snaps, hitting hard and flinging a rival through the air.',
  },
  {
    id: 'bomb', name: 'Exploding workers', species: 'Exploding ant, Colobopsis explodens',
    fact: 'Cornered workers burst their own bodies and cover the enemy in sticky, toxic yellow goo.',
    cost: 150000, effect: 'Workers that fall in battle burst, badly hurting every rival nearby.',
  },
  {
    id: 'super', name: 'Supercolony', species: 'Argentine ant, Linepithema humile',
    fact: 'One Argentine ant supercolony runs for 6,000 km around the coast of Europe. Ants from different nests in it do not fight.',
    cost: 180000, effect: 'The rival nest becomes your branch office. Ants deliver food to whichever nest is closer.',
  },
  {
    id: 'depot', name: 'Pavement depot', species: 'Pavement ant, Tetramorium immigrans',
    fact: 'Pavement ants nest under paving stones, which soak up heat by day and keep the nest warm at night.',
    cost: 250000, effect: 'A third nest opens under the patio, right by the House. Ants deliver there too.',
  },
  {
    id: 'marks', name: 'Permanent marks', species: "Pharaoh's ant, Monomorium pharaonis",
    fact: "Pharaoh's ants can pick up a busy trail again two days after the last ant walked it.",
    cost: 250000, effect: 'Trails last three times as long, and cleaning no longer wipes them out.',
  },
  {
    id: 'alarm', name: 'Raise the alarm', species: 'Odorous house ant, Tapinoma sessile',
    fact: 'Disturbed odorous house ants lift their tails and run about in all directions. Crush one and it smells of blue cheese.',
    cost: 320000, effect: 'Everyone under a falling shoe drops what they are doing and runs for it.',
  },
  {
    id: 'grip', name: 'Sticky feet', species: 'Weaver ant, Oecophylla smaragdina',
    fact: 'A weaver ant can hang upside down from glass while holding more than a hundred times its own weight.',
    cost: 420000, effect: 'Strike teams climb on and hold tight. Trained workers bite two and a half times as hard.',
  },
  {
    id: 'farm', name: 'Company farm', species: 'Leafcutter ant, Atta',
    fact: 'Leafcutter ants do not eat the leaves they cut. They feed them to a fungus garden, and eat the fungus.',
    cost: 1500000, effect: 'Scraps go to the fungus garden first. Everything brought home is worth 30% more.',
  },
  {
    id: 'sting', name: 'Exit interview', species: 'Bullet ant, Paraponera clavata',
    fact: 'The bullet ant has the most painful sting on the Schmidt index. It hurts for 12 to 36 hours.',
    cost: 2500000, effect: 'Every bite comes with a sting. All staff do double damage.',
  },
  {
    id: 'swarm', name: 'Swarm raid', species: 'Army ant, Eciton burchellii',
    fact: 'Army ants hunt as one moving front, up to 200,000 of them, 10 to 20 metres wide.',
    cost: 9000000, effect: 'Staff notice humans from much farther away, and run a good deal faster after them.',
  },
  {
    id: 'raft', name: 'Life raft', species: 'Red imported fire ant, Solenopsis invicta',
    fact: 'In a flood, fire ants grip each other by jaw and claw and become a waterproof raft. It can float for weeks.',
    cost: 22000000, effect: 'Hoses do nothing at all any more, and soap does less.',
  },
  {
    id: 'propaganda', name: 'Propaganda', species: 'Slave-maker ant, Formica subintegra',
    fact: 'When these ants raid a nest they spray a scent at the defenders that makes them panic and scatter. The scientists who found it named it "propaganda".',
    cost: 40000000, effect: 'Nobody believes a screaming human any more. Panic stops spreading from one to the next.',
  },
  {
    id: 'budding', name: 'Budding', species: "Pharaoh's ant, Monomorium pharaonis",
    fact: 'Disturb a nest of these and part of it walks off and starts another. They like a group of about 470 to move out with.',
    cost: 100000000, effect: 'Every address you take becomes a branch office. Squads deliver to the nearest one instead of walking back to the park.',
  },
  {
    id: 'bridges', name: 'Sliding bridges', species: 'Army ant, Eciton',
    fact: 'Army ants link bodies to bridge a gap, then shift the bridge along to make a better shortcut. They stop when it would use up too many ants.',
    cost: 300000000, effect: 'Gaps are for other people. All staff move 40% faster.',
  },
  {
    id: 'shorts', name: 'Short circuit', species: 'Tawny crazy ant, Nylanderia fulva',
    fact: 'These ants pile into electrical boxes in such numbers that they short them out. Nobody is sure what they see in it.',
    cost: 500000000, effect: 'The City Hall switchboard goes down. Response teams come half as often.',
  },
  {
    id: 'quorum', name: 'Quorum', species: 'Rock ant, Temnothorax albipennis',
    fact: 'Rock ants choose a new home by numbers. Scouts lead others there one at a time until enough have gathered. Then they stop asking and carry everybody else, three times as fast.',
    cost: 1000000000, effect: 'A city joins as soon as six in ten agree. The rest are carried.',
  },
  {
    id: 'candidates', name: 'Running for office', species: "Jerdon's jumping ant, Harpegnathos saltator",
    fact: 'When their queen dies, the workers fence with their antennae for up to 40 days to replace her. The winners start laying eggs, and their brains shrink by about a fifth.',
    cost: 2500000000, effect: 'Our own candidates stand in every city next to one of ours. Those cities come round by themselves, for free, only slowly.',
  },
  {
    id: 'stitched', name: 'Stitched together', species: 'Weaver ant, Oecophylla',
    fact: 'Weaver ants hold hands in long chains to pull two leaves together. Then they fetch a baby, tap it on the head, and sew the leaves up with its silk.',
    cost: 5000000000, effect: 'Cities that are cut off still pay half.',
  },
  {
    id: 'larder', name: 'Living larder', species: 'Honeypot ant, Myrmecocystus',
    fact: 'Some honeypot ants are the pantry. They hang from the ceiling, filled until they are round as grapes, and feed the others when there is nothing else.',
    cost: 9000000000, effect: 'Somebody has always put some by. Time away pays in full instead of half.',
  },
  {
    id: 'union', name: 'The merger', species: 'Argentine ant, Linepithema humile',
    fact: 'Argentine ants from the biggest colonies in Europe, California and Japan do not fight when they meet. They treat each other as family.',
    cost: 4000000000, effect: 'We already have people inside. Half as much pressure again on every border in the world.',
  },
  {
    id: 'gardens', name: "Devil's gardens", species: 'Lemon ant, Myrmelachista schumanni',
    fact: 'Lemon ants poison every plant except the trees they live in. The biggest of these gardens is thought to be about 800 years old.',
    cost: 9000000000, effect: 'Nothing else grows on a whole continent. It pays double instead of half as much again, and holds out three times as long.',
  },
  {
    id: 'drivers', name: 'Rush of drivers', species: 'Driver ant, Dorylus',
    fact: 'A driver ant colony can hold 20 million ants, and one hunting swarm can be 30 metres wide.',
    cost: 15000000000, effect: 'Everyone turns up at once. Twice the pressure on every border.',
  },
  {
    id: 'bulldog', name: 'Bulldog stare', species: 'Bull ant, Myrmecia',
    fact: 'Bull ants see so well that they will follow an intruder from a metre away. They can also sting again and again.',
    cost: 20000000000, effect: 'Everyone hits twice as hard, whatever they are hitting.',
  },
  {
    id: 'antifreeze', name: 'Winter coats', species: 'Slender ant, Leptothorax',
    fact: 'In the far north some slender ants spend the winter in nests with ice in them, at more than 20 below.',
    cost: 30000000000, effect: 'Winter no longer slows anybody down, and we can land on Ant-arctica.',
  },
  {
    id: 'desk', name: 'Standing desks', species: 'Desert ant, Cataglyphis',
    fact: 'Desert ants have very long legs, which hold them up off the burning sand. The air at that height is 6 or 7 degrees cooler.',
    cost: 60000000000, effect: 'Everybody is up on two legs and in a suit. All staff move 25% faster.',
  },
  {
    id: 'reserve', name: 'Middle management', species: 'Rock ant, Temnothorax rugatulus',
    fact: 'About 40% of the workers in a rock ant nest do next to nothing. Take the busy ones away, and some of the idle get up and do the work.',
    cost: 120000000000, effect: 'Somebody with nothing on always goes instead. Meetings trap half as many staff.',
  },
  {
    id: 'email', name: 'This could have been an email', species: 'Red imported fire ant, Solenopsis invicta',
    fact: 'When a fire ant tunnel gets crowded, some ants turn round and leave without digging. Three in ten do seven tenths of the work, and nothing jams.',
    cost: 300000000000, effect: 'People leave when it gets crowded. Meetings are over in half the time.',
  },
  {
    id: 'naps', name: 'Power naps', species: 'Red imported fire ant, Solenopsis invicta',
    fact: 'A fire ant worker takes about 250 naps a day, each around a minute long. A queen takes about 90, of six minutes.',
    cost: 500000000000, effect: 'Everybody is fresh. Half as much pressure again on every department.',
  },
  {
    id: 'shredder', name: 'The shredding team', species: 'Leafcutter ant, Atta',
    fact: 'Leafcutter ants keep a rubbish team that works the waste heap. The others stop them from coming back inside.',
    cost: 800000000000, effect: 'There is no paperwork to object to. Objections come half as often.',
  },
  {
    id: 'glide', name: 'Parachute course', species: 'Turtle ant, Cephalotes atratus',
    fact: 'Knock this ant out of a tree and it steers through the air, back end first, and lands on its own trunk about 85 times in 100.',
    cost: 1200000000000, effect: 'Staff jump off the filing cabinets and cut the strings. Nothing gets to hang about up there.',
  },
  {
    id: 'bubble', name: 'Bubble helmets', species: 'Mangrove ant, Polyrhachis sokolova',
    fact: 'This ant nests in mud that the tide covers. The colony sits out the flood in chambers full of trapped air.',
    cost: 800000000000, effect: 'Everybody brings their own air. Staff can reach craters half as far away again.',
  },
  {
    id: 'hop', name: 'Low gravity legs', species: 'Jumping ant, Harpegnathos saltator',
    fact: 'It is under two centimetres long and can jump ten, by kicking with its middle and back legs at once.',
    cost: 2000000000000, effect: 'Why walk? Everybody gets about 30% faster.',
  },
  {
    id: 'moonlight', name: 'The night shift', species: 'Bull ant, Myrmecia midas',
    fact: 'Moonlight makes a faint pattern across the night sky that humans cannot see. These ants steer home by it.',
    cost: 3500000000000, effect: 'Craters work through the night at full pay, and crusts give way in the dark as well.',
  },
  {
    id: 'armour', name: 'Stone suits', species: 'Leafcutter ant, Acromyrmex echinatior',
    fact: 'Big workers of this leafcutter grow a coat of rock crystal over their skin. In fights with other ants, more of the coated ones live.',
    cost: 5000000000000, effect: 'A crater under attack holds out twice as long, and staff are half as hard again to hurt.',
  },
  {
    id: 'compass', name: 'Built-in compass', species: 'Desert ant, Cataglyphis nodus',
    fact: 'Before its first real trip, a young desert ant walks little loops and turns to look back at home. It lines itself up by the magnetic field of the Earth.',
    cost: 7000000000000, effect: 'The station knows which way is down. Capsules come half as often again.',
  },
  {
    id: 'squeak', name: 'Ears to the ground', species: 'Leafcutter ant, Atta',
    fact: 'A leafcutter buried in a cave-in rubs two parts of its body together and squeaks. The others feel it through the soil and dig.',
    cost: 10000000000000, effect: 'Staff can hear what is under the floor, and dig it up. Nothing gets to hide down there.',
  },
  {
    id: 'wings', name: 'Wedding leave', species: 'Black garden ant, Lasius niger',
    fact: 'A young queen has wings for one day. She flies out, finds somewhere new, bites her own wings off and starts digging.',
    cost: 5000000000000, effect: 'New queens fly ahead. Staff can reach worlds half as far away again.',
  },
  {
    id: 'trap', name: 'A trap for falling things', species: 'Amazonian plant ant, Allomerus decemarticulatus',
    fact: 'These ants weave plant hairs and fungus into a platform full of holes, and wait inside with their jaws open for something to land on it.',
    cost: 16000000000000, effect: 'Comets get caught on their own. You can still be quicker.',
  },
  {
    id: 'queens', name: 'Acting queens', species: 'Jumping ant, Harpegnathos saltator',
    fact: 'When their queen dies, workers duel for the job. The winners become queens, and their brains shrink by about a fifth.',
    cost: 28000000000000, effect: 'Every world gets a queen of its own, who sends crews. Landings go 4% faster for each world we hold.',
  },
  {
    id: 'plug', name: 'Head of security', species: 'Turtle ant, Cephalotes varians',
    fact: 'Some turtle ant soldiers have a head shaped like a dish. It fits the front door exactly, and that is the job.',
    cost: 42000000000000, effect: 'A world under attack holds out twice as long.',
  },
  {
    id: 'thorns', name: 'Hard to swallow', species: 'Spiny ant, Polyrhachis lamellidens',
    fact: 'This ant has hooks and spikes all along its back. Offered one, a tree frog soon spits it out.',
    cost: 80000000000000, effect: 'Being eaten hurts half as much, and whoever does the eating regrets it.',
  },
];
