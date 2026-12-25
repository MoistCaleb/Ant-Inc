import { it } from 'vitest';
import { expectWorthIt } from './income';

it('pays off: carrying', () => expectWorthIt({ jaws: { carry: 1.5 }, team: { team: true } }));
