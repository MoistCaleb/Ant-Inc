# Game design: working title "Queen & Co."

Status: first draft. All numbers are starting points to be tuned by simulation and playtesting.
Items marked **[assumed]** have not been confirmed yet.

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
5. **It ends.** There is a final goal, not an infinite treadmill.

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
| Food | Foraging, kills | Eggs, upgrades |
| Soil | Diggers | Chambers |
| Research | Research chamber, first discoveries | Behaviour-changing upgrades |
| Shares | Prestige only | Permanent upgrades |

Four is the limit. A new mechanic must use one of these.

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
    housing cost at level L = 25 x 2^L      (soil)

Level 13 gives about 4,500 ants. With no upgrades each level takes about 25% longer than the
last; upgrades push that back down. Growing pains come from this gap and from distance.

There is **no starvation**. Running out of food stops hatching but never kills ants. Losing
progress while away feels bad and adds little.

## 5. The swarm

### How an ant thinks

1. Wander outward from the nest, laying a "way home" scent.
2. On finding food, pick some up and head home, laying a "food this way" scent.
3. Other ants that smell the food scent tend to follow it to the source.
4. Scents fade, so exhausted sources are forgotten and shorter routes win naturally.
5. An alarm scent draws soldiers and scatters workers.

An ant's scent weakens the longer it has been since it left its nest or food. Without this, ants
can reinforce their own loops and march in circles forever.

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

## 6. Departments (upgrade tree)

Launch target: about 40 upgrades, 8 per department. Number upgrades fill the gaps; the ones below
are the memorable ones because they change behaviour.

| Department | Focus | Standout upgrades |
|---|---|---|
| Logistics | Hauling | **Highways:** busy trails wear into fast roads. **Team lift:** ants carry large items together |
| Human Resources | Hatching | **Open plan:** hatch in bursts. **Internal transfer:** ants change caste without rehatching |
| Facilities | Nest | **Tunnels:** link two map points. **Living bridges:** ants span gaps |
| Security | Combat | **Escort duty:** soldiers patrol busy trails. **Acid:** ranged attack |
| R&D | Scent | **Sticky notes:** trails last longer. **Memo templates:** memos place themselves |

Automation is earned: each manual task has an upgrade that retires it once it stops being fun.

### Nest chambers

A second, side-on cutaway screen showing: Queen's Office (hatch speed), Housing (population cap),
Pantry (food storage and offline cap), Research Lab, Barracks, and Fungus Farm (steady food with
no travel, unlocked later).

## 7. Quarters and perks

Every 5 minutes of play brings a target, such as "deliver 500 food" or "discover two sources".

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

A 500,000-food run pays 7 shares. The screen always shows what you would gain now and what the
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

## 12. Look, sound and tone **[assumed]**

- Top-down map with simple, clean 2D shapes; warm earth colours, bright food, readable trails.
- Dry corporate humour in names, memos and quarterly reports. The joke sits in the text and never
  gets in the way of play.
- Soft footstep texture that swells with the colony; satisfying delivery sounds.

## 13. Technology **[assumed]**

- TypeScript and Vite in the browser, WebGL for the ants, HTML for menus.
- Game rules run separately from drawing, so balance can be tested at high speed.
- Fixed simulation step and seeded randomness, so bugs can be reproduced.
- Ant data in flat arrays, scents on a coarse grid. Target: 5,000 ants at 60 fps on an ordinary
  laptop. Past that, one drawn ant can stand for several.
- Offline progress uses the recently measured income at 50%, up to 8 hours. It does not
  simulate every ant.
- Local versioned saves, with export and import.

## 14. Build order

| Step | Contents | Move on when |
|---|---|---|
| 1. Swarm | One nest, food, trails, stress test | It is satisfying to watch, and 5,000 ants run smoothly |
| 2. Economy | Eggs, housing, 12 upgrades, saving | You want to keep playing after 15 minutes |
| 3. Decisions | Castes, quotas, memos, quarters, perks | Two runs feel different |
| 4. Conflict | Beetle, spider, rival nest, branch office, one boss | Expansion feels earned |
| 5. Full run | Prestige, whole Backyard region | A second run is tempting |
| 6. Content | Other regions, full tree, art and sound | Ready to release |

Steps 1-5 make a complete small game. Everything else is optional until those are fun.

## 15. Biggest risks

| Risk | Plan |
|---|---|
| Ants look stupid or get stuck | Solve in step 1 before building on top |
| Performance collapses late | Stress test from the first prototype |
| Income is unpredictable because it is simulated | Automated runs across many seeds; show a smoothed average |
| Perks and quarters interrupt relaxed play | Choices wait for the player and never time out |
| Too similar to existing ant games | Lead with branch offices, quarters and management |
| Scope grows out of control | Nothing from step 6 before step 5 is fun |

## 16. Cut for now

Multiplayer, level editor, mobile layout, individual ant names and stats, story cutscenes,
in-game purchases.

## 17. Open decisions

1. Corporate parody or straight nature theme?
2. Are roughly hour-long runs right, or should they be shorter?
3. Clean 2D or pixel art?
4. Final name.
