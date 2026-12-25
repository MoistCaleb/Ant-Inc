import type { RegionId } from './config';

/** What each place makes, and the places whose goods it can do something with. */
export const SUPPLY: Record<RegionId, { good: string; color: string; wants: RegionId[] }> = {
  yard: { good: 'soil', color: '#8a5a33', wants: ['country', 'city'] },
  kitchen: { good: 'crumbs', color: '#d9a05b', wants: ['moon', 'pantry'] },
  pantry: { good: 'vanilla', color: '#f0dfae', wants: ['yard', 'earth'] },
  street: { good: 'gossip', color: '#e5486b', wants: ['kitchen', 'campus'] },
  city: { good: 'paperwork', color: '#dfe5ee', wants: ['street', 'pantry'] },
  country: { good: 'corn', color: '#f2b632', wants: ['street', 'campus'] },
  earth: { good: 'salt', color: '#8fc4dd', wants: ['country', 'kitchen'] },
  campus: { good: 'meetings', color: '#7b6bb0', wants: ['city', 'earth'] },
  moon: { good: 'cheese', color: '#f5c542', wants: ['earth', 'campus'] },
  space: { good: 'stardust', color: '#b9a6ff', wants: ['moon', 'city'] },
};

/** What a load is worth to a place that wants it, to one that does not, and what each load that reaches head office adds to what the divisions pay. */
export const WANTED = 1.3;
export const UNWANTED = 0.6;
export const LOAD = 0.015;
/** Doors at the back of each place. */
export const DOCKS = 2;
export type Routes = Partial<Record<RegionId, RegionId>>;

/** Who sends straight to a place. Whoever has no other orders sends to head office. */
export const suppliers = (places: RegionId[], office: RegionId, routes: Routes, to: RegionId): RegionId[] => places.filter((k) => k !== office && (routes[k] ?? office) === to);

/** Loads leaving a place: its own, and whatever it made out of what it was sent. Nothing gets through a place in trouble. */
export function loads(places: RegionId[], office: RegionId, routes: Routes, at: RegionId, shut?: RegionId): number {
  if (at === shut) return 0;
  return (at === office ? 0 : 1) + suppliers(places, office, routes, at).reduce((n, k) => n + loads(places, office, routes, k, shut) * (at === office ? 1 : SUPPLY[at].wants.includes(k) ? WANTED : UNWANTED), 0);
}

/** Why goods cannot go somewhere, if they cannot. */
export function blocked(places: RegionId[], office: RegionId, routes: Routes, from: RegionId, to: RegionId): 'full' | 'circle' | undefined {
  if (to === office) return undefined;
  for (let k: RegionId | undefined = to; k; k = routes[k]) if (k === from) return 'circle';
  return suppliers(places, office, routes, to).filter((k) => k !== from).length >= DOCKS ? 'full' : undefined;
}
