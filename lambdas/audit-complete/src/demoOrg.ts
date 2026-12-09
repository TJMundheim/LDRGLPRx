// Employer demo (TJ 2026-12-09): people tagged to the 'demo' company get one extra line in the welcome email.
export const DEMO_ORG = 'demo';
export const isDemoOrg = (code: unknown): boolean => code === DEMO_ORG;
