# Game design: working title "Queen & Co."

Status: second draft. Decided: corporate parody, about an hour before the first prestige, clean 3D,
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
| About an hour | Finish a region, spin off a new colony (prestige) |
| About 8-10 hours | Acquire the House |

## 4. Economy

### Currencies

| Currency | Source | Spent on |
|---|---|---|
| Food | Foraging, kills | Eggs, all upgrades |
| Soil | Diggers | Chambers |
| Shares | Prestige only | Permanent upgrades |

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
The model assumes fixed job shares and trail efficiency. It covers the five economic lines and the
breakthroughs, but not combat lines, executive decisions, perks, bosses or real ant movement. The
swarm prototype must replace those assumptions with measurements. Later runs, helped by Shares,
are where the colony reaches 5,000.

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

Upgrades are the main reward, so they come in five layers with different jobs.

| Layer | Job | How many | Lost at prestige? |
|---|---|---|---|
| Ranks | Steady growth, always something to save for | 7 lines, 68 ranks | Yes |
| Breakthroughs | Change how the swarm behaves | 15 | Yes |
| Executive decisions | Pick one of two; defines the run | 5 | Yes |
| Quarterly perks | Random draft of one from three (section 7) | About 30 | Yes |
| Shares | Permanent head starts and new options | About 15 | No |

Rules for every upgrade:

- It states its real effect ("trip time 11.2s to 10.1s"), not just a percentage.
- Buying it causes something visible within a few seconds.
- No traps: everything is useful, and choices differ in style, not in strength.
- Ranks cost food and grow 2.5x each time (onboarding 2.4x, trails 2.7x).

### Ranks

| Department | Line | Each rank | Ranks | First cost | What you see |
|---|---|---|---|---|---|
| Logistics | Stronger jaws | +25% carry | 10 | 8 | Bigger crumbs |
| Logistics | Brisk walking policy | +10% speed | 10 | 12 | Faster legs |
| Human Resources | Faster onboarding | +25% hatch speed | 10 | 6 | More eggs, busier nursery |
| Facilities | Better shovels | +25% digging | 10 | 10 | Larger soil loads, growing mound |
| R&D | Clearer trails | +8% trail efficiency | 8 | 20 | Brighter, tighter trails |
| Security | Thicker shells | +20% health | 10 | 40 | Glossier armour |
| Security | Sharper bite | +20% damage | 10 | 40 | Larger mandibles |

### Breakthroughs

Three per department. Each needs the previous one in its department.

| Cost | Department | Name | Effect |
|---|---|---|---|
| 60 | Logistics | Buddy system | A returning ant leads several nestmates straight to the food |
| 120 | R&D | Sticky notes | Trails last 50% longer |
| 300 | Facilities | Digging crews | Diggers work in teams, 50% faster |
| 600 | Human Resources | Career change | Ants change caste without rehatching |
| 1,500 | Logistics | Highways | Busy trails wear into roads that speed up ants |
| 2,500 | Security | Escort duty | Soldiers patrol the busiest trails |
| 5,000 | R&D | Memo templates | Saved memos re-issue themselves |
| 8,000 | Logistics | Team lift | Groups haul whole berries, biscuits and beetles |
| 12,000 | Human Resources | Open plan | Eggs hatch in dramatic batches |
| 18,000 | Security | Acid | Soldiers fire over the front line |
| 25,000 | Facilities | Tunnels | Link two points on the map; also rainproof |
| 40,000 | Human Resources | Internship programme | Newly hatched ants work at double speed for a minute |
| 60,000 | Security | Hostile takeover team | Captured nests open as branch offices instantly |
| 90,000 | R&D | Company intranet | A food find is known at every branch office at once |
| 150,000 | Facilities | Living bridges | Ants link bodies to span gaps; bridge ants return afterwards |

The first branch office does not need an upgrade. Tunnels come before bridges because rain appears
in the Backyard, while gaps only become central on the Patio.

### Executive decisions

Free once a department's three breakthroughs are owned. Choose one; the other is gone for this run.

| Department | Option A | Option B |
|---|---|---|
| Logistics | **Just in time:** ants run faster the shorter the trip | **Bulk freight:** ants carry more the longer the trip |
| Human Resources | **Mass hiring:** 50% more housing, ants 20% weaker | **Head-hunting:** 25% fewer ants, each 60% better |
| Facilities | **Headquarters:** chambers in the main nest are stronger | **Franchise:** one more branch office slot |
| Security | **Deterrence:** predators avoid guarded trails | **Acquisitions:** kills pay triple food |
| R&D | **Micromanagement:** twice the memo charges | **Self-managing teams:** no memos, but trails are far stronger |

Combinations should feel like company styles: Bulk freight + Franchise is a sprawling shipping
giant; Just in time + Headquarters is a small, fierce local firm.

### Shares (permanent)

| Branch | Examples |
|---|---|
| Seed capital | Start with 20 ants; start with housing level 3; keep one rank line's first 3 ranks |
| Automation | Auto-buy ranks; quotas set themselves; auto-hatch priorities |
| Board seats | Fourth perk choice; reroll a perk; carry one perk into the next run |
| Culture | New caste variants; take both options of one executive decision |

### Nest chambers

Built with soil and visible in the cutaway: Queen's Office (hatch speed), Housing (population),
Pantry (food storage and offline cap), Lab (memo charges), Barracks (soldier strength), and
Fungus Farm (steady food with no travel, unlocked later).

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

## 10. Prestige: the spin-off

A daughter queen leaves to found a new company. You lose food, soil, ants, chambers and perks.
You keep Shares, unlocked regions and the permanent tree.

    shares = floor( sqrt( food earned this run / 10,000 ) )

A 700,000-food run pays 8 shares. The screen always shows what you would gain now and what the
next share needs. Shares buy starting advantages (begin with 20 ants), automation (quotas set
themselves) and new options (a fourth perk choice), more than flat multipliers.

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
| 60:00 | The Auditor; prestige becomes available |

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
- Offline progress uses the recently measured income at 50%, up to 8 hours.
- Local versioned saves, with export and import.

## 14. Build order

| Step | Contents | Move on when |
|---|---|---|
| 1. Swarm | 3D ground, one nest, food, trails, camera, stress test | It is satisfying to watch, and 5,000 ants run smoothly |
| 2. Economy | Eggs, housing, five economic rank lines, first three breakthroughs, saving | You want to keep playing after 15 minutes |
| 3. Decisions | Castes, quotas, memos, quarters, perks | Two runs feel different |
| 4. Conflict | Beetle, spider, rival nest, branch office, one boss | Expansion feels earned |
| 5. Full run | All breakthroughs, executive decisions, prestige and Shares, whole Backyard region | A second run is tempting |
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
