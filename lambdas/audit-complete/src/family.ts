// My4MLife at Work: family invite lookup. STUB until P31 fills it (WorkFamily GetItem).
// Contract: valid code -> {code, kind}; anything else -> null. Never logs the raw code.
export type FamilyInvite = { code: string; kind: 'spouse' | 'parent' };

export async function resolveFamily(_raw: unknown): Promise<FamilyInvite | null> {
  return null;
}
