// Which monthly box of a GLP stack order this is. Box 1 is the first order; every paid refill is the next box. The one place this is
// worked out: refills, Orders boxNumber (payouts), the reorder page and the grant script use it. Import-free: infra scripts load it directly.
// boxBase = refills already used under earlier grants of the same order (absent = 0), because a new grant restarts refillsUsed at 0.
type Count = { refillsUsed?: number; boxBase?: number };

/** The box that refill number n of the current grant is. */
export const boxOf = (auth: Count | undefined, refillNumber: number): number => Number(auth?.boxBase ?? 0) + refillNumber + 1;
/** The box the next refill will be, read before its slot is claimed. */
export const nextBox = (auth: Count | undefined): number => boxOf(auth, Number(auth?.refillsUsed ?? 0) + 1);
/** boxBase for a new grant that replaces this one. */
export const nextBoxBase = (old: Count | undefined): number => Number(old?.boxBase ?? 0) + Number(old?.refillsUsed ?? 0);
