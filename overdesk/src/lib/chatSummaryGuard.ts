import type {
  AggregatedChatSummary,
  BusinessType,
  ModuleName,
  Severity,
} from '@/lib/types';

const ALLOWED_MODULES = new Set<ModuleName>([
  'inventory',
  'customers',
  'workload',
  'expenses',
]);
const ALLOWED_SEVERITIES = new Set<Severity>(['Critical', 'Warning', 'Info']);
const ALLOWED_BUSINESS_TYPES = new Set<BusinessType>([
  'Small business',
  'Institute',
  'Industry',
]);

function asFiniteNumber(val: unknown, fallback = 0): number {
  const n = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function asSafeText(val: unknown, maxLen = 160): string {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

/**
 * Strictly rebuilds an AggregatedChatSummary from an allowlist of aggregate fields,
 * preventing arbitrary payloads, raw CSV rows, or personal contact fields from reaching an LLM.
 */
export function sanitizeChatSummary(raw: unknown): AggregatedChatSummary | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;

  if ('rows' in obj || 'email' in obj || 'phone' in obj) {
    return null;
  }

  const countsRaw =
    obj.counts && typeof obj.counts === 'object'
      ? (obj.counts as Record<string, unknown>)
      : {};

  const loadedModules = Array.isArray(obj.loadedModules)
    ? obj.loadedModules.filter(
        (m): m is ModuleName =>
          typeof m === 'string' && ALLOWED_MODULES.has(m as ModuleName)
      )
    : [];

  const moduleScores = Array.isArray(obj.moduleScores)
    ? obj.moduleScores
        .slice(0, 4)
        .filter(
          (m): m is Record<string, unknown> => Boolean(m) && typeof m === 'object'
        )
        .filter((m) => ALLOWED_MODULES.has(m.module as ModuleName))
        .map((m) => ({
          module: m.module as ModuleName,
          score: asFiniteNumber(m.score),
          weightPct: asFiniteNumber(m.weightPct),
        }))
    : [];

  const topActions = Array.isArray(obj.topActions)
    ? obj.topActions
        .slice(0, 8)
        .filter(
          (a): a is Record<string, unknown> => Boolean(a) && typeof a === 'object'
        )
        .map((a) => ({
          severity: ALLOWED_SEVERITIES.has(a.severity as Severity)
            ? (a.severity as Severity)
            : 'Info',
          module: ALLOWED_MODULES.has(a.module as ModuleName)
            ? (a.module as ModuleName)
            : 'inventory',
          action: asSafeText(a.action, 160),
          reason: asSafeText(a.reason, 240),
          impactInr: asFiniteNumber(a.impactInr),
        }))
    : [];

  const insights = Array.isArray(obj.insights)
    ? obj.insights
        .slice(0, 6)
        .filter(
          (i): i is Record<string, unknown> => Boolean(i) && typeof i === 'object'
        )
        .map((i) => ({
          title: asSafeText(i.title, 120),
          detail: asSafeText(i.detail, 260),
          impactInr: asFiniteNumber(i.impactInr),
        }))
    : [];

  const businessType =
    typeof obj.businessType === 'string' &&
    ALLOWED_BUSINESS_TYPES.has(obj.businessType as BusinessType)
      ? (obj.businessType as BusinessType)
      : null;

  return {
    healthScore:
      obj.healthScore === null ? null : asFiniteNumber(obj.healthScore),
    businessType,
    loadedModules,
    moduleScores,
    topActions,
    insights,
    counts: {
      productsTotal: asFiniteNumber(countsRaw.productsTotal),
      stockoutCount: asFiniteNumber(countsRaw.stockoutCount),
      deadStockCount: asFiniteNumber(countsRaw.deadStockCount),
      overstockCount: asFiniteNumber(countsRaw.overstockCount),
      customersTotal: asFiniteNumber(countsRaw.customersTotal),
      loyalCount: asFiniteNumber(countsRaw.loyalCount),
      atRiskCount: asFiniteNumber(countsRaw.atRiskCount),
      lostCount: asFiniteNumber(countsRaw.lostCount),
      employeesTotal: asFiniteNumber(countsRaw.employeesTotal),
      overloadedCount: asFiniteNumber(countsRaw.overloadedCount),
      underusedCount: asFiniteNumber(countsRaw.underusedCount),
      overtimeCost: asFiniteNumber(countsRaw.overtimeCost),
      expenseAnomaliesCount: asFiniteNumber(countsRaw.expenseAnomaliesCount),
      totalMoneyAtStake: asFiniteNumber(countsRaw.totalMoneyAtStake),
    },
  };
}
