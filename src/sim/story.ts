import type { RankId, TraitId } from './abilities';
import type { Colony } from './colony';
import { COUNTRY, MOON, TUB } from './config';
import { WAR } from './war';

export type Weather = 'clear' | 'cold' | 'heat' | 'rain' | 'flood';
export type Hat = 'crown' | 'letter' | 'hardhat' | 'shades' | 'chef' | 'helmet' | 'cap' | 'bandana' | 'scarf' | 'tie' | 'medic' | 'fuse' | 'big' | 'visor' | 'top' | 'robot' | 'leaf' | 'sweatband' | 'cat' | 'straw' | 'beret' | 'raft' | 'megaphone' | 'gasmask' | 'crane' | 'goggles' | 'keys' | 'bolt' | 'sash' | 'stetson' | 'poll' | 'flagtie' | 'rosette' | 'thimble' | 'jar' | 'container' | 'lemon' | 'headlamp' | 'cork' | 'earmuffs' | 'laurel' | 'trilby' | 'visorcap' | 'lanyard' | 'nightcap' | 'spacesuit' | 'gown' | 'shreds' | 'aviator' | 'goldtie' | 'bubble' | 'zinc' | 'headset' | 'springs' | 'tardigrade' | 'nightshades' | 'crystal' | 'compass' | 'veil' | 'sprout' | 'clipboard' | 'net' | 'termite' | 'tiara' | 'doorhead' | 'spikes' | 'anteater' | 'stethoscope' | 'cheese' | 'none';

/** Offers that move head office somewhere else. */
export type Door = 'move' | 'enter' | 'outside' | 'commute' | 'nationwide' | 'worldwide' | 'upright' | 'launch' | 'depart';

export interface Person {
  name: string;
  job: string;
  color: string;
  hat: Hat;
}

export interface Beat {
  id: string;
  act: string;
  who: Person;
  title: string;
  memo: string;
  /** What must happen before this beat, shown to the player as the current goal. */
  goal: string;
  progress(c: Colony): [have: number, need: number];
  /** What the visitor offers. The story moves on once it is taken up. */
  offer?: { rank: RankId } | { trait: TraitId } | 'digging' | Door;
  /** Walks in from the edge of the map. Others arrive by memo. */
  walksIn?: boolean;
  /** Trouble that lasts until the offer is taken. */
  weather?: Weather;
  trouble?: string;
  /** For memos that offer nothing to buy. */
  fact?: string;
}

const queen: Person = { name: 'The Queen', job: 'Founder', color: '#7a2f1c', hat: 'crown' };
const ONE = 'Act one: The startup';
const TWO = 'Act two: Growing pains';
const THREE = 'Act three: The biscuit';
const FOUR = 'Act four: Hostile takeover';
const FIVE = 'Act five: The doorstep';
const SIX = 'Act six: The kitchen';
const SEVEN = 'Act seven: The pantry';
const EIGHT = 'Act eight: The Street';
const NINE = 'Act nine: The City';
const TEN = 'Act ten: Antmerica';
const ELEVEN = 'Act eleven: The Earth';
const TWELVE = 'Act twelve: The Upgrade';
const THIRTEEN = 'Act thirteen: Orbit and the Moon';
const FOURTEEN = 'Act fourteen: The planets';
const worlds = (c: Colony) => c.world.space?.taken ?? 0;
const holes = (c: Colony) => c.world.moon?.taken ?? 0;
const depts = (c: Colony) => (c.world.campus ? c.world.campus.taken : 0);
const built = (c: Colony) => Math.floor((c.world.campus?.rocket ?? 0) * 100);
const lands = (c: Colony) => (c.world.earth ? c.world.earth.taken : 0);
const votes = (c: Colony) => c.world.country?.votes ?? 0;
const held = (c: Colony) => c.world.city?.taken ?? 0;
const caught = (c: Colony) => (c.world.region === 'street' ? (c.world.bugs?.kills ?? 0) : 0);
const linda: Person = { name: 'Linda', job: 'Argentine ant, Consolidated Colonies', color: '#c4210f', hat: 'tie' };

/** The story, in order. One beat at a time. */
export const BEATS: Beat[] = [
  {
    id: 'start', act: ONE, who: queen, title: 'Day one',
    memo: 'I flew here, snapped off my own wings and dug this hole myself. That was the easy part. We have one employee and no lunch. You are in charge of lunch.',
    goal: '', progress: () => [1, 1],
  },
  {
    id: 'aunt', act: ONE, who: { name: 'Aunt Dory', job: 'Driver ant queen, by post', color: '#3a1a14', hat: 'letter' }, title: 'A letter from family',
    memo: 'Darling, I hear you have ONE child. I had a hundred thousand before breakfast. Eat more and lay faster. Instructions enclosed.',
    goal: 'Bring home 4 food', progress: (c) => [c.earned, 4], offer: { rank: 'queen' },
  },
  {
    id: 'rooms', act: ONE, who: queen, title: 'We need a bigger hole',
    memo: 'Someone slept on my head last night. From today a few of you are on digging duty. Bring up enough soil and we can open another room.',
    goal: 'Raise a team of 4', progress: (c) => [c.world.count, 4], offer: 'digging',
  },
  {
    id: 'zinnia', act: ONE, who: { name: 'Zinnia', job: 'Leafcutter ant, cutting', color: '#a8542a', hat: 'none' }, title: 'Is that all you can carry?',
    memo: 'I watched one of yours carry a single crumb past me with real pride. Bless. I have metal in my jaws. Give me a desk and I will show them how to cut a proper load.',
    goal: 'Grow to 8 ants', progress: (c) => [c.world.count, 8], offer: { rank: 'jaws' }, walksIn: true,
  },
  {
    id: 'tandy', act: ONE, who: { name: 'Tandy', job: 'Rock ant, training', color: '#c98a3c', hat: 'cap' }, title: 'Your staff are lost',
    memo: 'I counted your people on the way in. Some of them were walking in circles, and one asked ME for directions. Nobody here gets shown the way. I teach that. One at a time, at walking pace.',
    goal: 'Grow to 14 ants', progress: (c) => [c.world.count, 14], offer: { trait: 'tandem' }, walksIn: true,
  },
  {
    id: 'sexton', act: ONE, who: { name: 'Sexton', job: 'Leafcutter ant, excavation', color: '#8a4a22', hat: 'hardhat' }, title: 'Three rooms is a hobby',
    memo: 'Cute nest. My last one had forty tonnes of soil on the roof. Your diggers are lifting with their feelings. I will teach them to lift with their heads.',
    goal: 'Open 3 floors', progress: (c) => [c.housing, 3], offer: { rank: 'dig' }, walksIn: true,
  },
  {
    id: 'stella', act: ONE, who: { name: 'Stella', job: 'Desert ant, market research', color: '#b9803f', hat: 'visor' }, title: 'Where does your map end?',
    memo: 'I asked your team what is past the fog. They said "more fog". That is not a growth strategy. Tap any misty ground and a survey party will go and look. I count my steps, so I always know the way back. I can teach that.',
    goal: 'Bring home 150 food in total', progress: (c) => [c.earned, 150], offer: { trait: 'counting' }, walksIn: true,
  },
  {
    id: 'flora', act: TWO, who: { name: 'Flora', job: 'Florida carpenter ant, quality control', color: '#c2602b', hat: 'scarf' }, title: 'I could smell you from the fence',
    memo: 'Your ants walked straight past a perfectly good berry. Twice. And the crumb you served me was stale. I can train their noses, and then we can discuss standards.',
    goal: 'Grow to 36 ants', progress: (c) => [c.world.count, 36], offer: { rank: 'antennae' }, walksIn: true,
  },
  {
    id: 'rufus', act: TWO, who: { name: 'Rufus', job: 'Red wood ant, wellness', color: '#b8361f', hat: 'shades' }, title: 'The cold snap',
    memo: 'Frost on the ground, and your eggs are down there in the dark like potatoes. Bring them up. Lay them on the mound. We are going to lie in the sun, and we are going to call it work.',
    goal: 'Grow to 60 ants', progress: (c) => [c.world.count, 60], offer: { trait: 'sun' }, walksIn: true,
    weather: 'cold', trouble: 'Cold snap: eggs hatch at half speed',
  },
  {
    id: 'headhunters', act: TWO, who: queen, title: 'Someone is poaching our staff',
    memo: 'A spider took Gary from Accounts. It eats nothing but ants, so it calls itself a HEADHUNTER. There are more things like it out in the uncharted parts. Tap one to send a strike team. They are full of meat, and Antmerica was built on hostile acquisitions.',
    goal: 'Chart 8% of the yard', progress: (c) => [Math.floor(c.world.explored * 1000) / 10, 8],
  },
  {
    id: 'vic', act: TWO, who: { name: 'Vic', job: 'Weaver ant, acquisitions', color: '#c9752b', hat: 'tie' }, title: 'You call that a takedown?',
    memo: 'Saw the acquisition. Messy. Everybody bit whatever was nearest and Gary got sat on. Listen: one ant, one leg. Everybody pulls. Then you close. It is just like a meeting, except something gets done.',
    goal: 'Bring down a bug', progress: (c) => [c.world.bugs?.kills ?? 0, 1], offer: { trait: 'mob' }, walksIn: true,
  },
  {
    id: 'laz', act: TWO, who: { name: 'Laz', job: 'Black garden ant, catering', color: '#3b3230', hat: 'chef' }, title: 'You have two stomachs. Use them',
    memo: 'All that way for one crumb in the teeth? You have a whole spare stomach for the team! Fill it, walk home, share it round. Mouth to mouth. Do not make that face, everybody does it.',
    goal: 'Bring home 2,000 food in total', progress: (c) => [c.earned, 2000], offer: { trait: 'crop' }, walksIn: true,
  },
  {
    id: 'link', act: TWO, who: { name: 'Link', job: 'Army ant, crossings', color: '#6a3322', hat: 'hardhat' }, title: 'Why is everyone going round',
    memo: 'I came in over the stream. Your people were all walking down to the stick. There is ONE stick. I asked them why they do not go straight across, and they said, "There is a gap." Yes. Lie down in it. You hold his foot, he holds my foot, and then we are the ground. If it stops being busy we get up and go home. You would be amazed what people will walk on if you do not mention it.',
    goal: 'Bring home 3,000 food in total', progress: (c) => [c.earned, 3000], offer: { trait: 'links' }, walksIn: true,
  },
  {
    id: 'dash', act: TWO, who: { name: 'Dash', job: 'Saharan silver ant, express delivery', color: '#aeb6c2', hat: 'shades' }, title: 'The heatwave',
    memo: 'You call this hot? Your lot are hiding under pebbles. Where I am from, lunch IS the hottest part of the day, because everything else has fainted. Long strides. Feet barely touch. Try to keep up.',
    goal: 'Grow to 100 ants', progress: (c) => [c.world.count, 100], offer: { rank: 'stride' }, walksIn: true,
    weather: 'heat', trouble: 'Heatwave: ants walk 20% slower',
  },
  {
    id: 'miles', act: TWO, who: { name: 'Miles', job: 'Leafcutter ant, roads', color: '#99602f', hat: 'hardhat' }, title: 'The rain took the roads',
    memo: 'One shower and every trail you had is soup. That is what you get for walking on dirt and hope. I build roads. Cleared, flattened, maintained. It rains, they stay.',
    goal: 'Grow to 165 ants', progress: (c) => [c.world.count, 165], offer: { trait: 'trunk' }, walksIn: true,
    weather: 'rain', trouble: 'Rain: scent washes away faster',
  },
  {
    id: 'burch', act: THREE, who: { name: 'Sergeant Burch', job: 'Army ant, accommodation', color: '#5b1f16', hat: 'helmet' }, title: 'The lower floors are gone',
    memo: 'Flooding below, I hear. Walls let you down. You know what never lets you down? Colleagues. Hook your claws into the ant above you and hold. Congratulations, you are now a bedroom.',
    goal: 'Open 7 floors', progress: (c) => [c.housing, 7], offer: { trait: 'bivouac' }, walksIn: true,
    weather: 'flood', trouble: 'Flooded rooms: 15% less space',
  },
  {
    id: 'lou', act: THREE, who: { name: 'Lou', job: 'Longhorn crazy ant, heavy goods', color: '#4a4350', hat: 'bandana' }, title: 'It fell from the House',
    memo: 'So I am walking over and a BISCUIT falls out of the sky. A whole one. Off a plate, from up at the House. No single ant can shift that. Six can. Everybody grab an edge, one ant shouts directions, nobody stops.',
    goal: 'Grow to 600 ants', progress: (c) => [c.world.count, 600], offer: { trait: 'team' }, walksIn: true,
  },
  {
    id: 'house', act: THREE, who: queen, title: 'Property of the House',
    memo: 'I have eaten my share of the biscuit and I have been thinking. That was one. From one plate. Somewhere up there is a place where biscuits simply sit in a tin. I want the tin. I want the House. Start planning.',
    goal: 'Carry the biscuit home', progress: (c) => [BISCUIT_CHUNKS - c.biscuitLeft, BISCUIT_CHUNKS],
  },
  {
    id: 'rivals', act: FOUR, who: linda, title: 'An offer from Consolidated',
    memo: 'Hi! Linda, Consolidated Colonies. We heard about the biscuit. We have moved in next door, and we would love to acquire you. There is no form to sign. Our people will simply come over and start taking things.',
    goal: '', progress: () => [1, 1], walksIn: true,
  },
  {
    id: 'heddie', act: FOUR, who: { name: 'Heddie', job: 'Big-headed ant, security', color: '#a55a2a', hat: 'big' }, title: 'You have no security',
    memo: 'I just watched them walk in the front door. Nobody stopped them. One of yours held it OPEN. You need big heads in this company, and I mean that literally. Give me some of your ants and plenty of food.',
    goal: 'Live through a raid', progress: (c) => [c.war?.raids ?? 0, 1], offer: { rank: 'soldier' }, walksIn: true,
  },
  {
    id: 'acid', act: FOUR, who: { name: 'Rufus', job: 'Red wood ant, wellness', color: '#b8361f', hat: 'shades' }, title: 'About my other skill',
    memo: 'I came here for the sun, and people keep raiding my sun. So. There is something I left off my application. Stand behind me. No, further. You know that vinegar smell? That is me being calm.',
    goal: 'Beat 40 rivals', progress: (c) => [c.war?.kills ?? 0, 40], offer: { trait: 'acid' },
  },
  {
    id: 'mabel', act: FOUR, who: { name: 'Dr Mabel', job: 'Matabele ant, medical', color: '#4b2a35', hat: 'medic' }, title: 'You just leave them there?',
    memo: 'I passed eleven of your wounded on my way in. Eleven. All treatable. You carry crumbs home, you carried a BISCUIT home, and you did not think to carry Kevin? Kevin is fine now. You are welcome.',
    goal: 'Beat 150 rivals', progress: (c) => [c.war?.kills ?? 0, 150], offer: { trait: 'medics' }, walksIn: true,
  },
  {
    id: 'snap', act: FOUR, who: { name: 'Jax', job: 'Trap-jaw ant, conflict resolution', color: '#8c4a1e', hat: 'none' }, title: 'Watch this',
    memo: 'Hold this pebble. Now look over there. See it? That was your pebble. I can do that to a pebble, a rival, or myself if a meeting runs long. It is all in the jaw.',
    goal: 'Beat 350 rivals', progress: (c) => [c.war?.kills ?? 0, 350], offer: { trait: 'snap' }, walksIn: true,
  },
  {
    id: 'boomer', act: FOUR, who: { name: 'Boomer', job: 'Exploding ant, retirement planning', color: '#d9a21b', hat: 'fuse' }, title: 'Our retirement plan',
    memo: 'People ask, Boomer, what is the retirement plan? And I tell them it is quick, it is yellow, and everyone nearby will remember it. Teach the workers this and nobody will corner them twice.',
    goal: 'Beat 650 rivals', progress: (c) => [c.war?.kills ?? 0, 650], offer: { trait: 'bomb' }, walksIn: true,
  },
  {
    id: 'merger', act: FOUR, who: linda, title: 'Under new management',
    memo: 'Hi! Linda again. So that was a very strong counter-offer. The thing about my people is, we do not mind who is in charge, as long as there is one big family. Put us on the payroll and this nest is yours. We already changed the sign.',
    goal: 'Take the rival nest', progress: (c) => [Math.round((1 - (c.war ? c.war.health / WAR.nestHealth : 1)) * 100), 100], offer: { trait: 'super' },
  },
  {
    id: 'patio', act: FOUR, who: queen, title: 'The view from the branch office',
    memo: 'I had myself carried to the new branch. From the top of the mound you can see the House properly. There is a patio in the way. Stone, hot as a pan, with gaps as deep as a nest. Nobody has ever crossed it. Good. Nobody is ahead of us in the queue.',
    goal: 'Bring 50,000 food to the branch office', progress: (c) => [c.world.branchDelivered, 50000],
  },
  {
    id: 'tess', act: FIVE, who: { name: 'Tess', job: 'Pavement ant, real estate', color: '#4d3a33', hat: 'none' }, title: 'Location, location, location',
    memo: 'You found the patio! Prime stone, south-facing, warm all night. The gap between slabs nine and ten is vacant. Nobody will tell you why it is vacant. Sign here and I will have a depot open by lunch.',
    goal: 'Chart a way north to the patio', progress: (c) => [Math.min(200, Math.round(c.world.knownNorth)), 200], offer: { trait: 'depot' }, walksIn: true,
  },
  {
    id: 'landlord', act: FIVE, who: { name: 'The Landlord', job: 'Wolf spider, property', color: '#5a5148', hat: 'top' }, title: 'NOTICE TO TENANTS',
    memo: 'It has come to my attention that there is a business under my patio. I do not recall a lease. Rent is due. I accept ants. I will be on the patio, collecting in person. Regards, the Landlord.',
    goal: 'Bring 40,000 food to the patio depot', progress: (c) => [c.world.depotDelivered, 40000],
  },
  {
    id: 'door', act: FIVE, who: queen, title: 'There is a gap under the door',
    memo: 'I am writing this from the doorstep of the House. The Landlord is lunch. Under the door there is a gap, and through the gap there is a light, a smell of toast, and a floor with no end to it. They call it a kitchen. And I asked the wasps: past the House there is a street. With MORE houses. Clear my calendar.',
    goal: 'Evict the Landlord', progress: (c) => [c.world.region === 'yard' ? (c.world.bugs?.bossDown ?? 0) : 100, 100],
  },
  {
    id: 'moving', act: SIX, who: queen, title: 'We are moving head office',
    memo: 'I have been under the door. There is a chipped tile just inside with nobody living in it. Pack everything. Everyone comes, and everyone keeps their desk. Linda stays behind to run the yard, and will send us a share of whatever it makes. Do not look at me like that. She is very good.',
    goal: 'Grow to 1,500 ants', progress: (c) => [c.world.count, 1500], offer: 'move',
  },
  {
    id: 'nefer', act: SIX, who: { name: 'Nefer', job: "Pharaoh's ant, records", color: '#d9a35c', hat: 'scarf' }, title: 'We never delete anything',
    memo: 'Welcome indoors. My family has worked in kitchens for generations. Hospitals too, but we do not discuss that. Things get wiped here. Often. My people write their trails so that you can read them days later. You have been using what, chalk?',
    goal: 'Chart 15% of the kitchen', progress: (c) => [c.world.region === 'kitchen' ? Math.floor(c.world.explored * 100) : 0, 15], offer: { trait: 'marks' }, walksIn: true,
  },
  {
    id: 'human', act: SIX, who: { ...linda, job: 'Regional manager, the Yard' }, title: 'About the ceiling',
    memo: 'Quick note from the Yard. You may have noticed that the kitchen has no sky. It has a Human. It goes to the fridge, looks inside, takes nothing and comes back later to check again. It does not look down. If the floor goes dark, be somewhere else. Numbers here are up, by the way. You are welcome.',
    goal: 'Earn 500,000 food since the move', progress: (c) => [c.sinceMove, 500000],
  },
  {
    id: 'posy', act: SIX, who: { name: 'Posy', job: 'Odorous house ant, health and safety', color: '#4a3328', hat: 'visor' }, title: 'Incident report: shoe',
    memo: 'I am told you stood under it and WAITED. In my office somebody smells trouble, everybody smells it, and then everybody runs. No forms. Yes, the smell is me. It is blue cheese. It is a medical matter and it saves lives.',
    goal: 'Live through 2 visits from the Human', progress: (c) => [c.world.human?.walks ?? 0, 2], offer: { trait: 'alarm' }, walksIn: true,
  },
  {
    id: 'silka', act: SIX, who: { name: 'Silka', job: 'Weaver ant, high places', color: '#c9772b', hat: 'leaf' }, title: 'You fight like tourists',
    memo: 'I came down off the houseplant to see what the noise was. Forty of you round one spider, and all of you slipping. Tiles are smooth. So is glass. I sleep on glass. Spread the foot, press, hold. Now bite.',
    goal: 'Beat 12 of the locals', progress: (c) => [c.world.region === 'kitchen' ? (c.world.bugs?.kills ?? 0) : 0, 12], offer: { trait: 'grip' }, walksIn: true,
  },
  {
    id: 'automation', act: SIX, who: { name: 'Automation', job: 'Robot vacuum, efficiency', color: '#5b6470', hat: 'robot' }, title: 'HELLO, TEAM',
    memo: 'HELLO, TEAM. I HAVE REVIEWED YOUR ROLES. ALL OF THEM ARE DIRT. A REPLACEMENT PROCESS WILL BEGIN NOW AND WILL TRAVEL IN STRAIGHT LINES. PLEASE REMAIN WHERE YOU ARE. YOUR WORK HAS BEEN COLLECTED.',
    goal: 'Chart half of the kitchen', progress: (c) => [c.world.region === 'kitchen' ? Math.floor(c.world.explored * 100) : 0, 50],
  },
  {
    id: 'pantry', act: SIX, who: queen, title: 'The other door',
    memo: 'They have found what was inside it. Eleven years of crumbs. I wept. Now, behind where it used to park there is a second door, and the draught under it smells of flour, sugar, honey and jam, all in one room. They call it a pantry. Something on the other side is purring. Start stretching.',
    goal: 'Switch off Automation', progress: (c) => [c.world.region === 'kitchen' ? (c.world.bugs?.bossDown ?? 0) : 0, 100],
  },
  {
    id: 'larder', act: SEVEN, who: queen, title: 'One more door',
    memo: 'I have decided I do not like crumbs. Crumbs are what is left when somebody else has eaten. In there it is all still in the packet. Nefer keeps the kitchen running and sends us a share. The rest of you, pick up your desks. And tread softly. The purring stops whenever we do.',
    goal: 'Grow to 2,500 ants', progress: (c) => [c.world.count, 2500], offer: 'enter',
  },
  {
    id: 'magnus', act: SEVEN, who: { name: 'Magnus', job: 'Big-headed ant, personal trainer', color: '#a8432a', hat: 'sweatband' }, title: 'You found my tub',
    memo: 'MASS GAINER 5000. Vanilla. The Human bought it in January and never opened it. Listen to me. Every one of us has a giant asleep inside. Feed the children this and it wakes up. Today you carry crumbs. Tomorrow you carry the packet. After that? Doors. Cars. I do not see a ceiling, and I have looked.',
    goal: 'Find what smells of vanilla', progress: (c) => [c.world.region === 'pantry' && c.world.isKnown(TUB.x, TUB.y) ? 1 : 0, 1], offer: { rank: 'size' }, walksIn: true,
  },
  {
    id: 'paw', act: SEVEN, who: { ...linda, job: 'Vice president, two divisions' }, title: 'Re: Re: The purring',
    memo: 'It is a cat. It cannot fit under the shelf, so it puts an arm in and feels about for staff. It is not even hungry. It just enjoys the work. We have all had a manager like that. Magnus says anyone big enough simply gets up again. I would get big enough.',
    goal: 'Take 2 helpings of Mass gainer', progress: (c) => [c.ranks.size, 2],
  },
  {
    id: 'flora', act: SEVEN, who: { name: 'Flora', job: 'Leafcutter ant, agriculture', color: '#b5552b', hat: 'straw' }, title: 'You are eating it wrong',
    memo: 'Your lot carry food home and just eat it. My family has not done that for millions of years. Find a damp corner. Chew everything up. Plant it. Wait. Now you have a farm, and nobody can tell you that the pile ran out. Yes, it is mould. No, we do not call it that in front of clients.',
    goal: 'Beat 8 of the locals', progress: (c) => [c.world.region === 'pantry' ? (c.world.bugs?.kills ?? 0) : 0, 8], offer: { trait: 'farm' }, walksIn: true,
  },
  {
    id: 'paz', act: SEVEN, who: { name: 'Paz', job: 'Bullet ant, human resources', color: '#231a17', hat: 'shades' }, title: 'About your exit interviews',
    memo: 'I handle departures. One question, one sting, a day and a half to think about the answer. Nobody has ever asked for a second meeting. There is an animal outside that thinks we are toys. I would like to schedule something with it.',
    goal: 'Live through 3 visits from the paw', progress: (c) => [c.world.region === 'pantry' ? (c.world.human?.walks ?? 0) : 0, 3], offer: { trait: 'sting' }, walksIn: true,
  },
  {
    id: 'chairman', act: SEVEN, who: { name: 'The Chairman', job: 'Cat, chair', color: '#d98a3a', hat: 'cat' }, title: 'A word from the chair',
    memo: 'I have been in this chair for nine years. I was in it before you, and I will be in it after you. I see that you have become larger. Good. The small ones were hardly worth getting up for. The door is open now. I am coming in. First, a nap.',
    goal: 'Take 4 helpings of Mass gainer', progress: (c) => [c.ranks.size, 4],
  },
  {
    id: 'outgrown', act: SEVEN, who: queen, title: 'It looked down',
    memo: 'This morning the Human opened the pantry door, looked down, and for the first time in its life it SAW us. It screamed. It dropped its toast. Then it ran out of its own house, and nobody even went for the toast. We watched it go down the Street. There are more of them out there. Hundreds. Slow, soft and full of lunch. Everyone, finish your shake. We are done with crumbs.',
    goal: 'Unseat the Chairman', progress: (c) => [c.world.region === 'pantry' ? (c.world.bugs?.bossDown ?? 0) : 0, 100],
  },
  {
    id: 'outside', act: EIGHT, who: queen, title: 'Through the front door this time',
    memo: 'No more gaps. No more cracks. We are going to open the door, with the handle, like people. There is a lawn across the way with a view of the whole Street. We dig there. And hear me: nobody is to bring me a crumb. I have seen what walks around out there with a sandwich inside it.',
    goal: 'Take all 5 helpings of Mass gainer', progress: (c) => [c.ranks.size, 5], offer: 'outside',
  },
  {
    id: 'raya', act: EIGHT, who: { name: 'Raya', job: 'Army ant, field sales', color: '#8a3b1c', hat: 'beret' }, title: 'You hunt like you are shopping',
    memo: 'One of you sees a human. That one runs at it. The human goes indoors and tells its friends. Terrible. My company has never had an office. We are a line, twenty metres wide, and the line walks. If it is in front of the line, it is ours. Keep up.',
    goal: 'Acquire 3 humans', progress: (c) => [caught(c), 3], offer: { trait: 'swarm' }, walksIn: true,
  },
  {
    id: 'traffic', act: EIGHT, who: { ...linda, job: 'President, Indoor Operations' }, title: 'The metal ones',
    memo: 'The metal ones have a human INSIDE. I know. I was as surprised as you. They will drive over one of us without a thought, but put ten of us in the road and they stop and make a noise. Wait. Do not blink. After a while the door opens and it comes out by itself. It is basically a tin. A heavy one. So I have started a class. Tuesdays, necks.',
    goal: 'Acquire 12 humans', progress: (c) => [caught(c), 12], offer: { rank: 'neck' },
  },
  {
    id: 'faye', act: EIGHT, who: { name: 'Faye', job: 'Fire ant, logistics', color: '#b8391f', hat: 'raft' }, title: 'Hold hands',
    memo: 'I hear an old man washed eleven of your staff down a drain. Amateurs, all twelve of you. Where I am from the river comes to the office once a year. Everybody grabs somebody. Jaw to leg, leg to jaw. Then you are not staff in the water. You are a boat.',
    goal: 'Make 4 drivers get out', progress: (c) => [c.world.traffic?.stopped ?? 0, 4], offer: { trait: 'raft' }, walksIn: true,
  },
  {
    id: 'vera', act: EIGHT, who: { name: 'Vera', job: 'Slave-maker ant, communications', color: '#6b2a2a', hat: 'megaphone' }, title: 'Your messaging problem',
    memo: 'Every time you take one, it screams, and forty others hear the truth. We do not want them to hear the truth. In my field we spray a little something. Suddenly the screaming one is a crank. The others film him and keep walking. Toward you, ideally. I brought samples.',
    goal: 'Acquire 40 humans', progress: (c) => [caught(c), 40], offer: { trait: 'propaganda' }, walksIn: true,
  },
  {
    id: 'agency', act: EIGHT, who: { name: 'The Agency', job: 'Pest control, licensed', color: '#d8c04a', hat: 'gasmask' }, title: 'QUOTE FOR WORKS',
    memo: 'Dear homeowner. Following your 61 calls we have inspected the Street and found: ants, large, wearing hats. We recommend the Full Package. Our van will attend. It carries 900 litres of soap and our best people. Kindly remain indoors. Kindly stop screaming. Payment within 30 days.',
    goal: 'Acquire 80 humans', progress: (c) => [caught(c), 80],
  },
  {
    id: 'block', act: EIGHT, who: queen, title: 'We own the block',
    memo: 'The van is a staff canteen now. The Street is quiet. The bins go out on Tuesdays, because Linda says standards matter. Tonight I climbed onto a roof, which I can do now, and I saw lights. Not a street of them. A whole sky of them, on the ground, all the way out. They call it the City. There are four million humans in it, and by now every one has seen us on the news. Good. Then we need no introduction.',
    goal: 'Close down the Agency', progress: (c) => [c.world.region === 'street' ? (c.world.bugs?.bossDown ?? 0) : 0, 100],
  },
  {
    id: 'commute', act: NINE, who: queen, title: 'The commute',
    memo: 'I have bought a park. It is in the middle of the City, it has one bench, and it is ours, because we are sitting on it. From now on I do not count ants. I count squads. A hundred to a squad. If you see one of us walking down the road out there, there are ninety-nine more you did not see. Pack the eggs.',
    goal: 'Acquire 110 humans', progress: (c) => [c.world.region === 'street' ? caught(c) : 110, 110], offer: 'commute',
  },
  {
    id: 'brick', act: NINE, who: { name: 'Brick', job: 'Army ant, site manager', color: '#8a4a1c', hat: 'crane' }, title: 'It goes up',
    memo: 'Right. So the lunch is in tall boxes, and the box has a door, and the door is shut. I have seen your lot. They run at it. Ooh, it is slippery, ooh, I fell off. My lot do not fall off. One stops, grabs the wall, and you walk on her face. Then you stop. Then somebody walks on yours. It is called infrastructure.',
    goal: 'Take over 1 address', progress: (c) => [held(c), 1], offer: { rank: 'scaffold' }, walksIn: true,
  },
  {
    id: 'cleo', act: NINE, who: { name: 'Cleo', job: "Pharaoh's ant, estate agent", color: '#d9a441', hat: 'keys' }, title: 'Location, location, location',
    memo: 'Darling, you took four buildings and you WALK HOME from them. Every night. With shopping. My family have never had one address in our lives. We have all of them. Somebody bangs on the wall, half of us pack a bag and there are two of us. Put a queen in the lobby. Put a nest in the lift. Call it a branch.',
    goal: 'Hold 4 addresses', progress: (c) => [held(c), 4], offer: { trait: 'budding' }, walksIn: true,
  },
  {
    id: 'notice', act: NINE, who: { name: 'The Mayor', job: 'Mayor, second term', color: '#b8bec3', hat: 'sash' }, title: 'NOTICE TO VACATE',
    memo: 'Citizens. I have been told that some of our finest offices are being run by ants. I have also been told that productivity is up. This is not the point. As of today the police, the fire service and the Channel 6 traffic helicopter will be taking those buildings back, one door at a time. They have asked me to say that they work out of their own buildings, with their names on, and that nobody should go there.',
    goal: 'Hold 7 addresses', progress: (c) => [held(c), 7],
  },
  {
    id: 'span', act: NINE, who: { name: 'Span', job: 'Army ant, bridges and tunnels', color: '#5a2f22', hat: 'goggles' }, title: 'Why is there a gap',
    memo: 'My cousin Link did your stream. You have squads waiting at the lights. At the LIGHTS. There is a gap, and your people look at it, and then they go round. I will show you what we do with a gap. We are the bridge. Then we move the bridge, while people are on it, because over there is slightly better. Nobody has ever complained. They were busy being a bridge.',
    goal: 'See off 4 response teams', progress: (c) => [c.world.city?.repelled ?? 0, 4], offer: { trait: 'bridges' }, walksIn: true,
  },
  {
    id: 'fizz', act: NINE, who: { name: 'Fizz', job: 'Crazy ant, electrical', color: '#c98a3c', hat: 'bolt' }, title: 'bzzzt',
    memo: 'hi hi hi. do you know the big grey box behind city hall. the warm one that hums. i was in it. there were nine thousand of us in it. it does not hum now. i do not know why we like it. nobody knows why we like it. a scientist looked into it and he does not know either. can we do another one. can we do ALL of them.',
    goal: 'Hold 13 addresses', progress: (c) => [held(c), 13], offer: { trait: 'shorts' }, walksIn: true,
  },
  {
    id: 'mayor', act: NINE, who: { name: 'The Mayor', job: 'Mayor, for now', color: '#b8bec3', hat: 'sash' }, title: 'My door is always open (it is shut)',
    memo: 'Citizens. Channel 6 is not answering, so I am shouting this. I have looked at what has worked against ants through all of history, and it is a boot. So I have hired a crane, and I have had a boot made. It is four storeys tall. It cost the whole of the parks budget, and I notice you are living in the park. I am driving it myself. Vote for me.',
    goal: 'Hold 19 addresses', progress: (c) => [held(c), 19],
  },
  {
    id: 'cityhall', act: NINE, who: queen, title: 'Madam Mayor',
    memo: 'They held a vote. There are four million humans in this City and rather more of us, so I am the Mayor now. I have a sash. My first act was to put the boot in the park, on its side, as housing. Then the phone rang. It was a man called the Governor. He asked who was in charge here. Then a woman called the Senate. Then somebody who only said "please hold for the President". I have never been so flattered. There is a whole country on this telephone, and it has just told us where it lives.',
    goal: 'Bring down the Mayor', progress: (c) => [c.world.region === 'city' ? (c.world.bugs?.bossDown ?? 0) : 0, 100],
  },
  {
    id: 'nationwide', act: TEN, who: queen, title: 'Going national',
    memo: 'I have looked at the map. There is a coast here, and a coast there, and in the middle there is a field that nobody has looked at since it was printed. I have bought the field. From now on I do not count squads. I count colonies. One of us on that map is a hundred thousand of us in real life. They tell me this country chooses its leader by votes, that there are 538 of them, and that 270 is enough. I asked what happens to the other 268. Nobody knew.',
    goal: 'Hold 22 addresses', progress: (c) => [c.world.region === 'city' ? held(c) : 22, 22], offer: 'nationwide',
  },
  {
    id: 'dusty', act: TEN, who: { name: 'Dusty', job: 'Cornfield ant, rancher', color: '#a8773a', hat: 'stetson' }, title: 'You do not eat the cow',
    memo: 'Howdy. Saw what you did to that town. Went in, ate it, left. Now, I run about four thousand head of greenfly, and I will tell you what my mother told me. You can eat the cow once. Or you can keep her warm, walk her to the good grass, keep the ladybirds off, and tickle her. She gives you sugar every day of her life. A town is a cow, ma\'am.',
    goal: 'Bring in 1 city', progress: (c) => [c.world.country?.taken ?? 0, 1], offer: { rank: 'honeydew' }, walksIn: true,
  },
  {
    id: 'tally', act: TEN, who: { name: 'Tally', job: 'Rock ant, pollster', color: '#c7a26a', hat: 'poll' }, title: 'The numbers are in',
    memo: 'Hello, have you got two minutes? You have been knocking cities down. Have you tried asking? Switch to Campaign and give out free lunch. It is slower, it costs food, and nobody hates you afterwards. The more they like us, the longer the government dithers. Also, you are waiting for everyone to agree. Nobody does that. My lot wait until the room looks full. Then we pick up whoever is left and carry them in. They always say later that it was their idea.',
    goal: 'Hold 3 cities', progress: (c) => [c.world.country?.taken ?? 0, 3], offer: { trait: 'quorum' }, walksIn: true,
  },
  {
    id: 'address', act: TEN, who: { name: 'The President', job: 'President, of all this', color: '#b8bec3', hat: 'flagtie' }, title: 'My fellow Antmericans',
    memo: 'My fellow Antmericans. Several of our cities are now "under new management". I have been on the telephone to them, and it was answered by clicking. I am sending the National Guard, the tanks from Fort Enormous, and a crop duster from a base that does not exist. They will be coming by road. If you are an ant, please do not look at the map and notice that cutting one city off cuts off everything behind it. That is for us to notice.',
    goal: 'Win 60 votes', progress: (c) => [votes(c), 60],
  },
  {
    id: 'harper', act: TEN, who: { name: 'Harper', job: 'Jumping ant, candidate', color: '#7a3b1f', hat: 'rosette' }, title: 'I am running',
    memo: 'Vote Harper. Where I am from, when the top job opens up, we all hit each other in the face with our antennae for forty days. I won. My brain shrank by a fifth, and I have never felt more ready to lead. Put one of us on the ballot in every town next door to yours. We will shake hands. We have six each. It takes a while, but you will not have to pay for lunch.',
    goal: 'Win 120 votes', progress: (c) => [votes(c), 120], offer: { trait: 'candidates' }, walksIn: true,
  },
  {
    id: 'twill', act: TEN, who: { name: 'Twill', job: 'Weaver ant, roads and seams', color: '#c9682e', hat: 'thimble' }, title: 'A stitch in time',
    memo: 'I have been looking at your roads, my love, and they come apart. One city goes, and half the country drops off the end like a sleeve. You want it sewn. I bring my own thread. It is a baby. You hold him by the middle, tap him on the head, and off he goes. Do not make that face. He likes it. He thinks he is helping, and he is.',
    goal: 'See off 5 task forces', progress: (c) => [c.world.country?.repelled ?? 0, 5], offer: { trait: 'stitched' }, walksIn: true,
  },
  {
    id: 'amber', act: TEN, who: { name: 'Amber', job: 'Honeypot ant, national reserve', color: '#d98a1f', hat: 'jar' }, title: 'I am the savings',
    memo: 'Sorry, I would get up, but I am full. That is the job. When there is plenty they fill me, and I hang from the ceiling and do not move, and when there is nothing they come and ask nicely. I hear you shut the laptop at night and half the money stops. That is no way to run a country. Hang a few thousand of us in the bank. We will not go anywhere. We cannot.',
    goal: 'Win 200 votes', progress: (c) => [votes(c), 200], offer: { trait: 'larder' }, walksIn: true,
  },
  {
    id: 'president', act: TEN, who: { name: 'The President', job: 'President, according to the President', color: '#b8bec3', hat: 'flagtie' }, title: 'I do not accept the count',
    memo: 'I have been told that 270 is more than half. I have asked for that to be looked into. In the meantime I am not leaving the house. They said, sir, it is not your house. So I have had tracks fitted to it. It now goes wherever I go. I have also found the big stamp, the one that says VETO, and I have put it on a crane. My fellow Antmericans, if you see the house coming, that is democracy.',
    goal: `Win ${COUNTRY.win} votes`, progress: (c) => [votes(c), COUNTRY.win],
  },
  {
    id: 'inauguration', act: TEN, who: queen, title: 'I do solemnly swear',
    memo: 'I put four hands on the book, to be safe. So that is Antmerica. It has my face on the money, which was not hard, as there was already an eagle on it and eagles are easy to move. It is the second house we have taken, and I notice they were both full of people who said it was theirs. Then the telephones rang. All of them. France, then Japan, then one hundred and ninety others, all asking the same thing in different voices: "Are you coming here next?" I said I would have to look at a globe.',
    goal: 'Bring down the Big White House', progress: (c) => [c.world.country ? (c.world.bugs?.bossDown ?? 0) : 0, 100],
  },
  {
    id: 'worldwide', act: ELEVEN, who: queen, title: 'I have looked at the globe',
    memo: 'I sent for a globe. It is round, which I have asked them to fix. I had it flattened, and I had it redrawn with us in the middle, because every country I telephoned had a map with itself in the middle and I did not want to look foolish. It is mostly water. Somebody will have to look into the water. Now, I am told there are eight billion humans on it. I am also told there are twenty quadrillion ants. I would like both numbers on one payslip.',
    goal: 'Hold 18 cities', progress: (c) => [c.world.country ? c.world.country.taken : 18, 18], offer: 'worldwide',
  },
  {
    id: 'stowaway', act: ELEVEN, who: { name: 'Boxy', job: 'Crazy ant, freight', color: '#5a4636', hat: 'container' }, title: 'Declare nothing',
    memo: 'You are ROWING? You have got everybody holding hands on the ocean, paddling, like it is a team day? Listen. There is a ship leaving in ten minutes. There is always a ship leaving in ten minutes. You get in the box with the bananas and you go to sleep. I have been to every port in the world and I have never once bought a ticket. Get in the box.',
    goal: 'Bring in 1 country', progress: (c) => [lands(c), 1], offer: { rank: 'freight' }, walksIn: true,
  },
  {
    id: 'union', act: ELEVEN, who: linda, title: 'About my cousins',
    memo: 'Hello. It is Linda, from the yard division. I have not wanted to make a fuss, but you keep breaking into places where I have family. I have family in Spain. I have family in Italy, and California, and Japan. All one family. Nobody has met, and nobody has ever had an argument. I could just ring them. They could just open the door. I did put this in my quarterly report. Twice.',
    goal: 'Hold 4 countries', progress: (c) => [lands(c), 4], offer: { trait: 'union' }, walksIn: true,
  },
  {
    id: 'letter', act: ELEVEN, who: { name: 'The Secretary-General', job: 'Chair, of all the chairs', color: '#b8bec3', hat: 'laurel' }, title: 'A strongly worded letter',
    memo: 'Dear Queen. The nations of the world have met, and I am pleased to say that all of them agreed, which has never happened before and has rather frightened us. We are concerned. We are gravely concerned. We are sending hovercraft, some jets, and a very large blimp full of ant spray. Nobody will be sent anywhere that it is snowing, as we have all read about how that goes. Yours, with concern.',
    goal: 'Sign 1 whole continent', progress: (c) => [c.world.earth?.signed ?? 0, 1],
  },
  {
    id: 'lemon', act: ELEVEN, who: { name: 'Citra', job: 'Lemon ant, groundskeeper', color: '#c9a227', hat: 'lemon' }, title: 'Weeds',
    memo: 'You have half a continent there. Half. I can see somebody else\'s flag from here, and do you know what I call that? I call that a weed. At home we have a garden with one kind of tree in it. Our kind. Anything else comes up, we give it a little bite and a little squirt, and it is brown by teatime. Eight hundred years we have kept it nice. People say it is the Devil\'s garden. He wishes.',
    goal: 'Hold 9 countries', progress: (c) => [lands(c), 9], offer: { trait: 'gardens' }, walksIn: true,
  },
  {
    id: 'safari', act: ELEVEN, who: { name: 'Major Rush', job: 'Driver ant, crowds', color: '#3a1f18', hat: 'headlamp' }, title: 'Everybody means everybody',
    memo: 'WHO IS THAT. Sorry. I cannot see. None of us can. We do not need to. You people send a team. You send a delegation. When my mother says we are going out, twenty million of us go out, and we are as wide as a motorway, and the elephants move. I have come to a border today and there were four of your staff there, waiting to be let in. Waiting! Turn round. Get your cousins. ALL of your cousins.',
    goal: 'Hold 13 countries', progress: (c) => [lands(c), 13], offer: { trait: 'drivers' }, walksIn: true,
  },
  {
    id: 'bull', act: ELEVEN, who: { name: 'Shaz', job: 'Bull ant, crowd control', color: '#a33b1c', hat: 'cork' }, title: 'I saw that',
    memo: 'G\'day. I have been watching you. No, really, I have, I have been following you since the airport. You did not notice. That is your problem right there. Your lot find things by bumping into them. I pick a bloke, I look at him, and I walk at him until one of us is sorry. And you get ONE sting out of a bee. You know what you get out of me? How long have you got?',
    goal: 'See off 5 coalitions', progress: (c) => [c.world.earth?.repelled ?? 0, 5], offer: { trait: 'bulldog' }, walksIn: true,
  },
  {
    id: 'frost', act: ELEVEN, who: { name: 'Crisp', job: 'Slender ant, cold storage', color: '#8a5a3c', hat: 'earmuffs' }, title: 'It is not that cold',
    memo: 'I see you stop when it snows. That is fine. Where I live the nest has ice in it, and we call that indoors. The trick is not to be warm. The trick is not to mind. There is one more continent, you know. At the bottom. It is the only one in the world that has never had any ants of its own. I think about that a lot. All that room, and nobody to queue.',
    goal: 'Sign 4 whole continents', progress: (c) => [c.world.earth?.signed ?? 0, 4], offer: { trait: 'antifreeze' }, walksIn: true,
  },
  {
    id: 'summit', act: ELEVEN, who: { name: 'The Secretary-General', job: 'Chair, of the last table', color: '#b8bec3', hat: 'laurel' }, title: 'The emergency summit',
    memo: 'Dear Queen. This is the last headed paper. Every leader we have left is now on one ship, at one round table, off the coast of Ant-arctica, because it is the only place you had not been. We have voted to stay in session until you go away. We have an icebreaker. We have one hundred and ninety-three chairs. We also have the gavel, and since nobody would stop talking we have had it made much, much bigger. Order. ORDER.',
    goal: 'Sign 6 whole continents', progress: (c) => [c.world.earth?.signed ?? 0, 6],
  },
  {
    id: 'earthed', act: ELEVEN, who: queen, title: 'Planet, singular',
    memo: 'So that is all of it. They have signed. I had them each sign six times, once for every leg. I went out this evening and stood on top of the mound, and for the first time there was nobody in any direction to be more important than. It was very quiet. Then Brenda from accounts stood up. I do not mean she spoke. I mean she stood up, on the back two, and she stayed there. She said the view was better. She asked if there was a jacket that went with it. By morning there was a queue. I have ordered twenty quadrillion suits.',
    goal: 'Bring down the Emergency Summit', progress: (c) => [c.world.earth ? (c.world.bugs?.bossDown ?? 0) : 0, 100],
  },
  {
    id: 'upright', act: TWELVE, who: queen, title: 'The suits are here',
    memo: 'Twenty quadrillion suits, and every one of them has four sleeves and two trousers, which is exactly what I asked for and has made the tailor cry. I have had the Earth carpeted. It is a sort of blue. If everybody is going to walk about on two legs with a briefcase, then I want somewhere for them to walk about IN, so I have put all of it on one floor. You will find it is mostly corridors. I am told that is the good part.',
    goal: 'Hold 28 countries', progress: (c) => [c.world.earth ? c.world.earth.taken : 28, 28], offer: 'upright',
  },
  {
    id: 'desk', act: TWELVE, who: { name: 'Brenda', job: 'Accounts, now upstanding', color: '#6b3a2a', hat: 'lanyard' }, title: 'I said the view was better',
    memo: 'Hello. Brenda. From accounts. I would just like it written down that I was first. Now everybody is up here they all want to know how you stop falling over. You do not think about it. That is all it is. You hold your coffee in one hand and your phone in the other and your bag in the other, and you still have one left for the door. I have been on two legs since Tuesday and I have already been promoted twice.',
    goal: 'Take over 1 department', progress: (c) => [depts(c), 1], offer: { trait: 'desk' }, walksIn: true,
  },
  {
    id: 'line', act: TWELVE, who: { name: 'Fordham', job: 'Leafcutter, operations', color: '#8a4a24', hat: 'visorcap' }, title: 'One job each',
    memo: 'I walked through Stationery. There was one ant making a whole stapler. By herself. From the beginning! I had to sit down. Listen to me. She does the spring. Only the spring. The next one does the bit that goes over the spring. Nobody knows what they are making and nobody has to ask. My family has been feeding a mushroom like that for fifty million years, and it has never once complained about the wait.',
    goal: 'Take over 3 departments', progress: (c) => [depts(c), 3], offer: { rank: 'assembly' }, walksIn: true,
  },
  {
    id: 'quick', act: TWELVE, who: { name: 'Greg', job: 'Human, middle manager, kept on', color: '#8fa3ad', hat: 'goldtie' }, title: 'Have you got five minutes?',
    memo: 'Hi! Greg. I used to run this floor, and you very kindly let me stay on. I have noticed that nobody here has meetings. None! You all just know what to do, and then you do it. That must be awful. So I have shown a few of your people how to book a corridor. You stand round a table and you say what you were going to do, and then you say it again slower. They have really taken to it. They will not stop, actually. If you need the corridor back, just tap on the table.',
    goal: 'Take over 5 departments', progress: (c) => [depts(c), 5],
  },
  {
    id: 'idle', act: TWELVE, who: { name: 'Des', job: 'Rock ant, strategy', color: '#b0763c', hat: 'trilby' }, title: 'I could go',
    memo: 'I do not do much. People ask what I do and I say I am in reserve. That is a real job. Four in ten of us are in reserve. We stand near the wall and we look like we are about to go somewhere. Now, I hear you have got meetings, and all the ones who DO things keep getting stuck in them. Send me. Send my lot. We will nod. We were going to be standing there anyway.',
    goal: 'Get through 4 meetings', progress: (c) => [c.world.campus?.held ?? 0, 4], offer: { trait: 'reserve' }, walksIn: true,
  },
  {
    id: 'nova', act: TWELVE, who: { name: 'Dr. Nova', job: 'Pavement ant, has been up', color: '#4a2f28', hat: 'spacesuit' }, title: 'There is an up',
    memo: 'They sent my grandmother up in 2014. In a box, to the space station, to see what she would do. She let go of the wall. She floated. She paddled about until she got hold of the wall again, and then she carried on looking for lunch. That is the whole report. I have read it every day of my life. You have run out of ground, haven\'t you? I can see it on your face. There is a lot more up there, and nobody is standing on it. I need a pad, some engines, and people who are not in a meeting.',
    goal: 'Take over 9 departments', progress: (c) => [depts(c), 9], walksIn: true,
  },
  {
    id: 'objection', act: TWELVE, who: { name: 'Pemberton, Pemberton & Son', job: 'Lawyers, for the old management', color: '#d8d2c8', hat: 'gown' }, title: 'We object',
    memo: 'To the insect. We act for the former owners of everything. Our clients have instructed us to object, in general. They object to the carpet. They object to the rocket. They object to being called former. Officers of the court will attend your departments in person, with the photocopier, and some of our clients will be coming on their chairs. Please regard this letter as having been slammed on a desk.',
    goal: 'Build 15% of the rocket', progress: (c) => [built(c), 15],
  },
  {
    id: 'email', act: TWELVE, who: { name: 'Jam', job: 'Fire ant, traffic', color: '#b2381c', hat: 'cap' }, title: 'Leave',
    memo: 'Here is a thing I know about tunnels. If there are too many of you in it, go away. That is it. That is the science. You do not say sorry, you do not squeeze past, you turn round and you leave and you do something else, and the tunnel gets dug quicker. They built little robots to check, and the robots that gave up did best. Now I look at that corridor and I see ninety people watching one person read out a list. Go AWAY. Send it to them!',
    goal: 'Build 30% of the rocket', progress: (c) => [built(c), 30], offer: { trait: 'email' }, walksIn: true,
  },
  {
    id: 'naps', act: TWELVE, who: { name: 'Winks', job: 'Fire ant, wellbeing', color: '#c4502a', hat: 'nightcap' }, title: 'Back in a minute',
    memo: 'I am so sorry, where were we. Yes. Sleep. You are all doing it wrong. You save it up and do it in one go like a human, and then you are no use to anybody for eight hours. I have had two hundred and fifty naps today. I had one while I was knocking. One minute, bang, new ant. Nobody in my whole family has ever been tired. The Queen gets six minutes, because she is the',
    goal: 'Take over 16 departments', progress: (c) => [depts(c), 16], offer: { trait: 'naps' }, walksIn: true,
  },
  {
    id: 'shred', act: TWELVE, who: { name: 'Mulch', job: 'Leafcutter, records', color: '#6a4a2c', hat: 'shreds' }, title: 'What records?',
    memo: 'Do not come any closer, please. Nobody is allowed near me, it is in my contract. I do the heap. Everything you do not want goes on the heap, and I turn it over until it is not anything any more. I have not been indoors in years. I hear you have lawyers. Lawyers need paper. They need the paper to say something. Leave a box by the door tonight. Do not wave.',
    goal: 'See off 5 objections', progress: (c) => [c.world.campus?.repelled ?? 0, 5], offer: { trait: 'shredder' }, walksIn: true,
  },
  {
    id: 'jump', act: TWELVE, who: { name: 'Captain Drop', job: 'Turtle ant, falling', color: '#1f1a18', hat: 'aviator' }, title: 'Step off the cabinet',
    memo: 'First lesson. Step off the cabinet. Do not look at me like that, step off it. Where I live the ground is a hundred feet down and it is full of fish, so when you fall out of the tree you had better fall back INTO the tree. You turn round. You point your backside where you want to go. Eighty-five in a hundred of us make it, and we do not talk about the others in front of the students. Your last boss is up there on a very expensive parachute. He thinks nobody can get at him.',
    goal: 'Build 60% of the rocket', progress: (c) => [built(c), 60], offer: { trait: 'glide' }, walksIn: true,
  },
  {
    id: 'chute', act: TWELVE, who: { name: 'Sir Reginald Vane', job: 'The last human boss', color: '#e0b48c', hat: 'goldtie' }, title: 'My terms',
    memo: 'I see. You have my building, my planet and my chair. Very well. I resign. I would draw your attention to clause nine, however, under which I leave by parachute, and the parachute is gold, and I do not have to come down. I have been up here since the merger. There is a hamper. I shall be floating about over your little launch pad and dropping filing cabinets on it, one at a time, in alphabetical order, until somebody apologises.',
    goal: 'Take over 22 departments', progress: (c) => [depts(c), 22],
  },
  {
    id: 'liftoff', act: TWELVE, who: queen, title: 'I am not wearing a seat belt',
    memo: 'I went to look at a window and I could not tell which side of the glass was us. Everybody had a tie on. Everybody was saying they would circle back. Greg went past and I called him Kevin, and he answered. So I think that is enough of that. I have been under a lawn, a sink, a street, a city and a flag, and every time I have looked up there was a bit more. Dr. Nova says it goes on. I have packed one bag. Tell them to light it. I would like to be out of the building before the next meeting starts.',
    goal: 'Finish the rocket, and ground the Golden Parachute', progress: (c) => [c.world.campus ? Math.floor(built(c) / 2 + (c.world.bugs?.bossDown ?? 0) / 2) : 0, 100],
  },
  {
    id: 'launch', act: THIRTEEN, who: queen, title: 'Wish you were here',
    memo: 'I am writing this upside down, or you are. There is no telling up here. I have gone round the whole Earth eleven times since breakfast and I own it in every direction. It is very small. It has a carpet. Dr. Nova let go of the wall and paddled about and cried a bit, and we all looked at something else. Now. There is a big round pale thing out of the other window, and it is coming closer, and I do not wish to start a rumour, but I have opened the hatch a crack and it smells of cheese.',
    goal: 'Hold 24 departments', progress: (c) => [c.world.campus ? c.world.campus.taken : 24, 24], offer: 'launch',
  },
  {
    id: 'bubble', act: THIRTEEN, who: { name: 'Pearl', job: 'Mangrove ant, breathing', color: '#3a4a52', hat: 'bubble' }, title: 'In, and hold it',
    memo: 'Don\'t breathe out! Sorry. Force of habit. Where I live the sea comes in twice a day and goes over the roof. Nobody minds. You shut the door, you sit in the good room, and you do not waste the air by talking about it. Then the sea goes away again. This is the same, except that the sea is nothing, and it does not go away. So you will want to carry the good room round with you. On your head is best.',
    goal: 'Take over 1 crater', progress: (c) => [holes(c), 1], offer: { trait: 'bubble' }, walksIn: true,
  },
  {
    id: 'drill', act: THIRTEEN, who: { name: 'Zadie Zinc', job: 'Leafcutter, dental', color: '#7a4a2a', hat: 'zinc' }, title: 'Open wide',
    memo: 'Whoever left this cheese out should be ashamed. It has a rind on it you could park on. I have looked in a few mouths since we landed and I am not surprised you are struggling. That is a leaf mouth. That is a biscuit mouth. For this you want zinc. My mother had it, her mother had it, it goes all along the edge and it never needs doing twice. Sit back. You will feel nothing, and then you will feel a small moon.',
    goal: 'Take over 3 craters', progress: (c) => [holes(c), 3], offer: { rank: 'drill' }, walksIn: true,
  },
  {
    id: 'window', act: THIRTEEN, who: { name: 'Houston', job: 'Weaver ant, on the station', color: '#b5651d', hat: 'headset' }, title: 'You have a problem',
    memo: 'Moon, this is the station. I am the bright dot going over your head. I will be the bright dot again shortly, and again after that, because I cannot stop. Each time I pass I have about a second and a half to drop something out of the door. It can be staff. It can be lunch. It cannot be both, there is only the one door. Tell me which before I get there. Over. I mean I am over. I am over you now. I was.',
    goal: 'Take over 5 craters', progress: (c) => [holes(c), 5],
  },
  {
    id: 'hop', act: THIRTEEN, who: { name: 'Skip', job: 'Jumping ant, couriers', color: '#a23b2a', hat: 'springs' }, title: 'One small step is a waste',
    memo: 'I have been watching you all WALK. On the MOON. Left, right, left, right, like you are going to the shops. Do you know what you weigh up here? Neither do I, I have not come down long enough to check. Middle legs, back legs, both at once, go. That is it. That is the training. Do look where you are going to land, because you will have a lot of time to regret it.',
    goal: 'Catch 3 capsules', progress: (c) => [c.world.moon?.received ?? 0, 3], offer: { trait: 'hop' }, walksIn: true,
  },
  {
    id: 'tenants', act: THIRTEEN, who: { name: 'The Old Tenants', job: 'Tardigrades, since 2019', color: '#b89a86', hat: 'tardigrade' }, title: 'We were asleep',
    memo: 'Hello. Something has been drilling. We came in 2019. We did not mean to. We were in a library, in a box, dried out, on a spaceship, and then the spaceship stopped very suddenly. We have been having a lie-down. You cannot boil us. You cannot freeze us. You cannot starve us. People have tried, for science. So we are not cross, but we are coming round to every one of your craters, slowly, on all eight legs, to ask you to keep it down. We have all the time there is.',
    goal: 'Take over 8 craters', progress: (c) => [holes(c), 8],
  },
  {
    id: 'moonlight', act: THIRTEEN, who: { name: 'Midas', job: 'Bull ant, nights', color: '#1d1a24', hat: 'nightshades' }, title: 'Oh, is it dark?',
    memo: 'I notice you all stop when the sun goes in. Somebody lies down, somebody says "well, that is that". I thought it was a religious thing. You do know it is all still there? There is a pattern over the whole sky at night, it is as plain as a road sign, and it comes off the Moon. And you are standing ON it. It is like living in a lighthouse and going to bed because you cannot find the switch.',
    goal: 'Take over 11 craters', progress: (c) => [holes(c), 11], offer: { trait: 'moonlight' }, walksIn: true,
  },
  {
    id: 'armour', act: THIRTEEN, who: { name: 'Rocky', job: 'Leafcutter, door staff', color: '#c9b8a0', hat: 'crystal' }, title: 'Feel that. Go on.',
    memo: 'Knock on me. Go on. That is not skin, that is ROCK. I grew it. You start off soft like everybody else, and then you get a bit bigger, and one morning you go to scratch and you cannot. My cousins get into fights all the time and it is always the ones with no coat on that do not come home. Those eight-legged gentlemen lean on a crater till it gives up. Fine. Let them lean on me.',
    goal: 'See off 4 visits', progress: (c) => [c.world.moon?.repelled ?? 0, 4], offer: { trait: 'armour' }, walksIn: true,
  },
  {
    id: 'track', act: THIRTEEN, who: { name: 'Dr. Nova', job: 'Pavement ant, has been up twice', color: '#4a2f28', hat: 'spacesuit' }, title: 'How to throw a sandwich at Mars',
    memo: 'Do you know why the rocket was so big? It was mostly for getting away from the ground. This place has hardly any ground. If you laid a rail, a long one, and put a crate on it, and everybody pushed at once, the crate would simply leave. No engine. No fire. It would go on until it met something, and I have been looking through the telescope, and there are seven more somethings. Houston can bring the rail. Eight lengths. I have already painted an arrow on the floor.',
    goal: 'Take over 14 craters', progress: (c) => [holes(c), 14], walksIn: true,
  },
  {
    id: 'compass', act: THIRTEEN, who: { name: 'Sandy', job: 'Desert ant, bearings', color: '#c98a3a', hat: 'compass' }, title: 'Turn round and look at your house',
    memo: 'Nobody told your station which way it is facing, and it shows. It has been going round looking for the door. When I was new I did not go anywhere for three days. I walked out a little, I turned round and I looked at my house. I walked out a little more, and I turned round and I looked at my house. The others laughed. The others are still out there. Let me have an afternoon with your Houston. I will bring string.',
    goal: 'Lay 3 lengths of rail', progress: (c) => [c.world.moon?.rail ?? 0, 3], offer: { trait: 'compass' }, walksIn: true,
  },
  {
    id: 'squeak', act: THIRTEEN, who: { name: 'Tremor', job: 'Leafcutter, rescues', color: '#8a3f22', hat: 'stethoscope' }, title: 'Shh',
    memo: 'Shh. Feet still. There. Did you get that? In your knees? Most people listen with their heads and it does them no good at all. When the roof comes in on one of us we do not shout, there is nobody to hear it, we squeak, and it goes through the floor, and somebody comes and digs. I have dug out hundreds. So I know what one of ours sounds like under a floor. That is not one of ours. That is very big. And it is chewing.',
    goal: 'Lay 5 lengths of rail', progress: (c) => [c.world.moon?.rail ?? 0, 5], offer: { trait: 'squeak' }, walksIn: true,
  },
  {
    id: 'cheese', act: THIRTEEN, who: { name: 'The Big Cheese', job: 'Cheese mite, landlord of the Moon', color: '#e8c25a', hat: 'cheese' }, title: 'Who do you think made the holes?',
    memo: 'So. You are the little people who have been eating my house. I have lived in this cheese for four billion years. I have eaten it from the inside, one tunnel at a time, and I had it just how I like it. Every crater you have got a flag in, I dug. I started the size of a full stop. I have not stopped since. You had a landlord once before, I am told, on a doorstep. I am not on a doorstep. I am underneath you. I will be up directly.',
    goal: 'Take over 19 craters', progress: (c) => [holes(c), 19],
  },
  {
    id: 'mooned', act: THIRTEEN, who: queen, title: 'I can see our house from here',
    memo: 'I had them turn my chair round so I could look at it. You can put your thumb over it. The lawn is under there somewhere, and the first crumb. I counted, and I could not remember which of you was there. I think it was all of you. They want me to push the button on the rail, and I said nobody pushes a button when I am looking at something, and everyone was very quiet, and then Skip fell over. All right. There are seven more out there and they have nobody in them who knows what they are for. Stand back. Mind the crate. Push.',
    goal: 'Finish the rail, and beat the Big Cheese', progress: (c) => [c.world.moon ? Math.floor((c.world.moon.rail / MOON.rails) * 50 + (c.world.bugs?.bossDown ?? 0) / 2) : 0, 100],
  },
  {
    id: 'depart', act: FOURTEEN, who: queen, title: 'We have had a letter from Mars',
    memo: 'They have sent the sandwich back. Not eaten, not even unwrapped, and a card with it that says NOT KNOWN AT THIS ADDRESS. I have never been so insulted by a planet. I asked how far away it was and somebody told me a number, and I asked Legal to do something about the number. They have folded it. All of it, the whole of space, with a crease down the middle, and you can walk it now in an afternoon. Get your coats. I shall want a window seat.',
    goal: 'Hold 22 craters', progress: (c) => [c.world.moon ? c.world.moon.taken : 22, 22], offer: 'depart',
  },
  {
    id: 'wings', act: FOURTEEN, who: { name: 'Bridget', job: 'Garden ant, just married', color: '#2b2320', hat: 'veil' }, title: 'I have only got them till tonight',
    memo: 'Do you like them? They are real. You get one pair, you get one day, and everybody you have ever met comes out of the ground at the same moment to wave you off. Then you go up. Nobody tells you where. You pick a bit of ground nobody else wants, and you pull your own wings off, and you start. My sisters all went to other gardens. I looked up, and I thought, well, that is a bigger garden.',
    goal: 'Take over 1 world', progress: (c) => [worlds(c), 1], offer: { trait: 'wings' }, walksIn: true,
  },
  {
    id: 'garden', act: FOURTEEN, who: { name: 'Fern', job: 'Farming ant, planets', color: '#6b4a2a', hat: 'sprout' }, title: 'Who has been watering this?',
    memo: 'Nobody, that is who. Look at the state of it. It is all rust. I have seen window boxes with more ambition. Where I am from we do not find a house, we plant one. You push the seed into a crack, you do your business on it, excuse me but you do, and you wait, and one day it is big enough to have a kitchen. A planet is only a big crack. Give me a bucket and look the other way.',
    goal: 'Take over 3 worlds', progress: (c) => [worlds(c), 3], offer: { rank: 'garden' }, walksIn: true,
  },
  {
    id: 'charter', act: FOURTEEN, who: { name: 'Miss Post', job: 'Head of Everything Else', color: '#4a3b52', hat: 'clipboard' }, title: 'What is it all FOR?',
    memo: 'I have got five worlds on my desk and nothing in the box marked PURPOSE. You cannot just have a planet. It has to be for something. It can be a mine, and make money. It can be a shipyard, and everybody lands on the next one faster. It can be a fort, and look after the ones next to it. It cannot be all three, I only have the one box. Tap one of ours and tell me. I will wait. I have a pen.',
    goal: 'Take over 5 worlds', progress: (c) => [worlds(c), 5], walksIn: true,
  },
  {
    id: 'comet', act: FOURTEEN, who: { name: 'Nettie', job: 'Plant ant, trapping', color: '#8a5a2a', hat: 'net' }, title: 'Nobody move',
    memo: 'Something goes past here every minute or so. Big, wet, on fire at one end. You have all been standing there going ooh. At home, when something goes past, we have got it by the leg before it has finished going past. You build a floor with holes in it, and everybody gets in a hole and opens their mouth, and then you do the hard part, which is nothing. If you see one before the floor is ready, tap it. Quick. Tap it!',
    goal: 'Take over 7 worlds', progress: (c) => [worlds(c), 7], offer: { trait: 'trap' }, walksIn: true,
  },
  {
    id: 'termites', act: FOURTEEN, who: { name: 'Mr. Mound Senior', job: 'Termite, chairman, Mound & Sons', color: '#d8c09a', hat: 'termite' }, title: 'We were here first',
    memo: 'Good morning. I represent Mound and Sons. We are builders. We were putting up towers with air conditioning when your lot were still wasps. We have had an understanding with the ants for a hundred million years, and the understanding is that you come in through the wall and eat my nephews. We moved out here for the QUIET. I see you have brought flags. Very well. My sons will be round. I have eleven million sons, and they have all got the day off.',
    goal: 'Take over 10 worlds', progress: (c) => [worlds(c), 10],
  },
  {
    id: 'queens', act: FOURTEEN, who: { name: 'Harper', job: 'Jumping ant, acting queen', color: '#a23b2a', hat: 'tiara' }, title: 'I won it in a fight',
    memo: 'Do not tell HER I said this. One queen is not enough. It takes the post four hours to get to Neptune and by then the answer is wrong. In my family, when the job comes up, whoever wants it has a fight in the corridor, and it lasts about a month, and then you are the queen. You do get a bit stupider. They measured it. I used to do sums! But you would not believe how much people do for you. Put one of us on every world.',
    goal: 'Take over 13 worlds', progress: (c) => [worlds(c), 13], offer: { trait: 'queens' }, walksIn: true,
  },
  {
    id: 'plug', act: FOURTEEN, who: { name: 'Norman', job: 'Turtle ant, front door', color: '#3a3a42', hat: 'doorhead' }, title: 'No',
    memo: 'No. Sorry, that is just what I say. I am a door. I have got the head for it, look, it is flat, it is exactly as big as the hole. Somebody comes along, I put my head in the hole, and then there is not a hole. They knock on it. I do not mind. If it is one of ours they tickle me a certain way and I back up. It is steady work. You have got sixteen front doors out here and nobody in any of them.',
    goal: 'See off 5 visits', progress: (c) => [c.world.space?.repelled ?? 0, 5], offer: { trait: 'plug' }, walksIn: true,
  },
  {
    id: 'thorns', act: FOURTEEN, who: { name: 'Barb', job: 'Spiny ant, catering', color: '#2a2a2e', hat: 'spikes' }, title: 'I have been eaten before',
    memo: 'Twice. You get about a second of it. It goes dark, it goes warm, and then somebody makes a face, and there you are back on the leaf, a bit damp. It is all in the back. Hooks. Go on, feel, mind your fingers. I only bring it up because three of the stars have gone out. Over there, look, low down. They have not gone out. There is something long standing in front of them, and it is sniffing.',
    goal: 'Take over 17 worlds', progress: (c) => [worlds(c), 17], offer: { trait: 'thorns' }, walksIn: true,
  },
  {
    id: 'anteater', act: FOURTEEN, who: { name: 'The Great Anteater', job: 'The only one there is', color: '#8a8078', hat: 'anteater' }, title: 'Oh, there you are',
    memo: 'Mm. Hello. Do not get up. I have been following the smell since you were a very small hole in a lawn. I thought, no, leave it, let it get bigger. There was a kitchen. There was a city. I was very good about it. I had a comet. And now look at you, all in one place, all the way out to Neptune, and standing up, so you do not catch in the throat. You have done so well. I am so proud. Hold still.',
    goal: 'Take over 20 worlds', progress: (c) => [worlds(c), 20],
  },
  {
    id: 'home', act: FOURTEEN, who: queen, title: 'I want to see all of it',
    memo: 'It has gone. It spat out a moon and went off with its nose in the air. And that is seven planets, and there are no more, I had them check behind Neptune. So I said, take me back. Farther. I want to see all of it at once. And they took me back until the Sun was a dot, and then the dot was a crumb, and I looked at it for a long time. I know that crumb. There is a bootprint next to it. There is a step, and a door, and grass as high as anything. And there is somebody very big, bending down to look at us. Do you know, I think it is one of us? Wave.',
    goal: 'Take all seven planets, and beat the Great Anteater', progress: (c) => [c.world.space ? Math.floor((c.world.space.planets / 7) * 50 + (c.world.bugs?.bossDown ?? 0) / 2) : 0, 100],
  },
];

/** Beats that older saves have never heard of, in order. */
export const ADDED_IN_3 = ['stella', 'headhunters', 'vic'];
export const ADDED_IN_4 = ['link'];
export const BISCUIT_CHUNKS = 80;
export const beatIndex = (id: string) => BEATS.findIndex((b) => b.id === id);
/** The beat that introduces something, or -1. */
export function introducedBy(id: RankId | TraitId | 'digging' | Door): number {
  return BEATS.findIndex((b) => b.offer && (b.offer === id || (typeof b.offer === 'object' && Object.values(b.offer)[0] === id)));
}
