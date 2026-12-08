import type { AnalysisThresholds } from '@/lib/types';

export const TEAM_LABEL = 'BLUE VALLEY';

export const APP_NAME = 'Overdesk';
export const APP_TAGLINE = 'One desk, your whole business.';

export const MODULE_WEIGHTS = {
  inventory: 0.3,
  customers: 0.3,
  workload: 0.2,
  expenses: 0.2,
} as const;

export const DEFAULT_THRESHOLDS: AnalysisThresholds = {
  minDaysOfStock: 7,
  overstockDays: 60,
  deadStockDays: 30,
  overloadPct: 110,
  underusePct: 60,
  customerAtRiskScore: 35,
  customerLostScore: 65,
  expenseZScore: 3,
  growthThresholdPct: 20,
};

export const BUSINESS_TYPE_TIPS: Record<
  'Small business' | 'Institute' | 'Industry',
  string
> = {
  'Small business':
    'Start with Inventory and Customers to protect daily cash flow and repeat orders.',
  Institute:
    'Read Inventory as supplies and lab equipment, Customers as students or members, Workload as staff hours, and Expenses as department spending.',
  Industry:
    'Focus on supplier lead times, shift overtime cost, and category expense anomalies first.',
};
