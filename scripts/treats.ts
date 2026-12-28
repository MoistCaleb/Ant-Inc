/** How much a player who catches everything gets ahead. Arguments: a save, minutes. */
import { readFileSync } from 'node:fs';
import { Colony } from '../src/sim/colony';
import { CFG } from '../src/sim/config';
const [file, minutes = '20'] = process.argv.slice(2);
const run = (play: boolean) => {
  const c = Colony.load(JSON.parse(readFileSync(file, 'utf8')))!;
  c.extras.watched = play;
  const from = c.earned;
  const n = { caught: 0, jobs: 0 };
  for (let k = 0; k < (Number(minutes) * 60) / CFG.dt; k++) {
    c.step();
    if (play && c.extras.flight! > 3 && c.extras.catch()) n.caught++;
    if (play && k % 45 === 0) c.extras.pick(0);
    if (c.extras.job && c.extras.job.kind === 'crumbs' && k % 30 === 0) c.dropCrumbs(20, 10);
  }
  n.jobs = c.extras.stars;
  return { got: c.earned - from, ...n };
};
const [idle, keen] = [run(false), run(true)];
console.log(file.split('/').pop(), `x${(keen.got / idle.got).toFixed(2)}`, `caught ${keen.caught}, jobs ${keen.jobs}`);
