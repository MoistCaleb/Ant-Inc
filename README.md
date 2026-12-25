# Ant-Inc

Working title **Queen & Co.**: a 3D incremental game about an ant colony run as a corporation.
See the [game design](docs/DESIGN.md).

Current stage: step 1, the swarm prototype.

    npm install
    npm run dev      # play at the address it prints
    npm test         # check the colony's behaviour
    npm run bench    # simulation speed and foraging at 1 to 5,000 ants
    npm run build    # one self-contained file: dist/index.html

- `src/sim` holds the rules. It never touches graphics, and the same seed always replays the same way.
- `src/render` draws the colony with Three.js.
- Add `?seed=12&ants=800` to the address to start with a chosen map and headcount.
