import type { RegionId } from './sim/config';
import type { Person } from './sim/story';

/** Writes to you when you have been out for a while. */
export const NIGHT: Person = { name: 'Dot', job: 'Night manager', color: '#2b2f4a', hat: 'shades' };
export const NAPS = 'Fire ant workers do not sleep through the night. They take about 250 naps a day, of about a minute each, so somebody is always up.';

/** What went on in each place. The numbers go underneath. */
const NIGHTS: Record<RegionId, string[]> = {
  yard: [
    'A leaf came down at about two. We held a meeting about it. It is still a leaf.',
    'Something walked past with a great many legs. I counted them, to be polite. It did not stop.',
    'Quiet night. Gary carried the same crumb round the nest four times. I did not like to say anything.',
  ],
  kitchen: [
    'The fridge stopped humming at three and everybody woke up. Then it started again and everybody pretended they had not.',
    'Somebody came down for a glass of water. We were a floor tile for four minutes. I have never been so proud.',
    'The tap dripped. We put a bucket under it. The bucket was a bottle top and I am told it was heroic.',
  ],
  pantry: [
    'A packet of crisps shifted in the night. Eleven staff have asked for counselling. I gave them a crisp.',
    'The cat sat outside the door from one until four. We could hear it thinking.',
    'Two of the big ones got stuck in the biscuit tin. They say that they were not stuck. They have gained weight.',
  ],
  street: [
    'A jogger went by at five in the morning. Nobody chased him. We felt that he had enough going on.',
    'Someone left a whole kebab on the wall. There was a short ceremony.',
    'The streetlight flickered and two hundred of us stopped for it. It was not a signal. It is now.',
  ],
  city: [
    'The night bus is ours. Nobody decided it. We were all on it, and then nobody else was.',
    'City Hall left a light on. We sent somebody in to turn it off. She has been made a deputy.',
    'A pigeon asked to see the manager. I am the manager. We have reached an understanding.',
  ],
  country: [
    'Three states rang in the night to ask if you were cross with them. I said that you were asleep. They found that worse.',
    'The late news did eleven minutes on us and called it a quiet day.',
    'A diner in the middle of nowhere stayed open for us all night. We have left a tip. It was the diner.',
  ],
  earth: [
    'It was not night everywhere, it turns out. I have been managing the night for eight months and nobody told me that it moves.',
    'The sea came in and then it went out again. I have put it on the rota.',
    'Somebody in Finland said good morning to one of us. It is all over the office.',
  ],
  campus: [
    'The late meeting finished. Then it was the early meeting. The same people were in it.',
    'A cleaner turned off the lights on four hundred staff and they carried on typing. I found it beautiful. I have told no one.',
    'Someone microwaved fish. We know who. HR is building a case.',
  ],
  moon: [
    'Night here lasts for two weeks. I would like it noted that I am paid by the night.',
    'Somebody dropped a spanner at eleven. It landed at ten past.',
    'We heard a noise outside. There is no air outside. We have decided not to have heard it.',
  ],
  space: [
    'It is always night out here. I have never been so happy, or so tired.',
    'Saturn wobbled. We gave the ring a push. It is fine. If anybody asks, it was always like that.',
    'A light went past at four, very fast, and waved. We waved back. I have no form for this.',
  ],
};
export const nightAt = (at: RegionId): string => NIGHTS[at][Math.floor(Math.random() * NIGHTS[at].length)];
