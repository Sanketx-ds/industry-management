import { formatINR } from '@/lib/format';
import type { AggregatedChatSummary } from '@/lib/types';

/**
 * Deterministic rule-based assistant engine that operates purely over the
 * aggregated summary (used when no LLM_API_KEY is configured or as automatic fallback).
 */
export function answerLocallyFromSummary(
  question: string,
  summary: AggregatedChatSummary,
  firstName?: string
): string {
  const q = question.toLowerCase().trim();
  const prefix = firstName ? `${firstName}, ` : '';

  if (summary.loadedModules.length === 0) {
    return `${prefix}no CSV files are loaded right now. Open "Data and settings" or click "Reload sample data" to generate your ranked action list.`;
  }

  if (
    q.includes('csv') ||
    q.includes('upload') ||
    q.includes('add') ||
    q.includes('file') ||
    q.includes('template')
  ) {
    return `${prefix}click the red "Guide" button at bottom-right to download templates and check required columns, or open the "Data and settings" tab to upload inventory.csv, customers.csv, workload.csv, and expenses.csv. Everything is parsed in your browser.`;
  }

  if (q.includes('health') || q.includes('score')) {
    const breakdown = summary.moduleScores
      .map((m) => `${m.module}: ${m.score}/100 (${m.weightPct}% weight)`)
      .join(', ');
    return `${prefix}your Business Health score is ${summary.healthScore ?? 0}/100 (${breakdown}). Total estimated money at stake across loaded modules is ${formatINR(summary.counts.totalMoneyAtStake)}.`;
  }

  if (q.includes('customer') || q.includes('churn') || q.includes('risk') || q.includes('rfm')) {
    const custActions = summary.topActions
      .filter((a) => a.module === 'customers')
      .slice(0, 2);
    const extra =
      custActions.length > 0
        ? ` Top outreach: ${custActions.map((a) => `${a.action} (${formatINR(a.impactInr)})`).join('; ')}.`
        : '';
    return `${prefix}out of ${summary.counts.customersTotal} customers, ${summary.counts.atRiskCount} are At-risk and ${summary.counts.lostCount} are Likely lost (${summary.counts.loyalCount} Loyal).${extra}`;
  }

  if (
    q.includes('stock') ||
    q.includes('inventory') ||
    q.includes('reorder') ||
    q.includes('dead')
  ) {
    const invActions = summary.topActions
      .filter((a) => a.module === 'inventory')
      .slice(0, 3);
    const list =
      invActions.length > 0
        ? invActions.map((a) => `${a.action} (${formatINR(a.impactInr)})`).join('; ')
        : 'No urgent inventory flags.';
    return `${prefix}across ${summary.counts.productsTotal} products, ${summary.counts.stockoutCount} face stockout risk, ${summary.counts.deadStockCount} are dead stock, and ${summary.counts.overstockCount} are overstocked. Priority: ${list}.`;
  }

  if (
    q.includes('staff') ||
    q.includes('workload') ||
    q.includes('overtime') ||
    q.includes('employee')
  ) {
    return `${prefix}${summary.counts.overloadedCount} of ${summary.counts.employeesTotal} staff are overloaded (>110% capacity) and ${summary.counts.underusedCount} are underused (<60%), costing ${formatINR(summary.counts.overtimeCost)} in overtime. Check the Workload tab for task-rebalance pairings.`;
  }

  if (
    q.includes('expense') ||
    q.includes('spend') ||
    q.includes('duplicate') ||
    q.includes('outlier')
  ) {
    const expActions = summary.topActions
      .filter((a) => a.module === 'expenses')
      .slice(0, 2);
    const list =
      expActions.length > 0
        ? ` Top flags: ${expActions.map((a) => `${a.action} (${formatINR(a.impactInr)})`).join('; ')}.`
        : '';
    return `${prefix}Overdesk detected ${summary.counts.expenseAnomaliesCount} expense anomalies (duplicates, category outliers, or weekend round-number payments).${list}`;
  }

  // Default: "What should I do first?" / priorities
  const top3 = summary.topActions.slice(0, 3);
  if (top3.length === 0) {
    return `${prefix}your Business Health score is ${summary.healthScore ?? 100}/100 with no critical actions flagged today.`;
  }
  const summaryLines = top3
    .map((a, i) => `${i + 1}) ${a.action} (${formatINR(a.impactInr)})`)
    .join(' ');
  return `${prefix}start with these top actions from ${formatINR(summary.counts.totalMoneyAtStake)} at stake: ${summaryLines}`;
}
