/** Cost-of-doing-nothing math for /work/cost. Pure; no DOM. Every input is the employer's own estimate. */
export interface CostInputs {
  headcount: number;
  /** Share of employees aged 40+, 0 to 1. */
  shareOver40: number;
  /** Share of those employees likely caring for an aging parent, 0 to 1. */
  shareCaring: number;
  /** Average annual pay per employee. */
  annualPay: number;
  /** Hours of work lost per caregiver per week: low and high estimate. */
  hoursLostLow: number;
  hoursLostHigh: number;
  /** Working weeks per year. */
  weeksPerYear: number;
  /** Paid hours per year, used for hourly rate. */
  paidHoursPerYear: number;
}

export interface CostResult {
  caregivers: number;
  hoursLow: number;
  hoursHigh: number;
  dollarsLow: number;
  dollarsHigh: number;
  hourlyRate: number;
  assumptions: { label: string; value: number; source: string }[];
}

const num = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
const share = (n: number) => Math.min(1, num(n));

export function computeCost(i: CostInputs): CostResult {
  const caregivers = num(i.headcount) * share(i.shareOver40) * share(i.shareCaring);
  const perYearLow = num(i.hoursLostLow) * num(i.weeksPerYear);
  const perYearHigh = Math.max(num(i.hoursLostHigh), num(i.hoursLostLow)) * num(i.weeksPerYear);
  const hoursLow = caregivers * perYearLow;
  const hoursHigh = caregivers * perYearHigh;
  const hourlyRate = num(i.paidHoursPerYear) > 0 ? num(i.annualPay) / num(i.paidHoursPerYear) : 0;
  return {
    caregivers,
    hoursLow,
    hoursHigh,
    dollarsLow: hoursLow * hourlyRate,
    dollarsHigh: hoursHigh * hourlyRate,
    hourlyRate,
    assumptions: [
      { label: 'Employees', value: i.headcount, source: 'your number' },
      { label: 'Share aged 40 or older', value: i.shareOver40, source: 'your estimate' },
      { label: 'Share of those caring for an aging parent', value: i.shareCaring, source: 'your estimate' },
      { label: 'Average annual pay', value: i.annualPay, source: 'your number' },
      { label: 'Hours lost per caregiver per week, low', value: i.hoursLostLow, source: 'your estimate' },
      { label: 'Hours lost per caregiver per week, high', value: i.hoursLostHigh, source: 'your estimate' },
      { label: 'Working weeks per year', value: i.weeksPerYear, source: 'standard full-time year, change it if yours differs' },
      { label: 'Paid hours per year', value: i.paidHoursPerYear, source: 'standard full-time year, change it if yours differs' },
    ],
  };
}

export const fmtMoney = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
export const fmtHours = (n: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n);
