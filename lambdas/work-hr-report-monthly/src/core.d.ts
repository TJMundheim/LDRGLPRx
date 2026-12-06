declare module '*/work-hr-report-core.mjs' {
  export function buildOrgReport(users: unknown[], opts: Record<string, unknown>): { suppressed: boolean; enrolled?: number; averageScore: number | null; [k: string]: unknown };
  export function renderOrgReportHtml(report: unknown): string;
}
