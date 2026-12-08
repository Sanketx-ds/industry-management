import { DEFAULT_THRESHOLDS } from '@/config/brand';
import { clamp, diffDaysUtc, parseIsoDate } from '@/lib/format';
import type {
  AbcClass,
  AnalysisThresholds,
  ForecastConfidence,
  InventoryAnalysis,
  InventoryProductMetric,
  InventoryRow,
  WhatIfComparison,
  WhatIfParams,
} from '@/lib/types';

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

function stdDev(values: number[]): number {
  if (values.length <= 1) return 0;
  const m = mean(values);
  const variance =
    values.reduce((acc, v) => acc + (v - m) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

export interface InventoryEvalModifiers {
  demandMultiplier?: number;
  leadTimeDeltaDays?: number;
  safetyFactor?: number;
}

export function analyzeInventory(
  rows: InventoryRow[],
  thresholds: AnalysisThresholds = DEFAULT_THRESHOLDS,
  modifiers: InventoryEvalModifiers = {}
): InventoryAnalysis {
  if (rows.length === 0) {
    return {
      loaded: false,
      products: [],
      stockoutCount: 0,
      deadStockCount: 0,
      overstockCount: 0,
      growthCount: 0,
      totalReorderValue: 0,
      totalStockoutLoss: 0,
      totalOverstockCash: 0,
      totalDeadStockValue: 0,
      moduleRisk: 0,
    };
  }

  const demandMult = modifiers.demandMultiplier ?? 1;
  const leadDelta = modifiers.leadTimeDeltaDays ?? 0;
  const safetyFactor = modifiers.safetyFactor ?? 1.5;

  const byProduct = new Map<string, InventoryRow[]>();
  for (const row of rows) {
    const key = row.product.trim();
    if (!key) continue;
    const list = byProduct.get(key) ?? [];
    list.push(row);
    byProduct.set(key, list);
  }

  const draftProducts: Array<Omit<InventoryProductMetric, 'abcClass'>> = [];

  for (const [product, productRows] of byProduct.entries()) {
    const sorted = [...productRows].sort((a, b) => a.date.localeCompare(b.date));
    const latest = sorted[sorted.length - 1];
    const observationDays = sorted.length;

    const last7 = sorted.slice(-7).map((r) => Math.max(0, r.qty_sold) * demandMult);
    const avgDailyDemand = mean(last7);
    const demandStdDev = stdDev(last7);

    const leadTimeDays = Math.max(1, latest.lead_time_days + leadDelta);
    const currentStock = Math.max(0, latest.stock);
    const unitPrice = Math.max(0, latest.unit_price);
    const unitCost = Math.max(0, latest.unit_cost);

    const safetyStock =
      safetyFactor * demandStdDev * Math.sqrt(Math.max(0, leadTimeDays));
    const reorderPoint = avgDailyDemand * leadTimeDays + safetyStock;

    const daysOfStock =
      avgDailyDemand > 0
        ? currentStock / avgDailyDemand
        : currentStock > 0
          ? Number.POSITIVE_INFINITY
          : 0;

    // Dead stock: no sales in 30 days (when at least 30 days/observations exist)
    const latestDateParsed = parseIsoDate(latest.date);
    const earliestDateParsed = parseIsoDate(sorted[0].date);
    const spanDays =
      latestDateParsed && earliestDateParsed
        ? diffDaysUtc(latestDateParsed, earliestDateParsed) + 1
        : observationDays;

    const deadWindowRows =
      latestDateParsed !== null
        ? sorted.filter((r) => {
            const d = parseIsoDate(r.date);
            if (!d) return false;
            return diffDaysUtc(latestDateParsed, d) < thresholds.deadStockDays;
          })
        : sorted.slice(-thresholds.deadStockDays);

    const salesInDeadWindow = deadWindowRows.reduce(
      (sum, r) => sum + Math.max(0, r.qty_sold),
      0
    );
    const hasEnoughHistoryForDead =
      observationDays >= thresholds.deadStockDays ||
      spanDays >= thresholds.deadStockDays;
    const isDeadStock = hasEnoughHistoryForDead && salesInDeadWindow === 0;

    const minStockDaysThreshold = Math.max(leadTimeDays, thresholds.minDaysOfStock);
    const isStockoutRisk =
      avgDailyDemand > 0 && daysOfStock < minStockDaysThreshold;

    const isOverstock =
      !isDeadStock &&
      avgDailyDemand > 0 &&
      Number.isFinite(daysOfStock) &&
      daysOfStock > thresholds.overstockDays;

    const overstockCashTied = isOverstock
      ? Math.max(0, currentStock - thresholds.overstockDays * avgDailyDemand) *
        unitCost
      : 0;

    const deadStockValue = isDeadStock ? currentStock * unitCost : 0;

    const reorderQty =
      avgDailyDemand > 0
        ? Math.max(0, Math.ceil(14 * avgDailyDemand + safetyStock - currentStock))
        : 0;
    const reorderValue = reorderQty * unitCost;

    const totalRevenue = sorted.reduce(
      (sum, r) => sum + Math.max(0, r.qty_sold) * Math.max(0, r.unit_price),
      0
    );

    // Trend: last 14 days vs previous 14 days
    let trendPct = 0;
    if (sorted.length > 14) {
      const last14 = sorted.slice(-14).reduce((s, r) => s + Math.max(0, r.qty_sold), 0);
      const prev14 = sorted
        .slice(-28, -14)
        .reduce((s, r) => s + Math.max(0, r.qty_sold), 0);
      if (prev14 > 0) {
        trendPct = ((last14 - prev14) / prev14) * 100;
      } else if (last14 > 0) {
        trendPct = 100;
      }
    }

    const isGrowthOpportunity =
      avgDailyDemand > 0 &&
      trendPct > thresholds.growthThresholdPct &&
      daysOfStock < 2 * leadTimeDays;

    const forecastConfidence: ForecastConfidence =
      observationDays < 14 ? 'Low' : observationDays <= 30 ? 'Medium' : 'High';

    const stockoutLoss =
      avgDailyDemand > 0
        ? avgDailyDemand * unitPrice * Math.max(0, leadTimeDays - daysOfStock)
        : 0;

    const flags: string[] = [];
    if (isStockoutRisk) flags.push('Stockout risk');
    if (isDeadStock) flags.push('Dead stock');
    if (isOverstock) flags.push('Overstock');
    if (isGrowthOpportunity) flags.push('Growth opportunity');

    draftProducts.push({
      product,
      latestDate: latest.date,
      observationDays,
      currentStock,
      leadTimeDays,
      unitPrice,
      unitCost,
      avgDailyDemand,
      demandStdDev,
      safetyStock,
      reorderPoint,
      daysOfStock,
      isStockoutRisk,
      isDeadStock,
      isOverstock,
      isGrowthOpportunity,
      overstockCashTied,
      deadStockValue,
      reorderQty,
      reorderValue,
      totalRevenue,
      trendPct,
      forecastConfidence,
      stockoutLoss,
      flags,
    });
  }

  // ABC classification by revenue: A = first 70% cumulative, B = next 20%, C = rest
  const sortedByRev = [...draftProducts].sort(
    (a, b) => b.totalRevenue - a.totalRevenue
  );
  const grandTotalRevenue = sortedByRev.reduce((s, p) => s + p.totalRevenue, 0);
  const abcMap = new Map<string, AbcClass>();

  let cumulative = 0;
  for (let i = 0; i < sortedByRev.length; i++) {
    const p = sortedByRev[i];
    if (grandTotalRevenue <= 0 || p.totalRevenue <= 0) {
      abcMap.set(p.product, 'C');
      continue;
    }
    const prevShare = cumulative / grandTotalRevenue;
    cumulative += p.totalRevenue;
    if (i === 0 || prevShare < 0.7) {
      abcMap.set(p.product, 'A');
    } else if (prevShare < 0.9) {
      abcMap.set(p.product, 'B');
    } else {
      abcMap.set(p.product, 'C');
    }
  }

  const products: InventoryProductMetric[] = draftProducts
    .map((p) => ({
      ...p,
      abcClass: abcMap.get(p.product) ?? 'C',
    }))
    .sort((a, b) => {
      const aDays = Number.isFinite(a.daysOfStock) ? a.daysOfStock : 999999;
      const bDays = Number.isFinite(b.daysOfStock) ? b.daysOfStock : 999999;
      return aDays - bDays;
    });

  const stockoutCount = products.filter((p) => p.isStockoutRisk).length;
  const deadStockCount = products.filter((p) => p.isDeadStock).length;
  const overstockCount = products.filter((p) => p.isOverstock).length;
  const growthCount = products.filter((p) => p.isGrowthOpportunity).length;

  const totalReorderValue = products.reduce((s, p) => s + p.reorderValue, 0);
  const totalStockoutLoss = products.reduce((s, p) => s + p.stockoutLoss, 0);
  const totalOverstockCash = products.reduce((s, p) => s + p.overstockCashTied, 0);
  const totalDeadStockValue = products.reduce((s, p) => s + p.deadStockValue, 0);

  const count = Math.max(1, products.length);
  const riskRaw =
    ((stockoutCount * 1.4 + deadStockCount * 0.9 + overstockCount * 0.6) /
      count) *
    55;
  const moduleRisk = clamp(Math.round(riskRaw), 0, 100);

  return {
    loaded: true,
    products,
    stockoutCount,
    deadStockCount,
    overstockCount,
    growthCount,
    totalReorderValue,
    totalStockoutLoss,
    totalOverstockCash,
    totalDeadStockValue,
    moduleRisk,
  };
}

export function simulateInventoryWhatIf(
  rows: InventoryRow[],
  params: WhatIfParams,
  thresholds: AnalysisThresholds = DEFAULT_THRESHOLDS
): WhatIfComparison {
  const beforeAnalysis = analyzeInventory(rows, thresholds);
  const afterAnalysis = analyzeInventory(rows, thresholds, {
    demandMultiplier: 1 + params.demandChangePct / 100,
    leadTimeDeltaDays: params.leadTimeDeltaDays,
    safetyFactor: params.safetyFactor,
  });

  return {
    before: {
      stockoutCount: beforeAnalysis.stockoutCount,
      reorderValue: beforeAnalysis.totalReorderValue,
      stockoutLoss: beforeAnalysis.totalStockoutLoss,
      overstockCash: beforeAnalysis.totalOverstockCash,
    },
    after: {
      stockoutCount: afterAnalysis.stockoutCount,
      reorderValue: afterAnalysis.totalReorderValue,
      stockoutLoss: afterAnalysis.totalStockoutLoss,
      overstockCash: afterAnalysis.totalOverstockCash,
    },
    productsAfter: afterAnalysis.products,
  };
}
