/** Payroll — lawful and agreed deductions only (P3, D47, D48). */

export interface TaxSlab {
  upTo: number; // annual taxable income upper bound (Infinity for last)
  fixed: number;
  rate: number; // percent on excess over previous bound
  from: number;
}

/** Salaried-class slabs (configurable; defaults per current FBR schedule). */
export const DEFAULT_TAX_SLABS: TaxSlab[] = [
  { from: 0, upTo: 600_000, fixed: 0, rate: 0 },
  { from: 600_000, upTo: 1_200_000, fixed: 0, rate: 1 },
  { from: 1_200_000, upTo: 2_200_000, fixed: 6_000, rate: 11 },
  { from: 2_200_000, upTo: 3_200_000, fixed: 116_000, rate: 23 },
  { from: 3_200_000, upTo: 4_100_000, fixed: 346_000, rate: 30 },
  { from: 4_100_000, upTo: Infinity, fixed: 616_000, rate: 35 },
];

export function annualTax(annualIncome: number, slabs = DEFAULT_TAX_SLABS) {
  const slab = slabs.find((s) => annualIncome <= s.upTo) ?? slabs[slabs.length - 1];
  return Math.round(slab.fixed + ((annualIncome - slab.from) * slab.rate) / 100);
}

export function monthlyTax(monthlyGross: number, slabs = DEFAULT_TAX_SLABS) {
  return Math.round(annualTax(monthlyGross * 12, slabs) / 12);
}

export const EOBI_EMPLOYEE = 370; // 1% of minimum wage

export interface SalaryStructure {
  basic: number;
  houseRent: number;
  conveyance: number;
  medical: number;
  special: number;
  providentFund: boolean;
  loanInstalment: number;
}

export interface PayslipLine {
  label: string;
  kind: "earning" | "deduction";
  amount: number;
}

/** D48 — only approved unpaid leave days reduce pay, pro-rated by calendar days. */
export function computePayslip(s: SalaryStructure, opts: { daysInMonth: number; unpaidLeaveDays: number; workedDays?: number; arrears?: number }) {
  const gross = s.basic + s.houseRent + s.conveyance + s.medical + s.special;
  const payableDays = (opts.workedDays ?? opts.daysInMonth) - opts.unpaidLeaveDays;
  const factor = Math.max(0, payableDays) / opts.daysInMonth;
  const earnings: PayslipLine[] = [
    { label: "Basic pay", kind: "earning", amount: Math.round(s.basic * factor) },
    { label: "House rent", kind: "earning", amount: Math.round(s.houseRent * factor) },
    { label: "Conveyance", kind: "earning", amount: Math.round(s.conveyance * factor) },
    { label: "Medical", kind: "earning", amount: Math.round(s.medical * factor) },
  ];
  if (s.special) earnings.push({ label: "Special allowance", kind: "earning", amount: Math.round(s.special * factor) });
  if (opts.arrears) earnings.push({ label: "Increment arrears", kind: "earning", amount: opts.arrears });
  const totalEarnings = earnings.reduce((a, l) => a + l.amount, 0);
  const deductions: PayslipLine[] = [
    { label: "Income tax (FBR)", kind: "deduction", amount: monthlyTax(totalEarnings) },
    { label: "EOBI", kind: "deduction", amount: EOBI_EMPLOYEE },
  ];
  if (s.providentFund) deductions.push({ label: "Provident fund", kind: "deduction", amount: Math.round(s.basic * 0.0833) });
  if (s.loanInstalment) deductions.push({ label: "Advance instalment (agreed)", kind: "deduction", amount: s.loanInstalment });
  const totalDeductions = deductions.reduce((a, l) => a + l.amount, 0);
  return { gross, earnings, deductions, totalEarnings, totalDeductions, net: totalEarnings - totalDeductions };
}
