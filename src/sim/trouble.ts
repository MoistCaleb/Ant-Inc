import type { BugKind } from './bugs';
import type { RegionId } from './config';

/** Something going wrong at a place head office has left. */
export interface Trouble {
  title: string;
  /** What the message to head office says, and what the player reads on arrival. */
  call: string;
  text: string;
  done: string;
  /** Somebody to see off, or addresses that have walked out and want taking back. */
  who?: BugKind;
  many: number;
}

export const TROUBLES: Partial<Record<RegionId, Trouble>> = {
  yard: {
    title: 'The neighbours want a lawn', who: 'mower', many: 1,
    call: 'Somebody is mowing the yard. Head office number one is in the way of the stripes.',
    text: 'The Homeowners Association says a mound is not a lawn feature. It has sent a ride-on mower. Tap it to send everybody.',
    done: 'The mower is ours, and so is the lawn. The Homeowners Association is now an ant.',
  },
  kitchen: {
    title: 'There is a start-up in the walls', who: 'startup', many: 8,
    call: 'Cockroaches in the kitchen are calling themselves a platform.',
    text: 'Eight founders, no product, and they are eating the division. Close every one of them down.',
    done: 'The start-up has been acquired. It turned out to be a cupboard.',
  },
  pantry: {
    title: 'Nobody can cancel the subscription', who: 'subscription', many: 1,
    call: 'Something large in the pantry renews itself every month.',
    text: 'It takes a little of everything, and it is up out of reach until it settles down to eat. That is when you cancel it.',
    done: 'Subscription cancelled. It asked us twice if we were sure.',
  },
  street: {
    title: 'The van that plays the music', who: 'van', many: 1,
    call: 'An ice cream van has parked on the Street, and staff are taking very long lunches.',
    text: 'It plays the tune, they walk up to it, and it drives over them. Turn the music off.',
    done: 'The music has stopped. Everybody gets a cone. It is the same cone.',
  },
  city: {
    title: 'The rent strike', many: 5,
    call: 'Five buildings in the City have changed the locks and stopped paying.',
    text: 'Same tenants, much better doors. Take all five addresses back.',
    done: 'The strike is over. The tenants won a bench. We own the bench.',
  },
  country: {
    title: 'The lobbyists', who: 'lobby', many: 5,
    call: 'Limousines are going round Antmerica, buying lunch for our own managers.',
    text: 'Five limousines, one per opinion. They are out on the roads. Find them and show them out.',
    done: 'The lobbyists have been shown the lobby.',
  },
  earth: {
    title: 'An offer with eight arms', who: 'kraken', many: 1,
    call: 'Something in the sea is shaking hands with the whole coast at once.',
    text: 'It calls it a merger. It goes under when it has said enough, and comes up along the south coast. Meet it there.',
    done: 'The merger is off. It has let go of the coast, one arm at a time.',
  },
  campus: {
    title: 'Somebody replied to all', who: 'replyall', many: 6,
    call: 'An email about a lost mug has gone to the entire office, and the entire office has answered.',
    text: 'It is out of the computers and going round the building. Stop all six threads. Do not reply.',
    done: 'The thread is dead. Somebody has just asked to be taken off it.',
  },
  moon: {
    title: 'The Moon has gone mouldy', many: 5,
    call: 'Five craters have gone blue, and the crust has grown back thicker.',
    text: 'It is cheese, and we did leave it out. Dig all five craters clear again.',
    done: 'The mould has been scraped off and sold as a stronger cheese.',
  },
};

/** From the Street on there is enough behind us for some of it to go wrong. */
export const TROUBLE_FROM: RegionId = 'street';
/** Seconds before the first one, after one the player dealt with, and after one a manager did. */
export const TROUBLE_FIRST = 240;
export const TROUBLE_REST = 600;
export const TROUBLE_AGAIN = 900;
/** Share of what the divisions pay that goes missing meanwhile. */
export const TROUBLE_COST = 0.1;
/** Seconds a manager takes over it, in the right job and in any other. */
export const TROUBLE_SUITED = 480;
export const TROUBLE_UNSUITED = 960;
/** What sorting one out in person adds to what the divisions pay for good, how often that counts, and the reward in seconds of income. */
export const LESSON = 0.02;
export const LESSONS = 25;
export const REWARD = 240;
