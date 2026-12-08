'use client';

import React, { useState } from 'react';
import { formatINR, formatNumber } from '@/lib/format';
import type {
  BusinessAnalysisResult,
  DraftedMessage,
  RfmGroup,
} from '@/lib/types';

function EmptyModuleNotice({
  moduleLabel,
  onGoToData,
}: {
  moduleLabel: string;
  onGoToData: () => void;
}) {
  return (
    <div className="border border-[var(--od-border)] bg-[var(--od-surface)] p-8">
      <h2 className="font-heading text-xl font-semibold text-[var(--od-ink)]">
        No {moduleLabel} data loaded
      </h2>
      <p className="mt-2 text-sm text-[var(--od-muted)]">
        Upload your {moduleLabel.toLowerCase()}.csv file in Data and settings, or
        click Reload sample data in the sidebar.
      </p>
      <button
        type="button"
        onClick={onGoToData}
        className="mt-5 cursor-pointer bg-[#17382B] px-4 py-2 text-xs font-semibold text-[#C8E37E]"
      >
        Open Data and settings
      </button>
    </div>
  );
}

export function InventoryTab({
  analysis,
  draftedSupplier,
  onGoToData,
}: {
  analysis: BusinessAnalysisResult;
  draftedSupplier?: DraftedMessage;
  onGoToData: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const inv = analysis.inventory;
  if (!inv.loaded) {
    return <EmptyModuleNotice moduleLabel="Inventory" onGoToData={onGoToData} />;
  }

  async function copyDraft() {
    if (!draftedSupplier) return;
    try {
      await navigator.clipboard.writeText(draftedSupplier.body);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--od-border)] pb-4">
        <div>
          <h2 className="font-heading text-2xl font-semibold text-[var(--od-ink)]">
            Inventory health & reorder queue
          </h2>
          <p className="mt-1 text-xs text-[var(--od-muted)]">
            {inv.stockoutCount} stockout risks · {inv.deadStockCount} dead stock ·{' '}
            {inv.overstockCount} overstocked · Suggested reorder{' '}
            <strong className="tabular-nums text-[var(--od-ink)]">
              {formatINR(inv.totalReorderValue)}
            </strong>
          </p>
        </div>

        {draftedSupplier && (
          <button
            type="button"
            onClick={() => void copyDraft()}
            className="cursor-pointer bg-[#17382B] px-4 py-2 text-xs font-semibold text-[#C8E37E]"
          >
            {copied ? 'Copied Draft order' : 'Draft order'}
          </button>
        )}
      </div>

      {draftedSupplier && (
        <details className="border border-[var(--od-border)] bg-[var(--od-surface)] p-4">
          <summary className="cursor-pointer text-xs font-semibold uppercase tracking-[0.12em] text-[var(--od-ink)]">
            Preview supplier reorder message
          </summary>
          <pre className="mt-3 whitespace-pre-wrap font-sans text-xs leading-relaxed text-[var(--od-text)]">
            {draftedSupplier.body}
          </pre>
        </details>
      )}

      <div className="overflow-x-auto border border-[var(--od-border)] bg-[var(--od-surface)]">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--od-border)] bg-[var(--od-page)] text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--od-muted)]">
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">ABC</th>
              <th className="px-4 py-3">Days of stock vs lead</th>
              <th className="px-4 py-3 text-right">Avg / day</th>
              <th className="px-4 py-3 text-right">14d trend</th>
              <th className="px-4 py-3">Confidence</th>
              <th className="px-4 py-3 text-right">Reorder qty</th>
              <th className="px-4 py-3">Flags & reason</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--od-border)]">
            {inv.products.map((p) => {
              const barPct = Number.isFinite(p.daysOfStock)
                ? Math.min(100, (p.daysOfStock / 45) * 100)
                : 100;
              const isBelowLead = p.daysOfStock < p.leadTimeDays;
              const barColor = isBelowLead
                ? 'bg-[var(--od-critical)]'
                : p.isOverstock || p.isDeadStock
                  ? 'bg-[var(--od-warning)]'
                  : 'bg-[var(--od-ok)]';
              const leftBorder = p.isStockoutRisk
                ? 'border-l-4 border-l-[var(--od-critical)]'
                : p.isDeadStock || p.isOverstock
                  ? 'border-l-4 border-l-[var(--od-warning)]'
                  : 'border-l-4 border-l-[var(--od-ok)]';

              return (
                <tr key={p.product} className={leftBorder}>
                  <td className="px-4 py-3.5 font-medium text-[var(--od-ink)]">
                    <div>{p.product}</div>
                    <div className="text-[11px] text-[var(--od-muted)]">
                      Stock: {p.currentStock} · ROP: {Math.round(p.reorderPoint)}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-[var(--od-ink)]">
                    Class {p.abcClass}
                  </td>
                  <td className="min-w-[170px] px-4 py-3.5">
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span
                        className={
                          isBelowLead
                            ? 'font-semibold text-[var(--od-critical)]'
                            : 'text-[var(--od-text)]'
                        }
                      >
                        {Number.isFinite(p.daysOfStock)
                          ? `${p.daysOfStock.toFixed(1)}d`
                          : 'No sales'}
                      </span>
                      <span className="text-[var(--od-muted)]">
                        Lead {p.leadTimeDays}d
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full bg-[var(--od-surface-alt)]">
                      <div
                        className={`h-full ${barColor}`}
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums">
                    {formatNumber(p.avgDailyDemand, 1)}
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums">
                    {p.trendPct >= 0 ? '+' : ''}
                    {p.trendPct.toFixed(0)}%
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[var(--od-muted)]">
                    {p.forecastConfidence}
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums">
                    <div className="font-semibold text-[var(--od-ink)]">
                      {p.reorderQty}
                    </div>
                    <div className="text-[11px] text-[var(--od-muted)]">
                      {formatINR(p.reorderValue)}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs">
                    {p.flags.length === 0 ? (
                      <span className="font-medium text-[var(--od-ok)]">
                        Healthy cover
                      </span>
                    ) : (
                      <div className="space-y-1">
                        <span className="font-semibold text-[var(--od-ink)]">
                          {p.flags.join(' · ')}
                        </span>
                        <div className="text-[var(--od-muted)]">
                          {p.isStockoutRisk &&
                            `Est. loss ${formatINR(p.stockoutLoss)}`}
                          {p.isDeadStock &&
                            `Idle capital ${formatINR(p.deadStockValue)}`}
                          {p.isOverstock &&
                            `Cash tied ${formatINR(p.overstockCashTied)}`}
                          {p.isGrowthOpportunity &&
                            !p.isStockoutRisk &&
                            'Demand up >20% with tight cover'}
                        </div>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function CustomersTab({
  analysis,
  draftedWinback,
  onGoToData,
}: {
  analysis: BusinessAnalysisResult;
  draftedWinback?: DraftedMessage;
  onGoToData: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const cust = analysis.customers;
  if (!cust.loaded) {
    return <EmptyModuleNotice moduleLabel="Customers" onGoToData={onGoToData} />;
  }

  const total = Math.max(1, cust.customers.length);
  const rfmOrder: RfmGroup[] = [
    'Champions',
    'Loyal regulars',
    'Big spenders',
    'Needs attention',
    'Dormant',
  ];

  async function copyDraft() {
    if (!draftedWinback) return;
    try {
      await navigator.clipboard.writeText(draftedWinback.body);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--od-border)] pb-4">
        <div>
          <h2 className="font-heading text-2xl font-semibold text-[var(--od-ink)]">
            Customer retention & RFM segments
          </h2>
          <p className="mt-1 text-xs text-[var(--od-muted)]">
            {cust.customers.length} customers · Revenue at risk{' '}
            <strong className="tabular-nums text-[var(--od-ink)]">
              {formatINR(cust.totalRevenueAtRisk)}
            </strong>
          </p>
        </div>
        {draftedWinback && (
          <button
            type="button"
            onClick={() => void copyDraft()}
            className="cursor-pointer bg-[#17382B] px-4 py-2 text-xs font-semibold text-[#C8E37E]"
          >
            {copied ? 'Copied Draft message' : 'Draft message'}
          </button>
        )}
      </div>

      {/* Segment bar + RFM chips */}
      <div className="grid grid-cols-1 gap-6 border border-[var(--od-border)] bg-[var(--od-surface)] p-5 lg:grid-cols-12">
        <div className="space-y-2.5 lg:col-span-6">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--od-muted)]">
            Risk segments
          </p>
          {[
            { label: 'Loyal (<35)', count: cust.loyalCount, color: 'bg-[var(--od-ok)]' },
            {
              label: 'At-risk (35–65)',
              count: cust.atRiskCount,
              color: 'bg-[var(--od-warning)]',
            },
            {
              label: 'Likely lost (>65)',
              count: cust.lostCount,
              color: 'bg-[var(--od-critical)]',
            },
          ].map((seg) => (
            <div key={seg.label} className="grid grid-cols-12 items-center gap-3 text-xs">
              <span className="col-span-4 font-medium text-[var(--od-ink)]">
                {seg.label}
              </span>
              <div className="col-span-6 h-2.5 bg-[var(--od-surface-alt)]">
                <div
                  className={`h-full ${seg.color}`}
                  style={{ width: `${(seg.count / total) * 100}%` }}
                />
              </div>
              <span className="col-span-2 text-right font-semibold tabular-nums">
                {seg.count}
              </span>
            </div>
          ))}
        </div>

        <div className="lg:col-span-6">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--od-muted)]">
            RFM quartile groups
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {rfmOrder.map((grp) => (
              <span
                key={grp}
                className="border border-[var(--od-border)] bg-[var(--od-page)] px-3 py-1.5 text-xs font-medium text-[var(--od-ink)]"
              >
                {grp}:{' '}
                <strong className="tabular-nums">{cust.rfmCounts[grp]}</strong>
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto border border-[var(--od-border)] bg-[var(--od-surface)]">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--od-border)] bg-[var(--od-page)] text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--od-muted)]">
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Segment</th>
              <th className="px-4 py-3">RFM group</th>
              <th className="px-4 py-3 text-right">Risk</th>
              <th className="px-4 py-3 text-right">Total spend</th>
              <th className="px-4 py-3 text-right">At risk</th>
              <th className="px-4 py-3">Favorite item</th>
              <th className="px-4 py-3">Main reason</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--od-border)]">
            {cust.customers.slice(0, 25).map((c) => {
              const border =
                c.segment === 'Likely lost'
                  ? 'border-l-4 border-l-[var(--od-critical)]'
                  : c.segment === 'At-risk'
                    ? 'border-l-4 border-l-[var(--od-warning)]'
                    : 'border-l-4 border-l-[var(--od-ok)]';
              return (
                <tr key={c.customer_id} className={border}>
                  <td className="px-4 py-3 font-medium text-[var(--od-ink)]">
                    {c.customer_name}
                    <div className="text-[11px] text-[var(--od-muted)]">
                      {c.customer_id} · {c.orders} orders
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold">
                    {c.segment}
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--od-muted)]">
                    {c.rfmGroup}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">
                    {c.riskScore.toFixed(0)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatINR(c.total_spend)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">
                    {formatINR(c.revenueAtRisk)}
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--od-text)]">
                    {c.favorite_product}
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--od-muted)]">
                    {c.mainReason}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function WorkloadTab({
  analysis,
  onGoToData,
}: {
  analysis: BusinessAnalysisResult;
  onGoToData: () => void;
}) {
  const work = analysis.workload;
  if (!work.loaded) {
    return <EmptyModuleNotice moduleLabel="Workload" onGoToData={onGoToData} />;
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--od-border)] pb-4">
        <h2 className="font-heading text-2xl font-semibold text-[var(--od-ink)]">
          Staff workload & overtime balance
        </h2>
        <p className="mt-1 text-xs text-[var(--od-muted)]">
          {work.overloadedCount} overloaded · {work.underusedCount} underused ·
          Overtime cost{' '}
          <strong className="tabular-nums text-[var(--od-ink)]">
            {formatINR(work.totalOvertimeCost)}
          </strong>
        </p>
      </div>

      {work.rebalanceSuggestions.length > 0 && (
        <div className="border border-[var(--od-border)] bg-[var(--od-surface)] p-5">
          <h3 className="font-heading text-lg font-semibold text-[var(--od-ink)]">
            Recommended task transfers
          </h3>
          <ul className="mt-3 divide-y divide-[var(--od-border)]">
            {work.rebalanceSuggestions.map((s) => (
              <li
                key={`${s.fromEmployee}-${s.toEmployee}`}
                className="flex flex-wrap items-baseline justify-between gap-2 py-3 text-sm"
              >
                <span className="font-medium text-[var(--od-ink)]">
                  Move {s.tasksToMove} tasks from {s.fromEmployee} to{' '}
                  {s.toEmployee}
                </span>
                <span className="text-xs text-[var(--od-muted)]">
                  {s.reason} (~{s.estimatedHoursSaved}h relieved)
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="overflow-x-auto border border-[var(--od-border)] bg-[var(--od-surface)]">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--od-border)] bg-[var(--od-page)] text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--od-muted)]">
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Capacity load</th>
              <th className="px-4 py-3 text-right">Tasks</th>
              <th className="px-4 py-3 text-right">Overtime</th>
              <th className="px-4 py-3 text-right">Overtime cost</th>
              <th className="px-4 py-3">Reason</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--od-border)]">
            {work.employees.map((e) => {
              const border =
                e.status === 'Overloaded'
                  ? 'border-l-4 border-l-[var(--od-critical)]'
                  : e.status === 'Underused'
                    ? 'border-l-4 border-l-[var(--od-warning)]'
                    : 'border-l-4 border-l-[var(--od-ok)]';
              const barColor =
                e.status === 'Overloaded'
                  ? 'bg-[var(--od-critical)]'
                  : e.status === 'Underused'
                    ? 'bg-[var(--od-warning)]'
                    : 'bg-[var(--od-ok)]';

              return (
                <tr key={e.employee} className={border}>
                  <td className="px-4 py-3 font-medium text-[var(--od-ink)]">
                    {e.employee}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold">{e.status}</td>
                  <td className="min-w-[160px] px-4 py-3">
                    <div className="flex justify-between text-xs tabular-nums">
                      <span>{Math.round(e.loadPct)}%</span>
                      <span className="text-[var(--od-muted)]">
                        {e.hours_logged}h / {e.capacity_hours}h
                      </span>
                    </div>
                    <div className="mt-1 h-2 w-full bg-[var(--od-surface-alt)]">
                      <div
                        className={`h-full ${barColor}`}
                        style={{ width: `${Math.min(100, (e.loadPct / 150) * 100)}%` }}
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {e.tasks_assigned}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {e.overtime_hours}h
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">
                    {formatINR(e.overtimeCost)}
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--od-muted)]">
                    {e.reason}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ExpensesTab({
  analysis,
  onGoToData,
}: {
  analysis: BusinessAnalysisResult;
  onGoToData: () => void;
}) {
  const exp = analysis.expenses;
  if (!exp.loaded) {
    return <EmptyModuleNotice moduleLabel="Expenses" onGoToData={onGoToData} />;
  }

  const maxCatVal = Math.max(
    1,
    ...exp.categoryTrends.map((c) => Math.max(c.last30Days, c.prev30Days))
  );

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--od-border)] pb-4">
        <h2 className="font-heading text-2xl font-semibold text-[var(--od-ink)]">
          Expense audit & 30-day category drift
        </h2>
        <p className="mt-1 text-xs text-[var(--od-muted)]">
          Last 30d: <strong className="tabular-nums">{formatINR(exp.last30DaysTotal)}</strong>{' '}
          vs previous 30d:{' '}
          <strong className="tabular-nums">{formatINR(exp.prev30DaysTotal)}</strong> ·{' '}
          {exp.duplicateCount} duplicates · {exp.outlierCount} outliers ·{' '}
          {exp.weekendRoundCount} weekend round payments
        </p>
      </div>

      {/* Category 30d vs prev 30d CSS bars */}
      <div className="border border-[var(--od-border)] bg-[var(--od-surface)] p-5">
        <h3 className="font-heading text-lg font-semibold text-[var(--od-ink)]">
          Last 30 days vs previous 30 days by category
        </h3>
        <div className="mt-4 space-y-4">
          {exp.categoryTrends.map((cat) => (
            <div key={cat.category} className="space-y-1.5 text-xs">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-semibold text-[var(--od-ink)]">
                  {cat.category}
                </span>
                <span className="tabular-nums text-[var(--od-muted)]">
                  {formatINR(cat.last30Days)} vs {formatINR(cat.prev30Days)} (
                  {cat.deltaPct >= 0 ? '+' : ''}
                  {cat.deltaPct.toFixed(0)}%)
                </span>
              </div>
              <div className="space-y-1">
                <div className="h-2 w-full bg-[var(--od-surface-alt)]">
                  <div
                    className="h-full bg-[#17382B]"
                    style={{ width: `${(cat.last30Days / maxCatVal) * 100}%` }}
                  />
                </div>
                <div className="h-1.5 w-full bg-[var(--od-surface-alt)]">
                  <div
                    className="h-full bg-[var(--od-muted)]/55"
                    style={{ width: `${(cat.prev30Days / maxCatVal) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Flagged anomalies */}
      <div className="overflow-x-auto border border-[var(--od-border)] bg-[var(--od-surface)]">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--od-border)] bg-[var(--od-page)] text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--od-muted)]">
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Severity</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Vendor</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3 text-right">Exposure</th>
              <th className="px-4 py-3">Reason</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--od-border)]">
            {exp.anomalies.map((a) => {
              const border =
                a.severity === 'Critical'
                  ? 'border-l-4 border-l-[var(--od-critical)]'
                  : 'border-l-4 border-l-[var(--od-warning)]';
              return (
                <tr key={a.id} className={border}>
                  <td className="px-4 py-3 font-medium text-[var(--od-ink)]">
                    {a.kind}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold">
                    {a.severity}
                  </td>
                  <td className="px-4 py-3 text-xs tabular-nums text-[var(--od-muted)]">
                    {a.date}
                  </td>
                  <td className="px-4 py-3 text-[var(--od-text)]">{a.vendor}</td>
                  <td className="px-4 py-3 text-xs text-[var(--od-muted)]">
                    {a.category}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatINR(a.amount)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums text-[var(--od-ink)]">
                    {formatINR(a.impactInr)}
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--od-muted)]">
                    {a.reason}
                  </td>
                </tr>
              );
            })}
            {exp.anomalies.length === 0 && (
              <tr>
                <td
                  colSpan={8}
                  className="px-4 py-6 text-center text-sm text-[var(--od-muted)]"
                >
                  No duplicate, outlier, or weekend round-number bills detected.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
