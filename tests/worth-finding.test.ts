import { it } from 'vitest';
import { expectWorthIt } from './income';

it('pays off: finding', () => expectWorthIt({ tandem: { tandem: true }, antennae: { smell: 2.75, value: 1.4 } }));
