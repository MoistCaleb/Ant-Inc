import type { Colony } from './sim/colony';

/** What kind of company this is by now. */
export function stage(c: Colony): string {
  const n = c.world.count;
  const { space } = c.world;
  if (space) return space.seen !== undefined ? 'Everywhere' : c.world.bugs?.evicted ? 'Not for eating' : space.planets > 3 ? 'Most of the planets' : space.taken > 4 ? 'An interplanetary concern' : 'Now with a window seat';
  if (c.world.moon) return c.world.moon.fired !== undefined ? 'Shipping to all planets' : c.world.bugs?.evicted ? 'Landlord of the Moon' : c.world.moon.taken > 9 ? 'A dairy, technically' : 'Now with less gravity';
  if (c.world.campus) return c.world.campus.launched !== undefined ? 'Going up' : c.world.bugs?.evicted ? 'Management' : c.world.campus.taken > 9 ? 'A very large meeting' : 'Now standing up';
  if (c.world.earth) return c.world.bugs?.evicted ? 'The Earth' : c.world.earth.signed > 2 ? 'Most of the Earth' : 'Now in several languages';
  if (c.world.country) return c.world.bugs?.evicted ? 'The government' : c.world.country.votes > 150 ? 'The leading party' : 'Running for everything';
  if (c.world.city) return c.world.bugs?.evicted ? 'City Hall' : c.world.city.taken > 9 ? 'Your landlord' : 'Now leasing';
  if (c.world.region === 'street') return c.world.bugs?.evicted ? 'The only business on the block' : 'Now hiring humans';
  if (c.world.region === 'pantry') return c.ranks.size > 3 ? 'Too big to fail' : 'Head office, Pantry';
  if (c.world.region === 'kitchen') return c.world.bugs?.evicted ? 'A household name' : 'Head office, Kitchen';
  if (c.world.bugs?.evicted) return 'An Antmerican institution';
  if (n < 14) return 'A startup in a hole';
  if (n < 60) return 'A small business';
  if (n < 165) return 'A growing business';
  if (n < 600) return 'A corporation';
  if (n < 1500) return 'An Antune 500 company';
  return 'A multinational';
}

/** Share price in crumbs. It follows staff, income and history. */
export const sharePrice = (c: Colony) => 1 + c.world.count * 0.06 + Math.sqrt(c.foodRate) * 2.2 + Math.sqrt(c.earned) * 0.05;

const fmtish = (n: number) => n.toLocaleString();
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const NAMES = ['Kevin', 'Brenda', 'Gary', 'Todd', 'Denise', 'Carl', 'Linda from Payroll', 'Big Steve', 'Janet', 'Doug'];
const FILLER = [
  'Study finds ants can lift 50 times their own weight, still asked to stay late',
  'Economists: the hole is only getting deeper, and that is good',
  'Queen named Boss of the Year for the only year on record',
  'Antmerican Dream now available in crumb size',
  'Picnic season forecast raised to "strong buy"',
  'Grasshopper files for bankruptcy again',
  'Office plant discovered to be a plant',
  'HR reminds staff that the scent trail is not for personal messages',
  'Five-day week rejected, nobody knows what a day is',
  'Casual Friday cancelled: nobody owns clothes',
];

/** A headline about what is really going on, most of the time. */
export function headline(c: Colony): string {
  const w = c.world;
  const real: string[] = [];
  const n = pick(NAMES);
  const { city } = w;
  if (w.banks?.built) real.push('Bridge opens downstream. Bridge is Gary', 'Staff asked to stop walking on staff, except where it saves time', `${w.banks.built} living ${w.banks.built === 1 ? 'bridge' : 'bridges'} built, no planning permission sought`);
  const { country } = w;
  const { earth } = w;
  const { campus, moon, space } = w;
  if (space) {
    const own = space.list.filter((a) => a.state === 'ours');
    const planets = own.filter((a) => a.trade === 'planet');
    real.push('Space folded. Legal "would do it again"', `${n} posts letter to Neptune, meets it on the way back`, 'Sun asked to keep it down', 'Pluto asks if this is about the planet thing', 'Vacuum of space found to be mostly vacuum');
    if (own.length) real.push(`${pick(own).name} opens for business, closes for lunch`, `${pick(own).name} complains about noise from ${pick(own).name}`);
    if (planets.length) real.push(`${pick(planets).name} under new management, still round`, `${planets.length} ${planets.length === 1 ? 'planet' : 'planets'} down, ${7 - planets.length} to go`);
    if (space.count(1)) real.push('Shipyard launches ship, asks for it back');
    if (space.count(2)) real.push('Fort reports quiet night. It is always night');
    if (space.caught) real.push(`${fmtish(space.caught)} ${space.caught === 1 ? 'comet' : 'comets'} caught, wishes to be processed in order`, 'Stargazers complain comet was "just getting good"');
    if (space.repelled) real.push('Termites call for talks, bring eleven million delegates', 'Card left on Mars: "Sorry we missed you"');
    if (w.traits.garden > 1) real.push('Mars in bloom. Hay fever reported on both moons');
    if (w.traits.queens) real.push('Acting queens refuse to say who they are acting for');
    if (w.traits.plug) real.push('Front door promoted');
    if (w.bugs?.list.some((b) => b.type.boss)) real.push('Something long is blocking the view');
    if (space.seen !== undefined) real.push('Universe looks familiar, says Queen', 'Large ant waves back');
  } else if (moon) {
    const own = moon.list.filter((a) => a.state === 'ours');
    const dark = own.filter((a) => moon.dark(a)).length;
    real.push('Moon confirmed to be cheese. Scientists "need a minute"', 'Staff weigh a sixth of what they did, still file for the bigger chair', `${n} drops coffee, expects it back Thursday`, 'Tides on Earth now by appointment', 'Cow lands safely, declines interview');
    if (own.length) real.push(`${pick(own).name} opens. Smell reported from orbit`, `${pick(own).name} voted best crater by the people in it`, 'Crackers up 900% on news of cheese');
    if (dark && !w.traits.moonlight) real.push('Night falls. Staff lie down where they are');
    if (w.traits.moonlight) real.push('Night shift finds its own way home, by the Moon, on the Moon');
    if (moon.received) real.push(`${fmtish(moon.received)} ${moon.received === 1 ? 'capsule' : 'capsules'} received, none of them where they were meant to be`, 'Station passes over again, waves again');
    if (moon.repelled) real.push('Tardigrades ask for quiet, ask again, slowly', 'Rover collects sample of staff, asked to put it back');
    if (moon.rail && moon.fired === undefined) real.push(`Launch rail ${moon.rail} of 8 lengths long, points at Mars "roughly"`);
    if (moon.fired !== undefined) real.push('Mars asked to sign for a parcel');
    if (w.traits.hop) real.push('Staff asked to stop jumping over the boss');
  } else if (campus) {
    const own = campus.list.filter((a) => a.state === 'ours');
    real.push('Earth carpeted. Birds "adjusting"', 'Trouser demand up twenty quadrillion pairs', `${n} asks which hand is for shaking, is told "yes"`, 'Dress code now: dressed', 'Ants and former managers "impossible to tell apart", say both');
    if (own.length) real.push(`${pick(own).name} restructured, then restructured back`, `${pick(own).name} wins award from ${pick(own).name}`);
    if (campus.held) real.push(`${fmtish(campus.held)} meetings held, minutes of all of them lost`, 'Meeting to reduce meetings runs over', 'Corridor 4 closed for alignment');
    if (campus.pad) real.push(`Rocket ${Math.floor(campus.rocket * 100)}% built, 100% discussed`, 'Launch pad gets its own car park', 'Astronaut job advert asks for "own suit". Everybody applies');
    if (campus.repelled > 1) real.push('Photocopier escorted from the building, again');
    if (w.traits.naps) real.push('Productivity soars as whole company falls asleep for one minute');
  } else if (earth) {
    const own = earth.list.filter((a) => a.state === 'ours');
    const [north, south] = earth.winters;
    real.push('Globe redrawn, everybody else now "off to one side"', 'Shipping delayed: containers "already occupied"', 'Time zones merged into one, called "now"', 'World leaders agree on something, ask what to do next');
    if (own.length) real.push(`${pick(own).name} signs. Anthem replaced with clicking`, `${pick(own).name} tourism slogan now "You live here"`, 'Passport queues abolished, along with passports');
    if (earth.signed) real.push(`${earth.signed} of 7 continents now one department`, 'Local ants "had been waiting to be asked"');
    if (north > 0.5) real.push('Snow in the north. Humans cancel everything, including the war');
    if (south > 0.5) real.push('Winter in the south, sheep unavailable for comment');
    if (earth.repelled > 1) real.push(`Coalition number ${earth.repelled} returns home early, on foot`);
    if (w.traits.antifreeze) real.push('Penguins ask what the hats are for');
  } else if (country) {
    const own = country.list.filter((a) => a.state === 'ours');
    real.push('Middle of nowhere now the middle of everything', 'Eagle asked to move, moves', 'Poll: 51% of voters "did not realise the candidate was ants"', 'Government map discovered to be upside down');
    if (own.length) real.push(`${country.votes} votes in. Experts call it "a lot of ants"`, `${pick(own).name} reports shorter queues, more antennae`);
    if (country.approach === 'campaign') real.push('Free lunch turns out to be free, nation suspicious');
    if (country.approval > 0.6) real.push('Queen polls ahead of soup');
    if (country.approval < 0.4) real.push('Approval falls. Queen: "Of what?"');
    if (own.some((a) => a.cut)) real.push('Motorists report country "comes apart in the middle"');
    if (w.traits.candidates) real.push(`Candidate ${n} shakes six hands at once`);
    if (country.repelled > 1) real.push(`${country.repelled} task forces sent, none posted back`);
  } else if (city) {
    real.push('Mayor denies there are ants, while standing on one', 'Commuters praise new management: "It is quicker if they carry you"', 'Bench in park now worth nine million', 'Lift out of order, contains nest');
    if (city.taken) real.push(`Queen & Co. now holds ${city.taken} of 26 addresses, rent "due immediately"`, `${pick(city.list.filter((a) => a.state === 'ours')).name} staff told nothing will change, then carried out`);
    if (city.owns('fire')) real.push('Fire Station 9 under new management, pole "very popular"');
    if (city.owns('tv')) real.push('Channel 6: "There are no ants. Ants are great. Buy crumbs"');
    if (city.owns('exchange')) real.push('Stock Exchange closes up, down and sideways');
    if (city.repelled > 1) real.push(`${city.repelled} response teams described as "catered lunch"`);
  }
  if (w.bugs?.eaten) real.push(`${n} "let go" by local predator, desk already reassigned`, `${w.bugs.eaten.toLocaleString()} staff lost to competitors, morale described as "present"`);
  if (w.bugs?.kills) real.push(`Hostile acquisition number ${w.bugs.kills.toLocaleString()} closes, described as "delicious"`);
  if (w.survey) real.push('Market research team enters the mist, expenses pending');
  if (w.surveys > 2) real.push(`${Math.round(w.explored * 100)}% of the ${w.place.name} now charted, 100% of it claimed`);
  if (w.region === 'street' && w.bugs) {
    real.push('Large ants "probably a promotion for something", says man, last seen Tuesday', 'House prices fall. Ants: "Good"', 'Joggers reminded that they are not, in fact, faster', 'Doorbell footage goes viral, camera also eaten');
    if (w.bugs.kills) real.push(`Queen & Co. acquires ${w.bugs.kills.toLocaleString()} humans, promises "no changes for customers"`, 'Human still on phone while being carried off, says call "going well"');
    if (w.bugs.escaped) real.push(`${w.bugs.escaped.toLocaleString()} humans now indoors holding a slipper`);
    if (w.traffic?.stopped) real.push('Self-driving car arrives at work alone, gets promoted');
  }
  if (w.region === 'pantry') real.push('Tins found to contain soup, more tins ordered', 'Nefer reports kitchen "running itself", asks nobody to check', 'Best-before dates described as "a suggestion"');
  if (c.ranks.size) real.push(`Average employee now ${w.traits.size.toFixed(1)} times the size, chairs being replaced`, `${n} unable to fit through own office door`, 'Human doctors advise against vanilla. Ant doctors do not');
  if (w.human?.paw) real.push('Purring heard in boardroom', 'Large paw "just checking in" with staff');
  if (w.human && !w.human.paw) real.push('Large shoe described as "a market correction"', 'Human opens fridge, sees nothing, closes fridge');
  if (w.human?.crushed && !w.human.paw) real.push(`${n} flattened in latest restructuring, now fits under any door`, `Shoe-related absences reach ${w.human.crushed.toLocaleString()}`);
  if (w.region === 'kitchen') real.push('Yard division reports record quarter, Linda reports it twice', 'Floor "suspiciously clean", say experts', 'Middle Manager seen eating department budget');
  if (w.region === 'kitchen' && w.bugs?.evicted) real.push('Automation automated: robot now a break room');
  if (c.weather === 'cold') real.push('Cold snap hits hatchery, analysts blame weather');
  if (c.weather === 'heat') real.push('Heatwave: staff reminded that shade is a benefit');
  if (c.weather === 'rain') real.push('Rain washes out roads, commuters furious');
  if (c.war && !c.war.taken) real.push('Consolidated denies raid while holding our sandwich', `${c.war.kills.toLocaleString()} rivals beaten in ongoing "negotiations"`);
  if (c.war?.taken) real.push('Consolidated staff welcomed to the family, given lanyards');
  if (c.full) real.push('Office space shortage: staff now stacked', 'Queen on housing crisis: "Dig"');
  if (c.biscuit) real.push('Biscuit market crashes into yard');
  if (!c.laying) real.push('Hiring freeze enters effect, eggs told to wait');
  if (c.bought) real.push('Very large new colleagues asked not to lean on the sky', 'Regina Grand praises onboarding, sits on it', `Company now ${c.bought + 1} sizes, all of them "medium"`);
  if (c.bid) real.push('Shareholders told offer is "one crumb", ask which crumb', 'Very big lawyer seen reading very small print');
  if (w.count > 100) real.push(`${n} is Employee of the Month, wins one crumb`, `Payroll reaches ${(w.count * (city?.squad ?? 1)).toLocaleString()} ants, wages remain zero`);
  return Math.random() < 0.65 && real.length ? pick(real) : pick(FILLER);
}
