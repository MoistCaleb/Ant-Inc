import { expect, it } from 'vitest';
import { Colony } from '../src/sim/colony';
import { Sound, type Cue } from '../src/sound';

const scene = { inside: false, onHold: false, far: 60, running: true };
/** A sound with nobody listening, that writes down what it would have played. */
const listen = () => {
  const s = new Sound();
  const heard: Cue[] = [];
  s.play = (cue) => void (cue !== 'tok' && heard.push(cue));
  return { s, heard };
};

it('makes a noise for what changed, and none for what did not', () => {
  const { s, heard } = listen();
  const c = new Colony(3);
  s.watch(c, scene);
  s.watch(c, scene);
  expect(heard).toEqual([]);
  c.ranks.jaws++;
  s.watch(c, scene);
  c.traits.add('crop');
  s.watch(c, scene);
  c.housing++;
  s.watch(c, scene);
  c.crumbs--;
  s.watch(c, scene);
  c.bought++;
  s.watch(c, scene);
  expect(heard).toEqual(['ding', 'hire', 'floor', 'crumb', 'buyout']);
});

it('says nothing about a save that has just been loaded', () => {
  const { s, heard } = listen();
  s.watch(new Colony(3), scene);
  const other = new Colony(4);
  other.housing = 9;
  other.ranks.jaws = 9;
  s.watch(other, scene);
  expect(heard).toEqual([]);
});

it('never changes the game', () => {
  const [a, b] = [new Colony(5), new Colony(5)];
  const { s } = listen();
  for (let k = 0; k < 3000; k++) {
    a.step();
    b.step();
    if (k % 6 === 0) s.watch(a, scene);
    s.frame(a, scene, 1 / 30);
  }
  expect(a.save(0)).toEqual(b.save(0));
});
