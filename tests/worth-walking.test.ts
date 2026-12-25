import { it } from 'vitest';
import { expectWorthIt } from './income';

it('pays off: walking', () => expectWorthIt({ stride: { speed: 1.5 }, trunk: { trunk: true } }));
