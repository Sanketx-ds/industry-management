import { DEFAULT_THRESHOLDS, MODULE_WEIGHTS } from '@/config/brand';
import { analyzeCustomers } from '@/lib/customers';
import { analyzeExpenses } from '@/lib/expenses';
import { clamp, formatINR } from '@/lib/format';
import { analyzeInventory } from '@/lib/inventory';
import type {
  AggregatedChatSummary,
  AnalysisThresholds,
  BusinessAnalysisResult,
  BusinessType,
  CrossModuleInsight,
  DraftedMessage,
  ModuleHealth,
  ModuleName,
  MoneyAtStakeRow,
  RankedAction,
  RawDataset,
  Severity,
} from '@/lib/types';
import { analyzeWorkload } from '@/lib/workload';

const SEVERITY_POINTS: Record<Severity, number> = {
  Critical: 100,
  Warning: 60,
  Info: 30,
};

const MODULE_LABELS: Record<ModuleName, string> = {
  inventory: 'Inventory',
  customers: 'Customers',
  workload: 'Workload',
  expenses: 'Expenses',
};

export function runBusinessAnalysis(
  dataset: RawDataset,
  thresholds: AnalysisThresholds = DEFAULT_THRESHOLDS
): BusinessAnalysisResult {
  const inventory = analyzeInventory(dataset.inventory, thresholds);
  const customers = analyzeCustomers(dataset.customers, thresholds);
  const workload = analyzeWorkload(dataset.workload, thresholds);
  const expenses = analyzeExpenses(dataset.expenses, thresholds);

  const loadedFlags: Record<ModuleName, boolean> = {
    inventory: inventory.loaded,
    customers: customers.loaded,
    workload: workload.loaded,
    expenses: expenses.loaded,
  };

  const risks: Record<ModuleName, number> = {
    inventory: inventory.moduleRisk,
    customers: customers.moduleRisk,
    workload: workload.moduleRisk,
    expenses: expenses.moduleRisk,
  };

  const totalLoadedWeight = (Object.keys(MODULE_WEIGHTS) as ModuleName[]).reduce(
    (sum, mod) => sum + (loadedFlags[mod] ? MODULE_WEIGHTS[mod] : 0),
    0
  );

  const moduleHealth: ModuleHealth[] = (
    Object.keys(MODULE_WEIGHTS) as ModuleName[]
  ).map((mod) => {
    const loaded = loadedFlags[mod];
    const weightPct =
      loaded && totalLoadedWeight > 0
        ? Math.round((MODULE_WEIGHTS[mod] / totalLoadedWeight) * 100)
        : Math.round(MODULE_WEIGHTS[mod] * 100);
    const risk = loaded ? risks[mod] : 0;
    return {
      module: mod,
      label: MODULE_LABELS[mod],
      weightPct,
      loaded,
      risk,
      score: loaded ? clamp(100 - risk, 0, 100) : 0,
    };
  });

  let healthScore: number | null = null;
  if (totalLoadedWeight > 0) {
    const weightedRisk = (Object.keys(MODULE_WEIGHTS) as ModuleName[]).reduce(
      (sum, mod) =>
        loadedFlags[mod]
          ? sum + risks[mod] * (MODULE_WEIGHTS[mod] / totalLoadedWeight)
          : sum,
      0
    );
    healthScore = clamp(Math.round(100 - weightedRisk), 0, 100);
  }

  // Collect raw flags into actions
  const rawActions: Array<
    Omit<RankedAction, 'severityPoints' | 'impactPercentile' | 'rankScore'>
  > = [];

  if (inventory.loaded) {
    for (const p of inventory.products) {
      if (p.isStockoutRisk) {
        const impactInr = Math.max(p.stockoutLoss, p.reorderValue * 0.25);
        rawActions.push({
          id: `inv-stockout-${p.product}`,
          severity: p.abcClass === 'A' || p.daysOfStock < p.leadTimeDays * 0.6 ? 'Critical' : 'Warning',
          action: `Reorder ${p.reorderQty} units of ${p.product}`,
          reason: `${p.daysOfStock.toFixed(1)} days of stock left vs ${p.leadTimeDays}d lead time (Class ${p.abcClass}, ${p.forecastConfidence} confidence).`,
          impactInr,
          module: 'inventory',
          entityKey: p.product,
        });
      }
      if (p.isDeadStock) {
        rawActions.push({
          id: `inv-dead-${p.product}`,
          severity: 'Warning',
          action: `Clear or bundle dead stock: ${p.product}`,
          reason: `Zero sales in last ${thresholds.deadStockDays} days; ${p.currentStock} units locking up capital.`,
          impactInr: p.deadStockValue,
          module: 'inventory',
          entityKey: p.product,
        });
      }
      if (p.isOverstock) {
        rawActions.push({
          id: `inv-over-${p.product}`,
          severity: 'Info',
          action: `Pause reorders on overstocked ${p.product}`,
          reason: `${p.daysOfStock.toFixed(0)} days of stock on hand (above ${thresholds.overstockDays}d cap).`,
          impactInr: p.overstockCashTied,
          module: 'inventory',
          entityKey: p.product,
        });
      }
      if (p.isGrowthOpportunity && !p.isStockoutRisk) {
        rawActions.push({
          id: `inv-growth-${p.product}`,
          severity: 'Info',
          action: `Increase safety buffer for rising ${p.product}`,
          reason: `14-day demand up ${p.trendPct.toFixed(0)}% with ${p.daysOfStock.toFixed(1)} days of cover (< 2x lead time).`,
          impactInr: p.reorderValue,
          module: 'inventory',
          entityKey: p.product,
        });
      }
    }
  }

  if (customers.loaded) {
    const flaggedCustomers = customers.customers.filter(
      (c) => c.segment !== 'Loyal'
    );
    for (const c of flaggedCustomers) {
      rawActions.push({
        id: `cust-risk-${c.customer_id}`,
        severity: c.segment === 'Likely lost' ? 'Critical' : 'Warning',
        action: `Win back ${c.customer_name} (${c.favorite_product})`,
        reason: `${c.segment} (risk ${c.riskScore.toFixed(0)}/100): ${c.mainReason}.`,
        impactInr: c.revenueAtRisk,
        module: 'customers',
        entityKey: c.customer_id,
      });
    }
  }

  if (workload.loaded) {
    for (const r of workload.rebalanceSuggestions) {
      const emp = workload.employees.find((e) => e.employee === r.fromEmployee);
      rawActions.push({
        id: `work-rebal-${r.fromEmployee}`,
        severity: 'Critical',
        action: `Move ${r.tasksToMove} tasks from ${r.fromEmployee} to ${r.toEmployee}`,
        reason: `${r.reason} Saves ~${r.estimatedHoursSaved}h overtime burden.`,
        impactInr: emp?.overtimeCost ?? 0,
        module: 'workload',
        entityKey: r.fromEmployee,
      });
    }
    if (workload.rebalanceSuggestions.length === 0) {
      for (const emp of workload.employees.filter((e) => e.status === 'Overloaded')) {
        rawActions.push({
          id: `work-over-${emp.employee}`,
          severity: 'Warning',
          action: `Reduce overtime load for ${emp.employee}`,
          reason: emp.reason,
          impactInr: emp.overtimeCost,
          module: 'workload',
          entityKey: emp.employee,
        });
      }
    }
  }

  if (expenses.loaded) {
    for (const a of expenses.anomalies) {
      rawActions.push({
        id: `exp-${a.id}`,
        severity: a.severity,
        action: `Audit ${a.kind.toLowerCase()}: ${a.vendor} (${formatINR(a.amount)})`,
        reason: a.reason,
        impactInr: a.impactInr,
        module: 'expenses',
        entityKey: a.id,
      });
    }
  }

  // Compute impact percentile & rank score = 0.5 * severityPoints + 0.5 * impactPercentile
  const n = rawActions.length;
  const sortedByImpact = [...rawActions].sort((a, b) => a.impactInr - b.impactInr);
  const impactRankMap = new Map<string, number>();
  for (let i = 0; i < sortedByImpact.length; i++) {
    const act = sortedByImpact[i];
    const pct =
      n <= 1
        ? act.impactInr > 0
          ? 100
          : 0
        : (i / (n - 1)) * 100;
    impactRankMap.set(act.id, pct);
  }

  const allActions: RankedAction[] = rawActions
    .map((act) => {
      const severityPoints = SEVERITY_POINTS[act.severity];
      const impactPercentile = impactRankMap.get(act.id) ?? 0;
      const rankScore = 0.5 * severityPoints + 0.5 * impactPercentile;
      return {
        ...act,
        severityPoints,
        impactPercentile,
        rankScore,
      };
    })
    .sort((a, b) => {
      if (b.rankScore !== a.rankScore) return b.rankScore - a.rankScore;
      return b.impactInr - a.impactInr;
    });

  const topActions = allActions.slice(0, 10);

  // Cross-module insights (rule-based)
  const insights: CrossModuleInsight[] = [];

  if (inventory.loaded) {
    const classAStockouts = inventory.products.filter(
      (p) => p.abcClass === 'A' && p.isStockoutRisk
    );
    if (classAStockouts.length > 0) {
      const loss = classAStockouts.reduce((s, p) => s + p.stockoutLoss, 0);
      insights.push({
        id: 'insight-class-a-stockout',
        title: `${classAStockouts.length} Class A ${classAStockouts.length === 1 ? 'product' : 'products'} near stockout`,
        detail: `${classAStockouts.map((p) => p.product).join(', ')} drive top 70% revenue and sit below lead-time cover.`,
        impactInr: loss,
        severity: 'Critical',
        modules: ['inventory'],
      });
    }
  }

  if (inventory.loaded && customers.loaded) {
    const stockoutNames = new Set(
      inventory.products
        .filter((p) => p.isStockoutRisk)
        .map((p) => p.product.toLowerCase())
    );
    const exposedCustomers = customers.customers.filter(
      (c) =>
        c.segment !== 'Loyal' &&
        stockoutNames.has(c.favorite_product.trim().toLowerCase())
    );
    if (exposedCustomers.length > 0) {
      const protectedRevenue = exposedCustomers.reduce(
        (s, c) => s + c.total_spend,
        0
      );
      insights.push({
        id: 'insight-cust-stockout',
        title: `${exposedCustomers.length} at-risk customers favor stockout items`,
        detail: `Restocking ${Array.from(new Set(exposedCustomers.map((c) => c.favorite_product))).join(', ')} protects ${formatINR(protectedRevenue)} in repeat customer spend.`,
        impactInr: protectedRevenue,
        severity: 'Critical',
        modules: ['inventory', 'customers'],
      });
    }
  }

  if (expenses.loaded && workload.loaded && workload.overloadedCount > 0) {
    const spikingCategories = expenses.categoryTrends.filter(
      (t) => t.prev30Days > 0 && t.deltaPct > 30
    );
    if (spikingCategories.length > 0) {
      const spikeDelta = spikingCategories.reduce((s, c) => s + c.deltaInr, 0);
      insights.push({
        id: 'insight-spend-overload',
        title: `${spikingCategories.map((c) => c.category).join(', ')} spend up >30% while staff are overloaded`,
        detail: `30-day spend jumped ${spikingCategories[0].deltaPct.toFixed(0)}% while ${workload.overloadedCount} staff exceed ${thresholds.overloadPct}% capacity — rush orders or unreviewed bills may be compounding overtime.`,
        impactInr: spikeDelta + workload.totalOvertimeCost,
        severity: 'Warning',
        modules: ['expenses', 'workload'],
      });
    }
  }

  if (inventory.loaded && expenses.loaded && inventory.totalDeadStockValue > 0) {
    const marketingSpend = expenses.categoryTrends
      .filter((c) => c.category.toLowerCase().includes('market'))
      .reduce((s, c) => s + c.last30Days + c.prev30Days, 0);
    insights.push({
      id: 'insight-dead-vs-marketing',
      title: 'Dead-stock capital vs marketing spend',
      detail: `${formatINR(inventory.totalDeadStockValue)} sits idle in dead stock compared to ${formatINR(marketingSpend)} total marketing spend — liquidating dead items can self-fund clearance promotions.`,
      impactInr: inventory.totalDeadStockValue,
      severity: 'Info',
      modules: ['inventory', 'expenses'],
    });
  }

  // Money at stake table
  const moneyAtStake: MoneyAtStakeRow[] = [];
  if (inventory.loaded) {
    const invStake =
      inventory.totalStockoutLoss +
      inventory.totalDeadStockValue +
      inventory.totalOverstockCash;
    moneyAtStake.push({
      module: 'inventory',
      label: 'Inventory exposure',
      issueSummary: `${inventory.stockoutCount} stockout, ${inventory.deadStockCount} dead, ${inventory.overstockCount} overstock`,
      amountInr: invStake,
      severity: inventory.stockoutCount > 0 ? 'Critical' : 'Info',
    });
  }
  if (customers.loaded) {
    moneyAtStake.push({
      module: 'customers',
      label: 'Customer revenue at risk',
      issueSummary: `${customers.atRiskCount} at-risk, ${customers.lostCount} likely lost`,
      amountInr: customers.totalRevenueAtRisk,
      severity: customers.lostCount > 0 ? 'Critical' : 'Warning',
    });
  }
  if (workload.loaded) {
    moneyAtStake.push({
      module: 'workload',
      label: 'Overtime burn',
      issueSummary: `${workload.overloadedCount} overloaded, ${workload.underusedCount} underused`,
      amountInr: workload.totalOvertimeCost,
      severity: workload.overloadedCount > 0 ? 'Warning' : 'Ok' as never,
    });
  }
  if (expenses.loaded) {
    moneyAtStake.push({
      module: 'expenses',
      label: 'Flagged spend anomalies',
      issueSummary: `${expenses.duplicateCount} duplicate, ${expenses.outlierCount} outlier, ${expenses.weekendRoundCount} weekend round`,
      amountInr: expenses.totalAnomalyImpact,
      severity: expenses.duplicateCount > 0 ? 'Critical' : 'Warning',
    });
  }

  // Fix severity typing cleanly for workload when 0 overloaded
  const normalizedMoneyAtStake: MoneyAtStakeRow[] = moneyAtStake.map((row) => ({
    ...row,
    severity:
      row.module === 'workload' && workload.overloadedCount === 0
        ? 'Info'
        : row.severity,
  }));

  const totalMoneyAtStake = normalizedMoneyAtStake.reduce(
    (s, r) => s + r.amountInr,
    0
  );

  // Drafted messages with real values
  const draftedMessages: DraftedMessage[] = [];
  if (inventory.loaded) {
    const urgentItems = inventory.products
      .filter((p) => p.isStockoutRisk && p.reorderQty > 0)
      .slice(0, 3);
    if (urgentItems.length > 0) {
      const totalOrderVal = urgentItems.reduce((s, p) => s + p.reorderValue, 0);
      const lines = urgentItems
        .map(
          (p) =>
            `- ${p.product}: ${p.reorderQty} units (est. ${formatINR(p.reorderValue)}, ${p.daysOfStock.toFixed(1)}d stock left)`
        )
        .join('\n');
      draftedMessages.push({
        id: 'draft-supplier',
        title: 'Supplier reorder request',
        recipient: 'Primary wholesale supplier',
        body: `Hello,\n\nPlease confirm dispatch availability for the urgent replenishment order below (estimated value ${formatINR(totalOrderVal)}):\n${lines}\n\nKindly share expected delivery dates today so we avoid stockouts.\n\nThank you.`,
      });
    }
  }

  if (customers.loaded) {
    const targetCust =
      customers.customers.find((c) => c.segment === 'At-risk') ??
      customers.customers.find((c) => c.segment === 'Likely lost');
    if (targetCust) {
      draftedMessages.push({
        id: 'draft-winback',
        title: 'Customer win-back note',
        recipient: targetCust.customer_name,
        body: `Hi ${targetCust.customer_name.split(' ')[0]},\n\nWe noticed it has been ${targetCust.days_since_last_purchase} days since your last order with us. We have fresh stock of ${targetCust.favorite_product} ready and would love to reserve your next batch with priority delivery.\n\nReply here and we will line it up today.`,
      });
    }
  }

  return {
    healthScore,
    moduleHealth,
    inventory,
    customers,
    workload,
    expenses,
    allActions,
    topActions,
    insights,
    moneyAtStake: normalizedMoneyAtStake,
    totalMoneyAtStake,
    draftedMessages,
  };
}

export function buildDailyBriefingText(
  analysis: BusinessAnalysisResult,
  firstName?: string
): string {
  const greeting = firstName ? `Good morning, ${firstName}.` : 'Daily Operations Briefing.';
  const healthLine =
    analysis.healthScore !== null
      ? `Business Health Score: ${analysis.healthScore}/100.`
      : 'No data modules loaded yet.';
  const stakeLine = `Total money at stake today: ${formatINR(analysis.totalMoneyAtStake)}.`;
  const actionLines = analysis.topActions
    .slice(0, 5)
    .map(
      (a, idx) =>
        `${idx + 1}. [${a.severity}] ${a.action} (${formatINR(a.impactInr)}) — ${a.reason}`
    );
  return [greeting, healthLine, stakeLine, '', 'Top priorities:', ...actionLines].join(
    '\n'
  );
}

export function buildAggregatedChatSummary(
  analysis: BusinessAnalysisResult,
  businessType: BusinessType | null
): AggregatedChatSummary {
  return {
    healthScore: analysis.healthScore,
    businessType,
    loadedModules: analysis.moduleHealth
      .filter((m) => m.loaded)
      .map((m) => m.module),
    moduleScores: analysis.moduleHealth
      .filter((m) => m.loaded)
      .map((m) => ({
        module: m.module,
        score: m.score,
        weightPct: m.weightPct,
      })),
    topActions: analysis.topActions.slice(0, 8).map((a) => ({
      severity: a.severity,
      module: a.module,
      action: a.action,
      reason: a.reason,
      impactInr: Math.round(a.impactInr),
    })),
    insights: analysis.insights.map((i) => ({
      title: i.title,
      detail: i.detail,
      impactInr: Math.round(i.impactInr),
    })),
    counts: {
      productsTotal: analysis.inventory.products.length,
      stockoutCount: analysis.inventory.stockoutCount,
      deadStockCount: analysis.inventory.deadStockCount,
      overstockCount: analysis.inventory.overstockCount,
      customersTotal: analysis.customers.customers.length,
      loyalCount: analysis.customers.loyalCount,
      atRiskCount: analysis.customers.atRiskCount,
      lostCount: analysis.customers.lostCount,
      employeesTotal: analysis.workload.employees.length,
      overloadedCount: analysis.workload.overloadedCount,
      underusedCount: analysis.workload.underusedCount,
      overtimeCost: Math.round(analysis.workload.totalOvertimeCost),
      expenseAnomaliesCount: analysis.expenses.anomalies.length,
      totalMoneyAtStake: Math.round(analysis.totalMoneyAtStake),
    },
  };
}
