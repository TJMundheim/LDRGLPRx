// My4MLife at Work: post-signup extras seam. Fills in the dated assessment history (F1).
// The handler calls this once after a successful profile seed and swallows any failure;
// it must also never throw on its own.
import { appendAssessment } from './assessmentHistory';

export type SignupExtrasArgs = {
  sub: string; takenAt: string; score: number | null; band: string;
  top3: unknown[]; factorScores: Record<string, unknown>;
};

export async function recordSignupExtras(args: SignupExtrasArgs): Promise<void> {
  try {
    await appendAssessment(args);
  } catch {
    // never fail the signup
  }
}
