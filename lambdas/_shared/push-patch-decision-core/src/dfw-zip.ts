// Greater Dallas-Fort Worth ZIP check: the single place the DFW rule lives. Pure, no I/O.
// Rule is 3-digit prefixes (simple on purpose). The edges run wider than the metro: 750 reaches Sherman/Denison
// (Grayson Co.), 751 reaches Corsicana (Navarro Co.) and Mabank/Eustace, 760 reaches Granbury, Glen Rose and Mineral Wells,
// 762 reaches Gainesville, Bowie and Nocona. Tighten to 5-digit lists only if TJ wants those excluded.
export const DFW_ZIP3 = ['750', '751', '752', '753', '760', '761', '762'] as const;

export type DfwStatus = 'dfw' | 'outside' | 'invalid';

/** First 5 digits of a ZIP or ZIP+4 ("75034", "75034-1234", "750341234"), else undefined. */
export function normalizeZip(zip: unknown): string | undefined {
  const m = /^(\d{5})(?:-?(\d{4}))?$/.exec(String(zip ?? '').trim());
  return m ? m[1] : undefined;
}

export function dfwStatus(zip: unknown): DfwStatus {
  const z = normalizeZip(zip);
  if (!z) return 'invalid';
  return (DFW_ZIP3 as readonly string[]).includes(z.slice(0, 3)) ? 'dfw' : 'outside';
}

/** The one delivery line for TJ's GLP pharmacy-order emails. */
export function deliveryLine(zip: unknown): string {
  const s = dfwStatus(zip);
  return s === 'dfw' ? 'DFW: pharmacy-filled syringes, home delivery' : s === 'outside' ? 'Outside DFW: standard shipping' : 'Check the address: no valid ZIP';
}
