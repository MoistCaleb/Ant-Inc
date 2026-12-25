/** What an ant is up to. In a file of its own so that places can use it without loading the world first. */
export const enum State {
  Search = 0,
  CarryHome = 1,
  EmptyHome = 2,
  Inside = 3,
  /** Carrying soil out to the mound. */
  Dump = 4,
  /** Part of a team haul: position is set by the haul. */
  Haul = 5,
  /** A soldier on duty. */
  Patrol = 6,
  /** Mapping new ground. */
  Survey = 7,
  /** Out to bring down a bug. */
  Strike = 8,
}
