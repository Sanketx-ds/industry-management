export type BusinessType = 'Small business' | 'Institute' | 'Industry';

export type ModuleName = 'inventory' | 'customers' | 'workload' | 'expenses';

export type Severity = 'Critical' | 'Warning' | 'Info';

export type ActionStatus = 'To do' | 'Done' | 'Ignored';

export interface UserProfile {
  fullName: string;
  firstName: string;
  phone: string;
  email: string;
  businessType: BusinessType;
  createdAt: string;
}

export interface InventoryRow {
  date: string;
  product: string;
  qty_sold: number;
  stock: number;
  lead_time_days: number;
  unit_price: number;
  unit_cost: number;
}

export interface CustomerRow {
  customer_id: string;
  customer_name: string;
  days_since_last_purchase: number;
  orders: number;
  total_spend: number;
  complaints: number;
  favorite_product: string;
}

export interface WorkloadRow {
  employee: string;
  tasks_assigned: number;
  hours_logged: number;
  overtime_hours: number;
  capacity_hours: number;
  hourly_rate_inr: number;
}

export interface ExpenseRow {
  date: string;
  vendor: string;
  amount: number;
  category: string;
}

export interface RawDataset {
  inventory: InventoryRow[];
  customers: CustomerRow[];
  workload: WorkloadRow[];
  expenses: ExpenseRow[];
}

export interface AnalysisThresholds {
  minDaysOfStock: number;
  overstockDays: number;
  deadStockDays: number;
  overloadPct: number;
  underusePct: number;
  customerAtRiskScore: number;
  customerLostScore: number;
  expenseZScore: number;
  growthThresholdPct: number;
}

export type AbcClass = 'A' | 'B' | 'C';
export type ForecastConfidence = 'Low' | 'Medium' | 'High';

export interface InventoryProductMetric {
  product: string;
  latestDate: string;
  observationDays: number;
  currentStock: number;
  leadTimeDays: number;
  unitPrice: number;
  unitCost: number;
  avgDailyDemand: number;
  demandStdDev: number;
  safetyStock: number;
  reorderPoint: number;
  daysOfStock: number;
  isStockoutRisk: boolean;
  isDeadStock: boolean;
  isOverstock: boolean;
  isGrowthOpportunity: boolean;
  overstockCashTied: number;
  deadStockValue: number;
  reorderQty: number;
  reorderValue: number;
  totalRevenue: number;
  abcClass: AbcClass;
  trendPct: number;
  forecastConfidence: ForecastConfidence;
  stockoutLoss: number;
  flags: string[];
}

export interface InventoryAnalysis {
  loaded: boolean;
  products: InventoryProductMetric[];
  stockoutCount: number;
  deadStockCount: number;
  overstockCount: number;
  growthCount: number;
  totalReorderValue: number;
  totalStockoutLoss: number;
  totalOverstockCash: number;
  totalDeadStockValue: number;
  moduleRisk: number;
}

export type CustomerSegment = 'Loyal' | 'At-risk' | 'Likely lost';
export type RfmGroup =
  | 'Champions'
  | 'Loyal regulars'
  | 'Big spenders'
  | 'Needs attention'
  | 'Dormant';

export interface CustomerMetric extends CustomerRow {
  riskScore: number;
  segment: CustomerSegment;
  rfmGroup: RfmGroup;
  rQuartile: number;
  fQuartile: number;
  mQuartile: number;
  revenueAtRisk: number;
  mainReason: string;
}

export interface CustomerAnalysis {
  loaded: boolean;
  customers: CustomerMetric[];
  loyalCount: number;
  atRiskCount: number;
  lostCount: number;
  totalRevenueAtRisk: number;
  rfmCounts: Record<RfmGroup, number>;
  moduleRisk: number;
}

export type WorkloadStatus = 'Overloaded' | 'Balanced' | 'Underused';

export interface WorkloadEmployeeMetric extends WorkloadRow {
  loadPct: number;
  status: WorkloadStatus;
  overtimeCost: number;
  reason: string;
}

export interface WorkloadRebalanceSuggestion {
  fromEmployee: string;
  toEmployee: string;
  tasksToMove: number;
  estimatedHoursSaved: number;
  reason: string;
}

export interface WorkloadAnalysis {
  loaded: boolean;
  employees: WorkloadEmployeeMetric[];
  overloadedCount: number;
  underusedCount: number;
  balancedCount: number;
  totalOvertimeCost: number;
  rebalanceSuggestions: WorkloadRebalanceSuggestion[];
  moduleRisk: number;
}

export type ExpenseAnomalyKind =
  | 'Duplicate'
  | 'Category outlier'
  | 'Weekend round payment';

export interface ExpenseAnomaly {
  id: string;
  kind: ExpenseAnomalyKind;
  date: string;
  vendor: string;
  category: string;
  amount: number;
  impactInr: number;
  severity: Severity;
  reason: string;
}

export interface ExpenseCategoryTrend {
  category: string;
  last30Days: number;
  prev30Days: number;
  deltaInr: number;
  deltaPct: number;
}

export interface ExpenseAnalysis {
  loaded: boolean;
  totalSpend: number;
  last30DaysTotal: number;
  prev30DaysTotal: number;
  anomalies: ExpenseAnomaly[];
  duplicateCount: number;
  outlierCount: number;
  weekendRoundCount: number;
  categoryTrends: ExpenseCategoryTrend[];
  totalAnomalyImpact: number;
  moduleRisk: number;
}

export interface RankedAction {
  id: string;
  severity: Severity;
  severityPoints: number;
  impactPercentile: number;
  rankScore: number;
  action: string;
  reason: string;
  impactInr: number;
  module: ModuleName;
  entityKey: string;
}

export interface CrossModuleInsight {
  id: string;
  title: string;
  detail: string;
  impactInr: number;
  severity: Severity;
  modules: ModuleName[];
}

export interface MoneyAtStakeRow {
  module: ModuleName;
  label: string;
  issueSummary: string;
  amountInr: number;
  severity: Severity;
}

export interface DraftedMessage {
  id: string;
  title: string;
  recipient: string;
  body: string;
}

export interface ModuleHealth {
  module: ModuleName;
  label: string;
  weightPct: number;
  loaded: boolean;
  risk: number;
  score: number;
}

export interface BusinessAnalysisResult {
  healthScore: number | null;
  moduleHealth: ModuleHealth[];
  inventory: InventoryAnalysis;
  customers: CustomerAnalysis;
  workload: WorkloadAnalysis;
  expenses: ExpenseAnalysis;
  allActions: RankedAction[];
  topActions: RankedAction[];
  insights: CrossModuleInsight[];
  moneyAtStake: MoneyAtStakeRow[];
  totalMoneyAtStake: number;
  draftedMessages: DraftedMessage[];
}

export interface WhatIfParams {
  demandChangePct: number;
  leadTimeDeltaDays: number;
  safetyFactor: number;
}

export interface WhatIfComparison {
  before: {
    stockoutCount: number;
    reorderValue: number;
    stockoutLoss: number;
    overstockCash: number;
  };
  after: {
    stockoutCount: number;
    reorderValue: number;
    stockoutLoss: number;
    overstockCash: number;
  };
  productsAfter: InventoryProductMetric[];
}

export interface AggregatedChatSummary {
  healthScore: number | null;
  businessType: BusinessType | null;
  loadedModules: ModuleName[];
  moduleScores: Array<{ module: ModuleName; score: number; weightPct: number }>;
  topActions: Array<{
    severity: Severity;
    module: ModuleName;
    action: string;
    reason: string;
    impactInr: number;
  }>;
  insights: Array<{ title: string; detail: string; impactInr: number }>;
  counts: {
    productsTotal: number;
    stockoutCount: number;
    deadStockCount: number;
    overstockCount: number;
    customersTotal: number;
    loyalCount: number;
    atRiskCount: number;
    lostCount: number;
    employeesTotal: number;
    overloadedCount: number;
    underusedCount: number;
    overtimeCost: number;
    expenseAnomaliesCount: number;
    totalMoneyAtStake: number;
  };
}
