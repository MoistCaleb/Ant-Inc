# Ant-Inc

Working title **Queen & Co.**: a 3D incremental game about an ant colony run as a corporation.
See the [game design](docs/DESIGN.md).

Current stage: step 2, the economy: eggs, housing, digging, abilities and saving.

    npm install
    npm run dev      # play at the address it prints
    npm test         # check the colony's behaviour
    npm run bench    # simulation speed and foraging at 1 to 5,000 ants
    npm run pace     # play automatically and report pacing
    npm run build    # one self-contained file: dist/index.html

- `src/sim` holds the rules. It never touches graphics, and the same seed always replays the same way.
- `src/render` draws the colony with Three.js.
- `src/sim/story.ts` is the script: who arrives, when, why, and what they teach.
- `src/sim/bugs.ts` lists the predators and how each one fights.
- `src/sim/war.ts` runs the rival colony: raids, fighting and the siege.
- `src/sim/abilities.ts` lists every ability with its species and fact. `npm test` checks that each one pays off.
