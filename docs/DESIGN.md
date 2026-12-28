# Game design: working title "Queen & Co."

Status: second draft. Decided: corporate parody, no prestige (section 10), clean 3D,
upgrades as a headline feature. Economy numbers come from a rough model and still need playtesting.

## 1. The game in one paragraph

You are management of an ant colony run as a corporation. You never control a single ant.
You hire, set quotas, dig, upgrade and issue scent "memos", and a swarm of ants that think
for themselves carries out the plan. One nervous worker becomes thousands. You expand across
the backyard, absorb rival nests, and finally acquire the House.

### Pillars (use these to settle arguments)

1. **The swarm is the show.** Every important upgrade is visible on the map.
2. **Guide, don't command.** The player shapes conditions; the ants decide.
3. **Distance is the enemy.** Food runs out nearby, so growth means solving logistics.
4. **Always a decision soon.** A meaningful choice at least every few minutes.
5. **Upgrades change the picture.** You should be able to tell what someone bought by looking.
6. **It ends.** There is a final goal, not an infinite treadmill.

## 2. Why it stands apart

Other ant incrementals already have autonomous foraging, pheromone trails, bosses and prestige.
Ours differs in three ways:

- **Branch offices:** conquered rival nests become working nests of yours. Taking territory
  shortens trips, so combat feeds directly into the economy.
- **Quarterly targets:** short goals followed by a pick-one-of-three perk, so runs differ.
- **Management as gameplay:** quotas and memos give an active player something better to do
  than click.

## 3. Loops

| Timescale | What the player does |
|---|---|
| Seconds | Watch trails form, drop a memo, react to a threat |
| 1-3 minutes | Buy an upgrade or chamber, adjust quotas |
| 5 minutes | A quarter ends: check the target, choose a perk |
| 20 minutes | A year ends: face a boss |
| About an hour | Finish a region and move up to a bigger one |
| About 8-10 hours | Acquire the House |

## 4. Economy

### Currencies

| Currency | Source | Spent on |
|---|---|---|
| Food | Foraging, kills | Eggs, all upgrades |
| Soil | Diggers | Chambers |

Three is the limit. A new mechanic must use one of these.

### The formula everything hangs on

    food per second = foragers x carry x efficiency / round-trip time
    round-trip time = 2 x distance / speed + handling time

Income is **not** a hidden number: it is food physically arriving at the nest. Efficiency is the
share of ants actually on a productive trail. Each term is something the player can improve:

- foragers: hatch more, change quotas
- carry: haulers, stronger jaws
- efficiency: scouts, better trails, memos
- distance: branch offices, bridges, tunnels
- speed: worn-in trails, upgrades

### Population: cheap ants, expensive space

Most incrementals raise the price of each unit bought. That cannot produce thousands of ants:
at 15% growth per unit, the thousandth costs an absurd amount. So eggs stay cheap (about 3 food)
and **housing** is the scaling cost.

    housing cap at level L  = 10 x 1.6^L
    housing cost at level L = 15 x 2.4^L    (soil)

Cost outgrows capacity, so each level is slower than the last until upgrades catch it up.

### Modelled first run

A rough second-by-second model that always buys the cheapest thing available gives:

| Minute | Ants | Food per second | Total food | Purchases so far |
|---|---|---|---|---|
| 2 | 16 | 1.1 | 93 | 6 |
| 5 | 33 | 1.6 | 275 | 12 |
| 10 | 65 | 5.1 | 1,300 | 24 |
| 20 | 270 | 28 | 10,500 | 41 |
| 35 | 690 | 137 | 77,000 | 57 |
| 60 | 1,760 | 766 | 707,000 | 74 |

The longest wait between purchases is a little over 4 minutes, near the end. An earlier version of
these prices reached about 18,000 ants in an hour, so housing growth is the most sensitive number.
An automatic player on the real game (`npm run pace`) reached about 65 ants at 10 minutes and
170-375 at 20, close to this table, with no wait over two minutes in the first half hour. It had
bought every breakthrough built so far by minute 30, so the later ones need to fill the second half.

The model assumes fixed job shares and trail efficiency. It covers the five economic lines and the
breakthroughs, but not combat lines, executive decisions, perks, bosses or real ant movement. The
swarm prototype must replace those assumptions with measurements. Later runs, helped by Shares,
are where the colony reaches 5,000.

**Past 5,000 (built).** 5,000 is only how many ants walk about on screen. The nest goes on down to 35 floors, each with 60% more
room. Extra ants make everyone on screen stand for several, and loads of food and soil grow with the square root of that, so
twice the ants bring home about 40% more.

There is **no starvation**. Running out of food stops hatching but never kills ants. Losing
progress while away feels bad and adds little.

## 5. The swarm

### How an ant thinks

1. Wander outward from the nest, keeping track of the way home by dead reckoning, as real ants do.
2. On finding food, pick some up and head home, laying a "food this way" scent.
3. Other ants that smell the food scent tend to follow it to the source.
4. Scents fade, so exhausted sources are forgotten and shorter routes win naturally.
5. An alarm scent draws soldiers and scatters workers.

Only ants carrying food lay a trail, and they always know the way home. That rules out ants
reinforcing their own loops and marching in circles forever. Ants also remember their last good
source and go straight back to it. About one trip in eight ignores trails and explores.

Trails should look like real ant trails: narrow, winding columns with loose lanes in each
direction, where neighbouring routes merge and ants pause to touch antennae. The lie of the land
bends every walk home the same way, so ants from one source share one path. The worn path carries
the look; the scent glow stays faint.

### Castes

| Caste | Strength | Weakness |
|---|---|---|
| Worker | Forages and digs; flexible | Average at everything |
| Scout | Fast, wide search, finds new food | Carries nothing |
| Hauler | Carries 5x, moves big items | Slow, takes more housing |
| Soldier | Fights and guards trails | Earns nothing |
| Engineer | Builds bridges and tunnels | Earns nothing |

The player sets a percentage quota per caste; hatching moves the colony toward it.

### Memos (the active tool)

Limited charges that refill over time. They are placed on the map and fade.

- **Opportunity:** attracts foragers
- **Restricted area:** repels ants, useful around predators
- **All hands:** rallies soldiers

Memos should give an attentive player roughly 25% more, never be mandatory.

## 6. Upgrades

Upgrades are the main reward, so they come in four layers with different jobs.

| Layer | Job | How many | Lost on moving up? |
|---|---|---|---|
| Ranks | Steady growth, always something to save for | 5 lines, 46 ranks; combat lines later | No |
| Breakthroughs | Change how the swarm behaves | 6 built, about 12 planned | No |
| Executive decisions | Pick one of two; defines the run | 5 | No |
| Quarterly perks | Random draft of one from three (section 7) | About 30 | No |

Rules for every upgrade:

- **It is a real ant trait.** Each one names its species and a true, checked fact. No invented powers.
- **It must pay off in the real swarm.** Automated tests measure this; two early ideas failed and
  were redesigned.

- It states its real effect ("trip time 11.2s to 10.1s"), not just a percentage.
- Buying it causes something visible within a few seconds.
- No traps: everything is useful, and choices differ in style, not in strength.
- Ranks cost food and grow about 2.5x each time.

### Ranks (built)

| Trait | Species | Each rank | First cost | What you see |
|---|---|---|---|---|
| Driver queen | Driver ant | +25% egg laying | 6 | More brood |
| Zinc-edged jaws | Leafcutter ant | +25% food per load | 12 | Bigger crumbs |
| Mega-nest diggers | Leafcutter ant | +25% soil per load | 50 | Mound grows faster |
| Silver stride | Saharan silver ant | +10% speed | 900 | Silver hairs spread over their backs |
| High-definition antennae | Florida carpenter ant | +35% smell range, +8% food quality | 200 | Finds food from further off |

### Breakthroughs

Built:

| Cost | Trait | Species | Effect |
|---|---|---|---|
| 60 | Tandem running | Rock ant | Foragers lead nestmates to food; ants that know the way walk there 50% faster |
| 500 | Sunbathing | Red wood ant | Brood on the warm mound: hatches twice as fast, 50% more laying |
| 1,200 | Social stomach | Most ants | 50% more food per trip, carried in swollen amber bellies |
| 5,000 | Trunk trails | Leafcutter ant | Worn paths become roads, up to 40% faster |
| 25,000 | Living bivouac | Army ant | Ants hang in curtains inside the nest: 40% more room |
| 45,000 | Team haul | Longhorn crazy ant | Six ants carry a giant chunk worth three loads each |

Planned. Facts still need checking before they go in the game:

| Trait | Species | Idea |
|---|---|---|
| Fungus farm | Leafcutter ants | Steady food with no travel |
| Aphid herding | Garden ants | Living food sources to guard |
| Living larders | Honeypot ants | Storage, longer offline earnings |
| Trap jaws | Trap-jaw ants | Snap attack; fling themselves out of danger |
| Acid spray | Wood ants | Ranged attack |
| Exploding workers | Exploding ants | Last-ditch defence that costs an ant |
| Battlefield medics | Matabele ants | Wounded soldiers carried home and healed |
| Living doors | Turtle ants | Flat-headed guards block raids |
| Living bridges and rafts | Army ants, fire ants | Cross gaps; survive floods |
| Weaver nests | Weaver ants | Outposts sewn from leaves |
| No-entry signs | Pharaoh ants | Repellent scent marks empty routes |
| Supercolony | Argentine ants | Branch offices share everything |

### Executive decisions

Free once a department has enough breakthroughs. Choose one; the other is gone for this run.

| Department | Option A | Option B |
|---|---|---|
| Logistics | **Just in time:** ants run faster the shorter the trip | **Bulk freight:** ants carry more the longer the trip |
| Human Resources | **Mass hiring:** 50% more housing, ants 20% weaker | **Head-hunting:** 25% fewer ants, each 60% better |
| Facilities | **Headquarters:** chambers in the main nest are stronger | **Franchise:** one more branch office slot |
| Security | **Deterrence:** predators avoid guarded trails | **Acquisitions:** kills pay triple food |
| R&D | **Micromanagement:** twice the memo charges | **Self-managing teams:** no memos, but trails are far stronger |

Combinations should feel like company styles: Bulk freight + Franchise is a sprawling shipping
giant; Just in time + Headquarters is a small, fierce local firm.

### Nest chambers

Built with soil and visible in the cutaway: Queen's Office (hatch speed), Housing (population),
Pantry (food storage and offline cap), Lab (memo charges), Barracks (soldier strength), and
Fungus Farm (steady food with no travel, unlocked later).

### How upgrades tell the story (built)

Nothing is bought from an open shop. The colony meets one specialist at a time, and each brings one
ability. The full script lives in `src/sim/story.ts`.

1. **Goal:** the panel shows one thing to work toward, such as "Grow to 60 ants".
2. **Trouble:** something changes in the world. A cold snap slows eggs, heat slows ants, rain washes
   away scent, floods take rooms. Trouble is mild, visible, and ends when the lesson is learned.
3. **Arrival:** a specialist of a real species walks in from the edge of the map.
4. **Memo:** they explain the problem in their own voice, with one true fact, and make an offer.
5. **Payoff:** the trouble clears, and they join the staff list, where their ability can be ranked up.

| Act | Beats | Ends with |
|---|---|---|
| One: The startup | The Queen, Aunt Dory's letter, first chamber, Zinnia, Tandy, Sexton, Stella | A working nest |
| Two: Growing pains | Flora, Rufus (cold), headhunters, Vic, Laz, Dash (heat), Miles (rain) | A real colony |
| Three: The biscuit | Sergeant Burch (flood), Lou, the biscuit | The Queen wants the House |
| Four: Hostile takeover | Linda, Heddie, Rufus again, Dr Mabel, Jax, Boomer, Linda again, the Queen | A branch office, and a patio in the way |
| Five: The doorstep | Tess, the Landlord, the Queen | A gap under the kitchen door |
| Six: The kitchen | the Queen, Nefer, Linda, Posy, Silka, Automation, the Queen | The pantry door, and something purring behind it |
| Seven: The pantry | the Queen, Magnus, Linda, Flora, Paz, the Chairman, the Queen | Giant ants, and a street full of humans |

Rules: one new thing at a time, a new arrival every few minutes, and the problem always comes before
its answer. Every future ability needs a character, a reason to turn up and a true fact.

### The rival colony (built)

Consolidated Colonies are Argentine ants with a nest at the far edge of the map. The rules live in `src/sim/war.ts`.

- **Raids:** parties walk to our nest, steal food and run. Killing a thief returns the food. Raids grow with each one and with our size.
- **Soldiers:** a share of the workforce, set by a slider like diggers. They patrol, chase raiders and hold them in place. Diggers and soldiers together stop at 80%.
- **March:** once the workers can explode, soldiers can be sent to besiege the rival nest. They can be called back at any time.
- **Losses are gentle:** dead ants are replaced by new eggs, thefts are capped, and a colony never drops below ten ants through fighting. Nothing is raided while the player is away.
- **Victory:** the rival nest becomes a second drop-off point, which shortens trips on that side of the map.

| Ability | Cost | Real ant | Effect |
|---|---|---|---|
| Big-headed soldiers (10 ranks) | 30,000 | Big-headed ant | Soldiers, +20% strength a rank |
| Acid spray | 80,000 | Red wood ant | Soldiers hit from a distance |
| Battlefield medics | 120,000 | Matabele ant | Two in three of the fallen recover |
| Trap jaws | 170,000 | Trap-jaw ant | A heavy hit that flings a rival |
| Exploding workers | 150,000 | Exploding ant | Fallen workers hurt rivals nearby |
| Supercolony | 180,000 | Argentine ant | The rival nest joins the company |

Sources: [supercolony](https://pmc.ncbi.nlm.nih.gov/articles/PMC122904/),
[trap jaws](https://pmc.ncbi.nlm.nih.gov/articles/PMC1568925), [medics](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10756881/),
[exploding ants](https://pmc.ncbi.nlm.nih.gov/articles/PMC5919914), [big heads](https://news.illinois.edu/study-big-headed-ants-grow-bigger-when-faced-with-fierce-competitors/).

### The yard: map, mist and bugs (built)

- The map is 640 ant-lengths across, seven times the first one, and hidden in mist. The House stands behind a stone patio at the north edge and can be seen from day one.
- Foragers uncover ground as they work. **Tapping mist sends a survey party.** The big piles are far out, so exploring pays.
- **Food is finite and never pops in.** Every pile is on the map from the start, small near home and huge far away. When one is eaten it is gone, and saves remember it.
  The only new food is dead bugs. Piles count loads, so better jaws and stomachs make each one go further. Survey finds are marked, and foragers walk straight to them.
- New bugs walk in from the edge of the map.
- Indoors is a new map. See "The kitchen" in section 9. After it: the pantry, the rest of the House, then the street.
- **Stream and cliff.** Every yard has one of each, on opposite sides of the nest, laid from the seed so old saves keep
  their piles. Nobody swims and nobody climbs: ants, teams, raiders and bugs go round by a stick, stepping stones or a
  ramp. The ground rolls into proper hills beyond the clearing.
- **Living bridges.** Link (army ant, act two) teaches staff to lie down in gaps. When enough trips would be shorter
  another way, ants link up there from both banks and everyone runs over them. Forty seconds without traffic and they
  get up. Five at once at most. The City's version is now called Sliding bridges.
- **Bugs** hold territories, eat ants and become food when beaten. Tapping one sends a strike team. New kinds move in as more are beaten, so the yard keeps changing.

| Bug | Real animal | How it differs |
|---|---|---|
| Headhunter | Ant-eating spider | Bites and backs off |
| Hidden Fee | Antlion | A pit that never moves |
| Auditor | Ground beetle | Armour, until workers learn mob tactics |
| Fast Track | Tiger beetle | Blind dashes with pauses |
| Identity Thief | Assassin bug | Tougher with every ant it wears |
| Consultant | Alcon blue caterpillar | Harmless until it reaches the nest and bills the colony |
| Corporate Spy | Ant-mimicking spider | Unnoticed until it bites |
| Downsizer | Ant-decapitating fly | Out of reach except when it lands |
| Red Tape | Centipede | Long and relentless |
| The Landlord | Wolf spider | Boss of the patio |

Sources: [Zodarion](https://antwiki.org/wiki/Spiders), [antlions](https://www.science.org/content/article/how-voracious-antlions-engineer-deadly-sand-traps),
[tiger beetles](https://pmc.ncbi.nlm.nih.gov/articles/PMC3924084), [assassin bugs](https://www.nationalgeographic.com/science/article/assassin-bugs-deceive-spiders-with-coat-of-many-corpses),
[alcon blue](https://en.wikipedia.org/wiki/Phengaris_alcon), [ant-mimicking spider](https://publish.csiro.au/zo/ZO00088), [phorid flies](https://ask.ifas.ufl.edu/publication/IN1174).

### Corporate Antmerica (built)

The parody has to show in the world, not only in memos: briefcases and white collars on foragers, hard hats on diggers,
a flag, billboard, desks and water cooler that arrive as the company grows, cubicles and posters in the nest, and a
share price with live headlines along the top. The interface is flag blue, red and white. The colony fills the screen,
and departments open one at a time from a dock.

## 7. Quarters and perks

Every 5 minutes of play brings a target, such as "deliver 200 food" (first quarter) or "discover two sources".

- **Hit it:** choose one of three perks, which last for the run.
- **Miss it:** a smaller consolation perk. No punishment.

Example perks, each with a trade-off:

- **Lean staffing:** ants 40% faster, housing 25% smaller
- **Unpaid overtime:** double carry, but trails fade twice as fast
- **Remote work:** branch offices hatch twice as fast, the main nest 30% slower
- **Synergy:** each different caste in the field adds 5% income

The quarter timer pauses while the game is closed or a choice is open.

## 8. Threats

| Threat | Pressure | Answer |
|---|---|---|
| Beetle | Sits on a food source | Swarm it, or route around it |
| Spider | Ambushes busy trails | Escorts, restricted area memo |
| Rival nest | Competes for food, raids | Hostile takeover, gaining a branch office |
| Rain | Washes away trails | Tunnels, longer-lasting scent |

Year-end bosses: a **Wasp queen**, a **Toad**, and the region's final boss, the **Auditor**
(an anteater). Losing a boss fight costs ants and time, never the run.

## 9. Regions

| Region | New rule | Final acquisition |
|---|---|---|
| Backyard | Teaches the basics | The rival hill by the fence |
| Patio | Gaps and heat; bridges matter, hot stone at midday | The barbecue |
| Garden | Aphid herds make steady food that needs guarding | The greenhouse |
| Kitchen | Rich food, but a human cleans on a schedule | The pantry |
| The House | Everything at once | Ending |

### The kitchen (built)

- **The move.** For 300,000 food the whole colony goes under the door and digs in below a chipped tile. The yard is
  left with Linda as a division that sends 30% of its old income for good. There is no way back yet.
- **The map.** One room, 600 by 362 ant-lengths, on the same grid as the yard but with its own walls. Furniture is cut off
  at knee height like an architect's model, so nothing hides the floor. Piles are richer than in the yard, and as finite.
- **The Human.** Every minute or two it walks from one part of the room to another. A shadow shows where each shoe will
  land, 1.7 seconds ahead. Whoever is under it is gone, and bugs are hurt too. It never treads on the nest.
- **Abilities.** Permanent marks (Pharaoh's ant), Raise the alarm (odorous house ant), Sticky feet (weaver ant).

| Local | Really a | Trouble |
|---|---|---|
| Middle Manager | German cockroach | Eats whole piles |
| Corner Office | American house spider | A web that does not move |
| Upward Mobility | Jumping spider | Leaps over the front row |
| Free Lunch | Ant bait station | Lures staff in |
| Multitasker | House centipede | Grabs many at once |
| Automation | Robot vacuum | Boss. Takes staff from the front and cleans trails away |

The automatic player finishes act six about 18 minutes after the move.

### The long road: one hole to many planets

The game ends as an interplanetary ant empire. It gets there by repeating one step that the kitchen already uses:
**outgrow a place, move head office up, and the old place becomes a division that pays for good.**

| Tier | Head office | One dot on screen is | What they live on | Ends with |
|---|---|---|---|---|
| 1 | The Yard (built) | an ant | crumbs and bugs | the House's doorstep |
| 2 | The House: kitchen and pantry (built) | an ant, up to 2.5 times the size | piles, then the tub | the Human running away |
| 3 | The Street (built) | a giant ant | **humans**, not piles or bugs | the whole block |
| 4 | The City (built) | a squad of 100 | crowds, offices, buses | city hall |
| 5 | Antmerica (built) | a colony of 100,000 | cities | the government |
| 6 | Earth (built) | 10 million ants, up to 4 trillion | continents, one at a time | **the last continent** |
| 7 | The Upgrade (built) | a manager in a suit, 4 trillion ants | meetings | the launch pad opens |
| 8 | Orbit and the Moon (built) | 10 trillion ants in a spacesuit | cheese, and capsules from the station | the launch rail |
| 9 | The planets (built) | 10 quadrillion ants | worlds, and passing comets | **all seven planets** |

**Growing up (built).** In the pantry the colony finds a spilled tub of MASS GAINER 5000. Each helping makes every ant bigger,
to 2.5 times the size, and they carry, bite and survive to match. By the end the Human sees them and runs. From here on the ants are
the big ones.

**The Street: the hunt.** The food rule flips. Nothing lies around in piles: the food walks, and it runs when it sees you. Mist hides
houses instead of ground. Humans go about their day, notice ants, panic, warn each other and lock doors, so the player plans
ambushes, herds them with trails and opens doors with teams. They fight back with slippers, then hoses, then vans marked PEST
CONTROL. Cartoon tone: a caught human is carried home overhead, shouting, still holding a phone.

**Earth before space.** The launch pad stays shut until every continent is ours. No shortcut and no paying past it.

**The Upgrade.** The day Earth signs, the staff are handed one suit each and stand up on their back legs. Four arms: briefcase,
coffee, phone, handshake. They commute, hold meetings about meetings and ask for a corner office. By the last memo nobody can tell
the ants from the old management. Space is what they do to get out of the meeting.

**Time.** The first hour is quick. After that each act may take longer than the last, and the whole climb may take several days of
playing and leaving it alone. Something should still be worth buying or deciding every few minutes while playing, and up to 24
hours away count for income.

Rules that keep it one game all the way up:

- **Same verbs, bigger nouns.** Trails, piles, mist, rivals and a boss at every tier. Ant trails become roads, then
  flight paths, then shipping lanes between worlds. The player never has to learn a second game.
- **A new problem per tier**, as the Human is to the kitchen: traffic on the Street, politics in Antmerica, launch
  windows in Orbit.
- **Numbers climb by tier.** Each move should lift income by roughly ten to a hundred times, so prices and
  the number format (K, M, B, T and beyond) must be ready for it.
- **Real ants still come first.** Fire ants link into rafts and cross floods. Argentine ants already hold a supercolony on
  several continents. Pavement ants, Tess's own species, were taken to the space station in 2014 and went on searching together in free fall, only not as well.
- **You can look back.** Zooming out from a planet should end, somewhere, at the first hole.
- Nothing resets. The Org Chart (section 10) leads back down through every tier.

### The pantry (built)

- 400 by 298 ant-lengths, 1.5 million food to get in. Nefer runs the kitchen, which now pays in along with the yard.
- **Find the tub**, then buy up to five helpings. The price doubles each time.
- **The paw.** A cat reaches under the shelf and swats at whoever is about, six times a visit. Ants of 2.2 times the size get up again.
- **Abilities.** Mass gainer (big-headed ant), Company farm (leafcutter ant), Exit interview (bullet ant).
- **Locals.** Paper Trail (silverfish), Moonlighter (Indian meal moth), Vested Interest (grain weevil), Golden Handcuffs
  (mousetrap), Rat Race (house mouse). **Boss:** the Chairman, a cat that naps on the job.

### The Street (built)

Two front lawns, two pavements and a road, with a door on every house. There are no piles at all.

- **People** (commuter, jogger, courier) walk between doors and street ends. They see ants, scream, warn people nearby, run until they
  are out of breath, and are safe once through a door. Staff who are out foraging chase anybody on charted ground by themselves.
- **People who hit back** (neighbour with a slipper, gardener with a hose, inspector with soap) stay near where they came out. Strike
  teams and security deal with them.
- **Nobody becomes a pile.** Six staff pick a caught human up whole and carry them home, still kicking. The company is paid on arrival.
- **Cars** run staff over. Ten staff in the road stop one; hold it for a few seconds and the driver gets out and runs.
- **Abilities:** Neck day (rank, mound ant), Swarm raid (army ant), Life raft (fire ant), Propaganda (slave-maker ant).
- **Boss:** The Agency, a pest control van. Closing it down ends the act and points at the City.

### The City (built)

Seven blocks by four, with head office in the park. **One ant on screen is a squad of 100.** The new thing to own is *addresses*: 26 of them.

- **Taking one:** squads surround it and lean on the door, climb the walls, then empty it person by person. Once empty it is ours, wears
  our sign and pays rent for good. The player taps a building to pick the next one; otherwise the squads take the nearest.
- **Some matter more.** Fire Station 9 stops fire engines, Police HQ stops riot squads, Channel 6 grounds the helicopter (with all three gone, City Hall hires
  security instead), and the Stock
  Exchange doubles all rent. So the order is a real choice.
- **City Hall answers back** after the seventh address. A response team drives to an address of ours and leans on it for a minute. Guards go
  there by themselves; the player can add a strike team. If nobody stops them the address is locked again and refilled.
- **On the street:** crowds and buses, caught like anything else. Squads close by share the load, so nothing becomes a pile.
- **Abilities:** Living scaffold (rank, army ant), Budding (pharaoh ant: each address is a nest, so trips get short), Living bridges (army
  ant), Short circuit (crazy ant: half as many response teams).
- **Boss:** the Mayor, driving a crane with a four-storey boot round City Hall. Winning puts the whole country on the phone: Antmerica.
- **Camera:** towers between the camera and what it looks at are thinned out, so streets can always be seen.

### Antmerica (built)

A map of a whole country with sea all round. Head office is a field in the exact middle. **One ant on screen is a colony of 100,000.** 25 cities
share 538 votes, and 270 wins. Three new ideas, one decision each:

- **March or campaign.** Marching is quick and pays loot, but the city pays half until it has calmed down, and the country likes us less.
  Campaigning is slower and costs food for free lunches, but the city pays in full from day one and people like us more. The more they like
  us, the faster campaigns go and the longer the government waits between task forces.
- **Roads.** We can only go next door, and a city pays only while roads of ours join it to head office. Losing a junction cuts off everything
  behind it, so what to hold matters as much as what to take. Connected roads turn company blue.
- **Places worth having.** Corn Dog halves the price of campaigns, Fort Enormous stops tanks, Area Fifty-Something grounds the crop duster,
  Tinseltown makes everybody like us, and The Big Crumb adds half to all tax.
- **Abilities:** Honeydew ranching (rank, cornfield ant: more tax), Quorum (rock ant: six in ten is enough), Running for office (jumping ant:
  neighbours come round by themselves), Stitched together (weaver ant: cut-off cities pay half), Living larder (honeypot ant: time away pays in full).
- **Boss:** the President refuses the count and drives the Big White House, on tracks, round the capital with a VETO stamp on a crane. The second
  house we take. Winning makes the other countries ring up: Earth.
- The President and every place are cartoons of offices, never of real people.

### Earth (built)

- **The map.** A schoolroom map on a desk with us in the middle: 32 countries on seven continents, 400 lots of 20 million
  people, 8 billion in all. Staff are drawn at under half size and the camera goes closer, so the sea feels wide.
- **The new problem is distance.** A landing party only reaches so far from somewhere of ours, and wading is slow. The
  freight rank puts everybody in shipping containers, which opens the far side of the world.
- **Whole continents pay.** Each brings a perk, more tax, and ten times the ants. All seven is every ant alive, about
  20 quadrillion. Lose one country and the continent's ants go home.
- **Winter** swings between north and south. It halves the push and the pace, but nobody attacks a snowed-in country.
- **Coalitions** arrive by hovercraft, jet and blimp once the letter lands. Europe ends the jets, Asia the blimps.
- **The boss** is the Emergency Summit: every leader left, on an icebreaker, with a very large gavel.
- It ends with Brenda standing up on two legs and asking for a jacket, which is where The Upgrade begins.
- Real ants: Argentine ants' global supercolony, lemon ants' devil's gardens, driver ants, bull ants, and ants that nest
  through hard frost.

### The Upgrade (built)

- **The place.** The whole Earth, carpeted: one office floor of 26 departments, with a launch pad at the far end. Everybody
  walks on two legs, in a suit, with a bag, a coffee and a phone. No two suits in a row are the same.
- **The new problem is meetings.** Greg, a human manager we kept on, teaches the staff to hold them. A meeting fills a
  corridor, traps whoever walks past, and stops the department next door from working at all. A tap ends it. Left alone it
  ends by itself, so an idle game still moves, only slower.
- **The decision is profit or rocket.** Everybody on profit, half each, or everybody on the rocket. It goes up in five
  parts that can be seen on the pad.
- **Departments worth having:** Accounts (half as much again from everybody), Research (rocket half as fast again), Human
  Resources (more pressure), and Legal, the Print Room and IT, which each stop one kind of objection.
- **Objections** come from the old management: swivel chair charges, lawyers in one briefcase, a photocopier and a drone.
- **The boss** is the Golden Parachute, the last human boss, who floats out of reach half the time until staff learn to jump.
- It ends with the launch, and the Queen in the window seat. Orbit is next.
- Real ants: desert ants' long legs, leafcutter assembly lines and rubbish teams, idle rock ants, fire ants that give up
  on a crowded tunnel and nap 250 times a day, and turtle ants that glide back to their tree.

### Orbit and the Moon (built)

- **The place.** The Moon is made of cheese. 24 craters lie all the way round head office, and staff can only go as far as one
  breath from the nest or a crater of ours. Bubble helmets take them half as far again.
- **Night** sweeps across the map every six minutes. Craters in the dark pay 40% and their crusts are harder, until the night shift.
- **The decision is the manifest.** Our station passes overhead every 105 seconds and drops one capsule: staff (30% off the
  crust of the next crater), lunch (45 seconds of profit) or a length of launch rail. There is only the one door.
- **Craters worth having:** The Dairy (half as much again from everybody), The Ice Box (a quarter more drilling), and the Old
  Dish and Long Stay Parking, which each switch off a machine.
- **Visitors:** tardigrades from the 2019 crash, a rover and a dead satellite.
- **The boss** is the Big Cheese, a cheese mite who tunnels, and is out of reach half the time until staff learn to listen.
- It ends with eight lengths of rail and a crate thrown at the next planet. The planets are next.
- Real ants: mangrove ants' air pockets, zinc in leafcutter jaws, jumping ants, bull ants steering by moonlight, leafcutters
  with a crystal coat, desert ants' magnetic compass, and buried leafcutters squeaking for help.

### The planets (built)

- **The place.** Space was too big, so Legal folded it. 26 worlds lie round head office: seven planets, which pay double, and
  their moons and neighbours. Staff can only land as far as a crate can be thrown, and half as far again with flying queens.
- **The decision is what each world is for:** a mine (full pay), a shipyard (half pay, every landing 12% faster) or a fort (half
  pay, and it and its neighbours hold out three times as long). It can be changed at any time.
- **Comets** cross every 80 seconds. Tapping one is worth 40 seconds of profit. A trap catches them for whoever is away.
- **Rivals:** Mound & Sons, a termite family firm on Titan, never stop coming. The Visitors stop when we hold Europa, and The
  Other Delivery Company when we hold Ceres.
- **The boss** is the Great Anteater, who has followed the smell since the lawn. It steps out into the dark to recover until it
  swallows something spiky.
- **The ending** pulls back until the whole of space is a crumb by the doorstep, with somebody very big bending down to look.
  That is the way into the Org Chart (section 10).
- Real ants: garden ant wedding flights, Fijian ants that plant their own houses, trap-building Allomerus, jumping ant duels,
  door-headed turtle ants, and spiny ants that frogs spit out.

## 10. The Org Chart (instead of prestige)

Nothing is ever reset. Each new place scales the last one up, so starting over would only take that away. After the planets the
player goes back instead.

- **Every place is a division (built).** From space you can go back down to any place already taken over, as far as the first hole. It is
  kept as it was left, and goes on earning while nobody is looking. The story waits at head office. It works from the kitchen on.
- **Managers (built).** 25 people from the story, five at each of five crafts, can each run one place. Every place wants one
  craft. The right person adds 8% to what all divisions pay, anybody else 4%, and each adds 5% to the whole company at their craft.
- **New problems at the new size (built).** From the Street on, one old place at a time throws up trouble: a ride-on mower in the yard, a
  start-up in the kitchen walls, a rent strike in the City. Enemies are as strong as the company has become. Divisions pay 10% less
  until it is over. A manager on the spot deals with it in 8 minutes if it is their line of work, or 16 if not. Going in person earns four minutes of
  income and 2% more from the divisions for good, up to 25 times.
- **Divisions supply each other** *(built)*, which is the thing to plan. Each place makes one kind of goods and wants two others (`src/sim/supply.ts`). Every load that reaches head office adds 1.5% to what divisions pay. Goods passing through a place that wants them grow by 30%, through one that does not they shrink to 60%, and each place takes in two kinds, so long chains pay best. Trouble at a place stops everything going through it, so long chains are also the risk. What a place is sent stands on pallets by its nest.
- **The next rung (built)** is the giant ant at the doorstep (`src/sim/bids.ts`). Half a minute after the story ends she offers a crumb for the
  company. Saying no costs nothing, but trouble turns up three times as fast while she reads the books, and each one sorted out in person takes 10% off her price (up to half). She can be bought instead, at head office: the right
  people in charge of enough places, supply lines that pay enough, some goods sent the long way round, troubles sorted out in
  person since the offer, and a price set from our income when she made it. Each buyout triples all income, multiplies the staff by a
  thousand, and puts her to work at the edge of space. Three minutes later somebody one size bigger bends down. `scripts/offers.ts` measures how long it all takes.
- **Lessons (built).** Every company bought brings one new upgrade with ranks, taught by its old owner a few seconds after she starts: managers count for
  more, supply lines count for more, the next company is cheaper, comets are worth more, trouble costs less, and last a Long reign that raises all income and has no top. They
  compete with the next buyout for the same food. Buying sensibly gets through nine buyouts in about 2.4 hours. `scripts/playthrough.ts` plays the whole game and lists every stretch with nothing new. The sixth is us, and so is everybody after.

Saves from before this never stored the old places, so those come back fully taken over.

## 11. First hour

| Time | Event |
|---|---|
| 0:00 | One ant and a few crumbs. Click to help it find food |
| 0:30 | First egg |
| 2:00 | First visible trail; housing unlocks |
| 5:00 | First quarter ends, first perk |
| 10:00 | Castes and quotas; nearby food is running out |
| 15:00 | Memos; first beetle |
| 20:00 | First boss |
| 35:00 | Rival nest taken, first branch office |
| 60:00 | The Auditor |

Interface panels appear only when they become relevant.

## 12. Look, sound and tone

- **Clean low-poly 3D**, like a tabletop diorama: soft light, simple shapes, few textures.
- **Tilted overhead camera** with pan, zoom and rotate. Zoom out to read trails, zoom in to follow
  the crowd.
- **The nest opens up:** the ground slices away to reveal chambers, in the same scene as the map.
- **Scale is the spectacle:** crumbs like boulders, a garden hose like a pipeline, the House on the
  horizon from the first minute.
- Each caste has a distinct outline, not just a colour. Trails glow gently on the ground.
- Dry corporate humour in names, memos and quarterly reports, never in the way of play.
- Footsteps swell with the colony; deliveries sound satisfying.
- **Sound (built, `src/sound.ts`).** Every noise is made in code, so there are no files to load. A cash register rings higher with each rank, the
  intercom announces memos, the phone rings for trouble. Feet sound bare, then like shoes in the office, then like boots in space. Each place has its own background.
- **The road ahead (built, `src/sim/road.ts`).** The card names the next place, and tapping it shows every stop: what is ours, where we are and how far along, what is
  next, and the rest blacked out with a hint. Nobody should wonder whether there is more to come.
- **The rocket (built).** Each fifth is put together on a bench, then a crane carries it over and bolts it on. "Test the engines" after each part but the last: a
  countdown, a roar, everybody near the pad runs, and every meeting on the floor ends. Left alone, it tests itself after two minutes.
- **Hold music** plays down a telephone line whenever you are waiting: in memos, in the menu and inside the nest. It starts from the top every time.
- Sound and hold music switch off separately in the menu. Nothing plays before the first touch, or in a hidden tab.

## 14. Something to do right now (built)

Only while the game is open, and missing any of it costs nothing (`src/sim/extras.ts`).
- **The golden ant** flies past every minute or two. Tap her: a windfall, rush hour (20 s of running and double income), a baby boom or free catering. Each one caught in a row is 15% better, up to five.
- **Side jobs** have a clock: tap blowing paper, drop crumbs, hit a food or soil target, give a raise, see off bugs, break up meetings. Only what can be done here is asked for. Each pays about 35 s of income and a gold star: 1% more of all income for good, up to 50.
- **Fuss** (`src/party.ts`): act titles, confetti, a thump and a fanfare for every place, boss and thousandfold. Reduced motion turns the movement off.
- `scripts/treats.ts` measures it: somebody who catches everything earns about a third to two thirds more.
- **A new run** starts from the menu. The old one is kept, and can be swapped back.

## 13. Technology

- TypeScript, Vite and Three.js in the browser. HTML for menus and the upgrade tree.
- **3D view, flat rules:** ants think on a 2D ground plane; height, bridges and tunnels are added by
  the renderer and by links between points. This keeps thousands of ants affordable.
- All ants of a caste are drawn together (instancing), with legs animated on the graphics card and
  simpler models at a distance.
- Game rules run separately from drawing, with a fixed step and seeded randomness, so balance can be
  tested at high speed and bugs reproduced.
- Ant data in flat arrays, scents on a coarse grid. Target: 5,000 ants at 60 fps on an ordinary
  laptop. Past that, one drawn ant can stand for several.
- Upgrades are defined as data, so adding or repricing one does not mean new code unless it
  changes behaviour.
- **Time away** pays half of the income of the last few minutes, tapering off the longer it lasts (`tapered`, up to 24 hours). A night should be worth part of an
  act, not skip three. After half an hour or more the staff are also rested: 50% more income for up to 30 minutes, so coming back is a good time to play. The night
  manager writes a report first, and any story memo waits behind it.
- Local versioned saves, with export and import.

## 14. Build order

| Step | Contents | Move on when |
|---|---|---|
| 1. Swarm | 3D ground, one nest, food, trails, camera, stress test | It is satisfying to watch, and 5,000 ants run smoothly |
| 2. Economy | Eggs, housing, five economic rank lines, first three breakthroughs, saving | You want to keep playing after 15 minutes |
| 3. Decisions | Castes, quotas, memos, quarters, perks | Two runs feel different |
| 4. Conflict | Beetle, spider, rival nest, branch office, one boss | Expansion feels earned |
| 5. Full run | All breakthroughs, executive decisions, whole Backyard region | A second run is tempting |
| 6. Content | Other regions, full tree, art and sound | Ready to release |

Steps 1-5 make a complete small game. Everything else is optional until those are fun.

## 15. Biggest risks

| Risk | Plan |
|---|---|
| Ants look stupid or get stuck | Solve in step 1 before building on top |
| 3D makes performance and art harder | Simple models, instancing, stress test from the first prototype |
| Income is unpredictable because it is simulated | Automated runs across many seeds; show a smoothed average |
| Perks and quarters interrupt relaxed play | Choices wait for the player and never time out |
| Too similar to existing ant games | Lead with branch offices, quarters and management |
| Scope grows out of control | Nothing from step 6 before step 5 is fun |

## 16. Cut for now

Multiplayer, level editor, mobile layout, individual ant names and stats, story cutscenes,
in-game purchases.

## 17. Open decisions

1. Final name.
2. Which upgrades from the reference video felt best, and why.
