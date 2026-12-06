// My4MLife at Work: post-signup extras seam. STUB until P11 fills it (assessment history).
// The handler calls this once after a successful profile seed and swallows any failure.
export type SignupExtrasArgs = {
  sub: string; takenAt: string; score: number | null; band: string;
  top3: unknown[]; factorScores: Record<string, unknown>;
};

export async function recordSignupExtras(_args: SignupExtrasArgs): Promise<void> {
  return;
}
