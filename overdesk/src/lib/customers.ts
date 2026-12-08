import { DEFAULT_THRESHOLDS } from '@/config/brand';
import { clamp, formatINR } from '@/lib/format';
import type {
  AnalysisThresholds,
  CustomerAnalysis,
  CustomerMetric,
  CustomerRow,
  CustomerSegment,
  RfmGroup,
} from '@/lib/types';

function computeQuartileMap(
  items: Array<{ id: string; value: number }>,
  higherIsBetter: boolean
): Map<string, number> {
  const map = new Map<string, number>();
  if (items.length === 0) return map;
  const sorted = [...items].sort((a, b) =>
    higherIsBetter ? a.value - b.value : b.value - a.value
  );
  const n = sorted.length;
  for (let i = 0; i < n; i++) {
    const pct = n === 1 ? 1 : i / (n - 1);
    const quartile = pct >= 0.75 ? 4 : pct >= 0.5 ? 3 : pct >= 0.25 ? 2 : 1;
    map.set(sorted[i].id, quartile);
  }
  return map;
}

function classifyRfmGroup(r: number, f: number, m: number): RfmGroup {
  if (r >= 3 && f >= 3 && m >= 3) return 'Champions';
  if (m === 4 && (r >= 2 || f >= 2)) return 'Big spenders';
  if (f >= 3 && r >= 2) return 'Loyal regulars';
  if (r === 1 && f <= 2) return 'Dormant';
  return 'Needs attention';
}

export function analyzeCustomers(
  rows: CustomerRow[],
  thresholds: AnalysisThresholds = DEFAULT_THRESHOLDS
): CustomerAnalysis {
  if (rows.length === 0) {
    return {
      loaded: false,
      customers: [],
      loyalCount: 0,
      atRiskCount: 0,
      lostCount: 0,
      totalRevenueAtRisk: 0,
      rfmCounts: {
        Champions: 0,
        'Loyal regulars': 0,
        'Big spenders': 0,
        'Needs attention': 0,
        Dormant: 0,
      },
      moduleRisk: 0,
    };
  }

  const rQuartiles = computeQuartileMap(
    rows.map((c) => ({ id: c.customer_id, value: c.days_since_last_purchase })),
    false
  );
  const fQuartiles = computeQuartileMap(
    rows.map((c) => ({ id: c.customer_id, value: c.orders })),
    true
  );
  const mQuartiles = computeQuartileMap(
    rows.map((c) => ({ id: c.customer_id, value: c.total_spend })),
    true
  );

  const customers: CustomerMetric[] = rows.map((row) => {
    const days = Math.max(0, row.days_since_last_purchase);
    const orders = Math.max(0, row.orders);
    const spend = Math.max(0, row.total_spend);
    const complaints = Math.max(0, row.complaints);

    const wDays = 0.4 * Math.min(1, days / 180);
    const wOrders = 0.25 * (1 - Math.min(1, orders / 20));
    const wSpend = 0.15 * (1 - Math.min(1, spend / 50000));
    const wComplaints = 0.2 * Math.min(1, complaints / 3);

    const riskScore = clamp(
      100 * (wDays + wOrders + wSpend + wComplaints),
      0,
      100
    );

    const segment: CustomerSegment =
      riskScore < thresholds.customerAtRiskScore
        ? 'Loyal'
        : riskScore <= thresholds.customerLostScore
          ? 'At-risk'
          : 'Likely lost';

    const factors = [
      {
        weight: wDays,
        text: `${days} days since last purchase`,
      },
      {
        weight: wOrders,
        text: `Low repeat frequency (${orders} orders)`,
      },
      {
        weight: wSpend,
        text: `Lower cumulative spend (${formatINR(spend)})`,
      },
      {
        weight: wComplaints,
        text: `${complaints} unresolved ${complaints === 1 ? 'complaint' : 'complaints'}`,
      },
    ].sort((a, b) => b.weight - a.weight);

    const mainReason =
      segment === 'Loyal'
        ? `Active buyer (${orders} orders, ${days}d ago)`
        : factors[0].text;

    const rQuartile = rQuartiles.get(row.customer_id) ?? 2;
    const fQuartile = fQuartiles.get(row.customer_id) ?? 2;
    const mQuartile = mQuartiles.get(row.customer_id) ?? 2;
    const rfmGroup = classifyRfmGroup(rQuartile, fQuartile, mQuartile);

    const revenueAtRisk =
      segment !== 'Loyal' ? (spend * riskScore) / 100 : 0;

    return {
      ...row,
      riskScore,
      segment,
      rfmGroup,
      rQuartile,
      fQuartile,
      mQuartile,
      revenueAtRisk,
      mainReason,
    };
  });

  customers.sort((a, b) => b.riskScore - a.riskScore);

  const loyalCount = customers.filter((c) => c.segment === 'Loyal').length;
  const atRiskCount = customers.filter((c) => c.segment === 'At-risk').length;
  const lostCount = customers.filter((c) => c.segment === 'Likely lost').length;
  const totalRevenueAtRisk = customers.reduce((s, c) => s + c.revenueAtRisk, 0);

  const rfmCounts: Record<RfmGroup, number> = {
    Champions: 0,
    'Loyal regulars': 0,
    'Big spenders': 0,
    'Needs attention': 0,
    Dormant: 0,
  };
  for (const c of customers) {
    rfmCounts[c.rfmGroup] += 1;
  }

  const totalSpendAll = customers.reduce((s, c) => s + Math.max(0, c.total_spend), 0);
  const shareAtRisk =
    totalSpendAll > 0 ? (totalRevenueAtRisk / totalSpendAll) * 100 : 0;
  const avgRisk =
    customers.reduce((s, c) => s + c.riskScore, 0) / customers.length;
  const moduleRisk = clamp(Math.round(0.6 * avgRisk + 0.4 * shareAtRisk * 2), 0, 100);

  return {
    loaded: true,
    customers,
    loyalCount,
    atRiskCount,
    lostCount,
    totalRevenueAtRisk,
    rfmCounts,
    moduleRisk,
  };
}
