import type { RegionId } from './config';
import type { Person } from './story';

/** Somebody very big who would like to buy us, and could be bought instead. */
export interface Buyer {
  who: Person;
  firm: string;
  title: string;
  memo: string;
  fact: string;
  /** What the papers say once she works for us. */
  done: string;
  /** Whose goods she wants to see travel, and through how many places. */
  route?: { from: RegionId; stops: number };
  /** Tints for her, and for her lawn, and what colour her front door is. */
  shell: string;
  lawn: string;
  door: string;
}

export const BUYERS: Buyer[] = [
  {
    who: { name: 'Regina Grand', job: 'Chair, Grand & Daughters', color: '#7a4a34', hat: 'big' }, firm: 'Grand & Daughters', title: 'What a sweet little company',
    memo: 'Oh, look at you! With your little planets! I nearly trod on you. I was going to brush you off the step and then I saw that you had a FLAG. We do doorsteps, dear, the whole street, both sides. I should like to buy you. My offer is one crumb, and before you say anything, it is the one you are standing on. Have a think. My girls will go through your books. If it is all in order I suppose you could always buy me. Ha! Ha ha. Oh, that is good. I must tell the girls.',
    fact: 'The biggest ants there have ever been lived about 50 million years ago. Titanomyrma queens were as big as a hummingbird.',
    done: 'Grand & Daughters is ours. Regina has asked for a smaller desk, out of politeness.', shell: '#ffffff', lawn: '#ffffff', door: '#b8322b',
  },
  {
    who: { name: 'Duchess Enorma', job: 'Owner, Enormous Holdings', color: '#8a3a4a', hat: 'tiara' }, firm: 'Enormous Holdings', title: 'Was that you, squeaking?',
    memo: 'One was having the lawn looked at, and one was told that Regina Grand now works for a crumb. One did not know that Regina was for sale. One had been using her as a doorstop. Very well. One will give you a lawn for the lot. One has a great many. I am told that you move earth about for a living, so show me: I want to see soil from that first little yard go through three of your places before it gets to you. One likes to see things handled.',
    fact: 'The biggest ants alive are driver ant queens in Africa. One can be five centimetres long, and lays more than a million eggs a month.',
    done: 'Enormous Holdings is ours. The Duchess has been given a lanyard. She is wearing it as a tiara.', route: { from: 'yard', stops: 3 }, shell: '#ff9c9c', lawn: '#c4d6ff', door: '#1d3c7c',
  },
  {
    who: { name: 'Baroness Vast', job: 'Vast, Vaster & Vastest', color: '#4a4a6a', hat: 'top' }, firm: 'Vast, Vaster & Vastest', title: 'I am all three of them',
    memo: 'There were partners. I ate them. That is what a partnership is. Now, I have your accounts here, on the head of a pin, and I will say this for you, you are tidy. I can offer you a county. You would not notice it was a county. It would just seem to go on a bit. But I do not buy a company that cannot shift corn. Four places, one after another, and it had better be warm when it arrives.',
    fact: 'One supercolony of red wood ants on the coast of Hokkaido was counted at 306 million workers, in 45,000 nests that were all joined up.',
    done: 'Vast, Vaster & Vastest is ours. All three partners were the same signature.', route: { from: 'country', stops: 4 }, shell: '#9fb0ff', lawn: '#ffe29a', door: '#2f6b4a',
  },
  {
    who: { name: 'Mother Colossa', job: 'Founder, General Everything', color: '#c08a3a', hat: 'straw' }, firm: 'General Everything', title: 'Come here, let me look at you',
    memo: 'You are not eating enough. How many planets is it? Seven? You are skin and bone. I make everything, love. Weather. Tuesdays. I have a drawer with your whole sky in it, I use it for buttons. I will give you the drawer. No? Stubborn! Good. I was the same at your age, I was only the size of a galaxy. Well then, make me a sandwich. Send me that cheese the long way round, five places, and we will see who works for who.',
    fact: 'A count in 2022 put the number of ants on Earth at about 20 quadrillion. That is 2.5 million for every human.',
    done: 'General Everything is ours, including Tuesdays.', route: { from: 'moon', stops: 5 }, shell: '#ffe08a', lawn: '#ffb9d8', door: '#d99a1b',
  },
  {
    who: { name: 'The Remainder', job: 'Everything else, plc', color: '#2a2a3a', hat: 'nightshades' }, firm: 'Everything Else, plc', title: 'We are what is left',
    memo: 'There is you. There is what you have bought. And there is us. We are the rest of it. We have read your terms and conditions, and we are the first who ever did. We are not angry. We only want to know that it will be looked after. Six places for the vanilla, please, since you ask. We had some once. It was a long time ago, and it was very nice, and it was in a tin, in the dark, and somebody very small was opening the lid.',
    fact: 'All the ants on Earth weigh more than all its wild birds and wild mammals put together.',
    done: 'Everything Else is ours. There is no longer a rest of it.', route: { from: 'pantry', stops: 6 }, shell: '#7f86b8', lawn: '#8f8ad8', door: '#3a2f6b',
  },
  {
    who: { name: 'The Queen', job: 'Founder, Queen & Co.', color: '#7a2f1c', hat: 'crown' }, firm: 'Queen & Co.', title: 'Hold on. That is me',
    memo: 'I went up to have a look at who was left. There was a door, and a step, and a bootprint, and somebody very big, bending down. I know that crown. It is MY crown. So I waved, and she waved, and I said are you selling, and she said are YOU selling, and we both said no at the same time. We have got the same lawyer. He is thrilled. I do not know if she is the top of it or if we are the bottom of it. There is only one way to find out, and I have always been a good judge of a company. Get me the big pen.',
    fact: 'Most ant colonies, whatever they become, start with one queen, alone, in a hole she dug herself.',
    done: 'Queen & Co. has bought Queen & Co. It is the best thing we have ever owned.', route: { from: 'kitchen', stops: 6 }, shell: '#ff8f6a', lawn: '#ffffff', door: '#b8322b',
  },
];

/** Whoever makes the bid after so many buyouts. After the last one it is always us, one size up. */
export function buyer(n: number): Buyer {
  const last = BUYERS.length - 1;
  if (n <= last) return BUYERS[n];
  const from = (['yard', 'moon', 'pantry', 'kitchen'] as const)[n % 4];
  return {
    ...BUYERS[last], title: `Me again, size ${n - last + 1}`, route: { from, stops: 6 },
    memo: 'I waved, and she waved. She is bigger than the last one. She says that she bought somebody small this morning, and it was the best thing she ever did, and did I feel anything? I did, a bit. She has the same crumb and the same step and the same bootprint, and there is somebody bending down to look at HER. Same terms. Same lawyer. He has bought a boat.',
    done: 'Queen & Co. has bought Queen & Co. again. It keeps being worth it.',
  };
}

/** What each buyout does to all income, and to how many of us there are. */
export const BIGGER = 3;
export const HEADS = 1000;
/** Seconds from the end of the story to the first offer, and from each buyout to the next. */
export const FIRST_BID = 30;
export const NEXT_BID = 180;
/** How much faster trouble turns up while somebody is going through the books. */
export const PRYING = 3;
/** What each trouble sorted out in person takes off her price, and how many count. */
export const HAGGLE = 0.1;
export const HAGGLES = 5;

/** What her side will look for: places run by just the right person, what supply lines add, troubles sorted out in person since the offer, and the price in seconds of income. */
export const terms = (n: number) => ({
  people: Math.min(9, 3 + 2 * n),
  supply: Math.min(0.4, 0.18 + 0.06 * n),
  sorted: Math.min(3, 1 + Math.floor(n / 2)),
  seconds: Math.min(3600, 900 + 450 * n),
});
