// Test-only price ids (o_ = one month, r_ = every 28 days) for all 9 GLP skus. Test mode only, so `live` stays dark.
import { GLP1_SKUS, type Glp1Prices } from './lanes';

const ids = (p: string): Record<string, string> => Object.fromEntries(GLP1_SKUS.map((s) => [s, `${p}_${s}`]));
export const STACK_PRICES: Glp1Prices = { test: ids('o'), live: {}, refill: { test: ids('r'), live: {} } };
