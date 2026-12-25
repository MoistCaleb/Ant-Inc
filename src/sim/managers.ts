import type { RegionId } from './config';

/** What somebody is good at. */
export type Craft = 'haul' | 'build' | 'guard' | 'care' | 'find';

export const CRAFTS: Record<Craft, { name: string; effect: string }> = {
  haul: { name: 'Hauling', effect: 'heavier loads' },
  build: { name: 'Building', effect: 'faster work on doors, crusts and landings' },
  guard: { name: 'Security', effect: 'stronger guards' },
  care: { name: 'People', effect: 'faster hiring' },
  find: { name: 'Finding', effect: 'better food' },
};

/** Who can run a place, by the beat that brought them in. */
export const MANAGERS: Record<string, Craft> = {
  zinnia: 'haul', lou: 'haul', magnus: 'haul', stowaway: 'haul', hop: 'haul',
  sexton: 'build', brick: 'build', span: 'build', drill: 'build', garden: 'build',
  heddie: 'guard', snap: 'guard', bull: 'guard', armour: 'guard', plug: 'guard',
  mabel: 'care', paz: 'care', amber: 'care', naps: 'care', aunt: 'care',
  stella: 'find', tandy: 'find', nefer: 'find', window: 'find', compass: 'find',
};

/** What each place could do with. */
export const WANTS: Record<RegionId, Craft> = {
  yard: 'find', kitchen: 'haul', pantry: 'care', street: 'guard', city: 'build', country: 'care', earth: 'haul', campus: 'find', moon: 'build', space: 'guard',
};

/** What a manager adds to the profit of every division, in the right job and in any other. */
export const SUITED = 0.08;
export const UNSUITED = 0.04;
/** What one adds to the whole company at their own craft, wherever they are put. */
export const PERK = 0.05;
