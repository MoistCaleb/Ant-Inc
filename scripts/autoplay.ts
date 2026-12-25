import { RANKS, TRAITS } from '../src/sim/abilities';
import { EGG_COST, type Colony } from '../src/sim/colony';

/** A simple player: digs when it can, takes up the current offer first, then buys whatever is cheapest. */
export function autoplay(c: Colony): boolean {
  if (c.canMarch) c.marching = true;
  if (c.digChamber()) return true;
  const offer = c.offered && c.beat?.offer;
  const options = [
    ...RANKS.filter((r) => c.unlocked(r.id)).map((r) => ({ cost: c.rankCost(r.id), id: r.id as string, buy: () => c.buyRank(r.id) })),
    ...TRAITS.filter((t) => c.unlocked(t.id) && !c.traits.has(t.id)).map((t) => ({ cost: t.cost, id: t.id as string, buy: () => c.buyTrait(t.id) })),
  ].sort((a, b) => a.cost - b.cost);
  const wanted = offer && offer !== 'digging' ? options.find((o) => Object.values(offer)[0] === o.id) : undefined;
  // Save up for the offer if it is within a couple of minutes' reach.
  const pick = wanted && wanted.cost < c.food + c.foodRate * 120 ? wanted : options[0];
  // Keep a little back so the queen can go on laying.
  const reserve = c.full ? 0 : EGG_COST * Math.min(5, c.capacity - c.world.count);
  return !!pick && c.food >= pick.cost + reserve && pick.buy();
}
