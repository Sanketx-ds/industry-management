import { DEFAULT_THRESHOLDS } from '@/config/brand';
import { clamp, diffDaysUtc, formatINR, parseIsoDate } from '@/lib/format';
import type {
  AnalysisThresholds,
  ExpenseAnalysis,
  ExpenseAnomaly,
  ExpenseCategoryTrend,
  ExpenseRow,
} from '@/lib/types';

function percentileSorted(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  const weight = idx - lo;
  return sorted[lo] * (1 - weight) + sorted[hi] * weight;
}

export function analyzeExpenses(
  rows: ExpenseRow[],
  thresholds: AnalysisThresholds = DEFAULT_THRESHOLDS
): ExpenseAnalysis {
  if (rows.length === 0) {
    return {
      loaded: false,
      totalSpend: 0,
      last30DaysTotal: 0,
      prev30DaysTotal: 0,
      anomalies: [],
      duplicateCount: 0,
      outlierCount: 0,
      weekendRoundCount: 0,
      categoryTrends: [],
      totalAnomalyImpact: 0,
      moduleRisk: 0,
    };
  }

  const normalizedRows = rows.map((r, index) => ({
    ...r,
    index,
    amount: Math.max(0, r.amount),
    vendorClean: r.vendor.trim(),
    categoryClean: r.category.trim() || 'Uncategorized',
    parsedDate: parseIsoDate(r.date),
  }));

  const totalSpend = normalizedRows.reduce((s, r) => s + r.amount, 0);

  // Reference date: latest valid date in dataset
  const validDates = normalizedRows
    .map((r) => r.parsedDate)
    .filter((d): d is Date => d !== null);
  const maxDate =
    validDates.length > 0
      ? new Date(Math.max(...validDates.map((d) => d.getTime())))
      : null;

  const anomalies: ExpenseAnomaly[] = [];
  const seenDuplicateKeys = new Set<string>();

  // 1. Duplicates: same vendor + amount + date
  const dupGroups = new Map<string, typeof normalizedRows>();
  for (const r of normalizedRows) {
    const key = `${r.vendorClean.toLowerCase()}|${r.amount.toFixed(2)}|${r.date.trim()}`;
    const group = dupGroups.get(key) ?? [];
    group.push(r);
    dupGroups.set(key, group);
  }
  for (const [key, group] of dupGroups.entries()) {
    if (group.length > 1) {
      const sample = group[0];
      const extraCount = group.length - 1;
      seenDuplicateKeys.add(key);
      anomalies.push({
        id: `dup-${key}`,
        kind: 'Duplicate',
        date: sample.date,
        vendor: sample.vendorClean,
        category: sample.categoryClean,
        amount: sample.amount,
        impactInr: sample.amount * extraCount,
        severity: 'Critical',
        reason: `${group.length} identical payments of ${formatINR(sample.amount)} to ${sample.vendorClean} on ${sample.date}`,
      });
    }
  }

  // 2. Per-category outliers (z > threshold or IQR upper fence)
  const byCategory = new Map<string, typeof normalizedRows>();
  for (const r of normalizedRows) {
    const list = byCategory.get(r.categoryClean) ?? [];
    list.push(r);
    byCategory.set(r.categoryClean, list);
  }

  for (const [category, catRows] of byCategory.entries()) {
    if (catRows.length < 4) continue;
    const amounts = catRows.map((r) => r.amount);
    const mean = amounts.reduce((s, v) => s + v, 0) / amounts.length;
    const variance =
      amounts.reduce((s, v) => s + (v - mean) ** 2, 0) / amounts.length;
    const std = Math.sqrt(variance);

    const sorted = [...amounts].sort((a, b) => a - b);
    const q1 = percentileSorted(sorted, 0.25);
    const median = percentileSorted(sorted, 0.5);
    const q3 = percentileSorted(sorted, 0.75);
    const iqr = q3 - q1;
    const iqrUpperFence = q3 + 1.5 * iqr;

    for (const row of catRows) {
      // Leave-one-out check reduces masking of a huge outlier on mean/std
      const others = catRows
        .filter((o) => o.index !== row.index)
        .map((o) => o.amount);
      const otherMean =
        others.reduce((s, v) => s + v, 0) / Math.max(1, others.length);
      const otherStd = Math.sqrt(
        others.reduce((s, v) => s + (v - otherMean) ** 2, 0) /
          Math.max(1, others.length)
      );

      const zFull = std > 0 ? (row.amount - mean) / std : 0;
      const zLeaveOneOut = otherStd > 0 ? (row.amount - otherMean) / otherStd : 0;
      const hitsZ =
        zFull > thresholds.expenseZScore ||
        zLeaveOneOut > thresholds.expenseZScore;
      const hitsIqr = iqr > 0 && row.amount > iqrUpperFence;

      if (hitsZ || hitsIqr) {
        const excess = Math.max(0, row.amount - median);
        const dupKey = `${row.vendorClean.toLowerCase()}|${row.amount.toFixed(2)}|${row.date.trim()}`;
        if (seenDuplicateKeys.has(dupKey)) continue;

        const basis = hitsZ
          ? `z-score ${(Math.max(zFull, zLeaveOneOut)).toFixed(1)} > ${thresholds.expenseZScore}`
          : `exceeds ${category} IQR upper fence (${formatINR(iqrUpperFence)})`;

        anomalies.push({
          id: `outlier-${row.index}`,
          kind: 'Category outlier',
          date: row.date,
          vendor: row.vendorClean,
          category,
          amount: row.amount,
          impactInr: excess,
          severity: 'Warning',
          reason: `${formatINR(row.amount)} in ${category} (${basis}; category median ${formatINR(median)})`,
        });
      }
    }
  }

  // 3. Weekend round-number payments (>= 5000 and multiple of 1000 on Sat/Sun)
  for (const row of normalizedRows) {
    if (!row.parsedDate) continue;
    const dow = row.parsedDate.getUTCDay();
    const isWeekend = dow === 0 || dow === 6;
    const isRound = row.amount >= 5000 && row.amount % 1000 === 0;
    if (isWeekend && isRound) {
      const dayLabel = dow === 0 ? 'Sunday' : 'Saturday';
      anomalies.push({
        id: `weekend-${row.index}`,
        kind: 'Weekend round payment',
        date: row.date,
        vendor: row.vendorClean,
        category: row.categoryClean,
        amount: row.amount,
        impactInr: row.amount,
        severity: 'Warning',
        reason: `Round-number payment of ${formatINR(row.amount)} to ${row.vendorClean} recorded on ${dayLabel} (${row.date})`,
      });
    }
  }

  anomalies.sort((a, b) => b.impactInr - a.impactInr);

  // 4. Last 30 days vs previous 30 days by category
  const categoryTrendsMap = new Map<string, { last30: number; prev30: number }>();
  let last30DaysTotal = 0;
  let prev30DaysTotal = 0;

  for (const row of normalizedRows) {
    const entry = categoryTrendsMap.get(row.categoryClean) ?? {
      last30: 0,
      prev30: 0,
    };
    if (maxDate && row.parsedDate) {
      const ageDays = diffDaysUtc(maxDate, row.parsedDate);
      if (ageDays >= 0 && ageDays < 30) {
        entry.last30 += row.amount;
        last30DaysTotal += row.amount;
      } else if (ageDays >= 30 && ageDays < 60) {
        entry.prev30 += row.amount;
        prev30DaysTotal += row.amount;
      }
    } else {
      entry.last30 += row.amount;
      last30DaysTotal += row.amount;
    }
    categoryTrendsMap.set(row.categoryClean, entry);
  }

  const categoryTrends: ExpenseCategoryTrend[] = Array.from(
    categoryTrendsMap.entries()
  )
    .map(([category, vals]) => {
      const deltaInr = vals.last30 - vals.prev30;
      const deltaPct =
        vals.prev30 > 0
          ? (deltaInr / vals.prev30) * 100
          : vals.last30 > 0
            ? 100
            : 0;
      return {
        category,
        last30Days: vals.last30,
        prev30Days: vals.prev30,
        deltaInr,
        deltaPct,
      };
    })
    .sort((a, b) => b.last30Days - a.last30Days);

  const duplicateCount = anomalies.filter((a) => a.kind === 'Duplicate').length;
  const outlierCount = anomalies.filter((a) => a.kind === 'Category outlier').length;
  const weekendRoundCount = anomalies.filter(
    (a) => a.kind === 'Weekend round payment'
  ).length;
  const totalAnomalyImpact = anomalies.reduce((s, a) => s + a.impactInr, 0);

  const anomalyShare =
    totalSpend > 0 ? (totalAnomalyImpact / totalSpend) * 100 : 0;
  const riskRaw =
    duplicateCount * 14 +
    outlierCount * 10 +
    weekendRoundCount * 8 +
    anomalyShare * 1.4;
  const moduleRisk = clamp(Math.round(riskRaw), 0, 100);

  return {
    loaded: true,
    totalSpend,
    last30DaysTotal,
    prev30DaysTotal,
    anomalies,
    duplicateCount,
    outlierCount,
    weekendRoundCount,
    categoryTrends,
    totalAnomalyImpact,
    moduleRisk,
  };
}
