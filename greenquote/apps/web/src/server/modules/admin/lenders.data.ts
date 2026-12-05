export interface LenderDefaults {
  lenderId: string;
  name: string;
  minCreditScore: number;
  maxLoanAmountMinor: number;
  allowedTerms: number[];
  baseAprPct: number;
  isActive: boolean;
}

/**
 * Default lender panel. Inserted into MongoDB (LenderConfig collection) on first use;
 * after that the database is the source of truth and these values are never re-applied.
 */
export const defaultLenders: Record<string, LenderDefaults> = {
  lnd_sbi: {
    lenderId: "lnd_sbi",
    name: "State Bank of India (Surya Ghar Solar Loan)",
    minCreditScore: 680,
    maxLoanAmountMinor: 60000000,
    allowedTerms: [36, 60, 84, 120],
    baseAprPct: 7.0,
    isActive: true,
  },
  lnd_tata_capital: {
    lenderId: "lnd_tata_capital",
    name: "Tata Capital Clean Tech POS",
    minCreditScore: 700,
    maxLoanAmountMinor: 100000000,
    allowedTerms: [60, 84, 120],
    baseAprPct: 7.75,
    isActive: true,
  },
  lnd_ireda: {
    lenderId: "lnd_ireda",
    name: "IREDA Rooftop Green Finance",
    minCreditScore: 650,
    maxLoanAmountMinor: 80000000,
    allowedTerms: [60, 120, 180],
    baseAprPct: 7.25,
    isActive: true,
  },
};
