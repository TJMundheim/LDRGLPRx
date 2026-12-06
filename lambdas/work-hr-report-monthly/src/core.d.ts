declare module '*/work-hr-report-core.mjs' {
  export function buildOrgReport(users: unknown[], opts: Record<string, unknown>): { suppressed: boolean; enrolled?: number; averageScore: number | null; [k: string]: unknown };
  export function renderOrgReportHtml(report: unknown): string;
}

declare module '*/work-peo-rollup-core.mjs' {
  export function orgRollupRow(users: unknown[], opts: Record<string, unknown>): Record<string, unknown>;
  export function buildPeoRollup(rows: unknown[], opts: Record<string, unknown>): { suppressed: boolean; enrolled?: number; [k: string]: unknown };
  export function renderPeoRollupHtml(rollup: unknown, opts?: { name?: string }): string;
}
