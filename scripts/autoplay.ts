import { RANKS, TRAITS } from '../src/sim/abilities';
import { EGG_COST, isDoor, type Colony } from '../src/sim/colony';

/** Surveys the nearest edge of the map, leaning north, and hunts whatever the colony can handle. */
function explore(c: Colony): void {
  const w = c.world;
  if (!w.survey && c.unlocked('counting') && w.count > 10) {
    let best = Infinity;
    let at = { x: 0, y: 0 };
    for (let k = 0; k < w.known.length; k++) {
      if (w.known[k]) continue;
      const x = ((k % w.mapSize) + 0.5) * 8 - w.half;
      const y = (Math.floor(k / w.mapSize) + 0.5) * 8 - w.half;
      if (x < w.place.west + 6 || x > w.place.east - 6 || y < w.place.north + 4 || y > w.place.south - 6) continue;
      const d = Math.hypot(x, y) + y * 0.3;
      if (d < best) [best, at] = [d, { x, y }];
    }
    if (best < Infinity) w.sendSurvey(at.x * 1.08, at.y * 1.08);
  }
  // On the Street everybody hunts anyway, and strike teams are for those who hit back.
  if (w.country) {
    // March while they still like us, ask nicely once they do not.
    const { country } = w;
    country.approach = country.approval < 0.45 || (country.approach === 'campaign' && country.approval < 0.55) ? 'campaign' : 'march';
    if (country.alarm && !country.picked) {
      const key = country.list.find((a) => a.state !== 'ours' && (a.trade === 'fort' || a.trade === 'air') && country.reachable(a) && w.isKnown(a.dx, a.dy));
      if (key) country.pick(key);
    }
  }
  if (w.earth && !w.earth.picked) {
    // Europe and Asia first once the planes start coming, but never into the snow.
    const { earth } = w;
    const go = earth.list.filter((a) => a.state === 'shut' && earth.reachable(a) && w.isKnown(a.dx, a.dy) && !earth.cold(a.y) && earth.members(earth.on[a.id]).filter((k) => k.state !== 'ours').length === 1)[0];
    if (go) earth.pick(go);
  }
  if (w.space && w.space.charter && !process.env.IDLE) {
    // Shipyards first, a fort in the middle, and mines once there is little left to land on.
    const { space } = w;
    const ours = space.list.filter((a) => a.state === 'ours');
    ours.forEach((a, k) => space.assign(a, space.taken > 21 ? 0 : a.trade === 'planet' ? 0 : k % 6 === 5 ? 2 : 1));
  }
  if (w.space?.streak && !process.env.IDLE) w.space.grab();
  if (w.moon) {
    // Rail whenever there is any left to lay, otherwise staff for the crust, as a person in a hurry would.
    const { moon } = w;
    if (!process.env.IDLE) moon.manifest = moon.track && moon.rail < 8 ? 2 : moon.target?.state === 'shut' ? 0 : 1;
    else if (moon.track) moon.manifest = 2;
    if (!moon.picked) {
      const key = moon.list.find((a) => a.state !== 'ours' && ['dairy', 'ice', 'dish', 'garage'].includes(a.trade) && moon.reachable(a) && w.isKnown(a.dx, a.dy));
      if (key) moon.pick(key);
    }
  }
  if (w.campus) {
    // Profit first, then half and half once there is a pad. A tap on a table every so often, as a person would.
    const { campus } = w;
    campus.duty = campus.pad ? 0.5 : 0;
    const long = campus.meetings.find((m) => m.stalls >= 0 && m.until - w.time < 50);
    if (long && !process.env.IDLE) campus.adjourn(long);
    if (!campus.picked) {
      const key = campus.list.find((a) => a.state !== 'ours' && (['accounts', 'research'].includes(a.trade) || (campus.alarm && ['legal', 'print', 'it'].includes(a.trade))) && w.isKnown(a.dx, a.dy));
      if (key) campus.pick(key);
    }
  }
  if (w.city) {
    // Quiet the phones first, then whatever is closest.
    const { city } = w;
    if (city.alarm && !city.picked) {
      const key = city.list.find((a) => a.state !== 'ours' && (a.trade === 'fire' || a.trade === 'police' || a.trade === 'tv' || a.trade === 'exchange') && w.isKnown(a.dx, a.dy));
      if (key) city.pick(key);
    }
    const boss = w.bugs?.list.find((b) => b.type.boss);
    if (boss && !w.strike) w.sendStrike(boss);
    return;
  }
  if (!w.strike && w.bugs && !c.war?.underway && !c.marching) {
    const army = (Math.min(90, w.count * 0.3) * 0.6 * w.traits.mob * w.traits.grip + w.count * w.traits.soldiers * w.traits.power) * w.traits.size * w.traits.sting;
    const prey = w.bugs.list.filter((b) => w.isKnown(b.x, b.y) && b.seen && b.type.person !== 'runs' && b.hp < army * (w.region === 'street' ? 300 : 80)).sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0];
    if (prey) w.sendStrike(prey);
  }
}

/** A simple player: digs when it can, takes up the current offer first, then buys whatever is cheapest. */
export function autoplay(c: Colony): boolean {
  explore(c);
  if (c.canMarch) c.marching = true;
  if (c.digChamber()) return true;
  const offer = c.offered && c.beat?.offer;
  if (offer && isDoor(offer)) return c.move(offer);
  const options = [
    ...RANKS.filter((r) => c.unlocked(r.id)).map((r) => ({ cost: c.rankCost(r.id), id: r.id as string, buy: () => c.buyRank(r.id) })),
    ...TRAITS.filter((t) => c.unlocked(t.id) && !c.traits.has(t.id)).map((t) => ({ cost: t.cost, id: t.id as string, buy: () => c.buyTrait(t.id) })),
  ].sort((a, b) => a.cost - b.cost);
  const wanted = offer && typeof offer === 'object' ? options.find((o) => Object.values(offer)[0] === o.id) : undefined;
  // Save up for the offer if it is within a couple of minutes' reach.
  const pick = wanted && wanted.cost < c.food + c.foodRate * 120 ? wanted : options[0];
  // Keep a little back so the queen can go on laying.
  const reserve = c.full ? 0 : EGG_COST * Math.min(5, c.places - c.world.count);
  return !!pick && c.food >= pick.cost + reserve && pick.buy();
}
