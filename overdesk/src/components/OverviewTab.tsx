'use client';

import React, { useMemo, useState } from 'react';
import type Highcharts from 'highcharts';
import { AnimatedCounter } from '@/components/AnimatedCounter';
import { HighchartsBox } from '@/components/HighchartsBox';
import { buildActionsExportCsv } from '@/lib/csv';
import { downloadTextFile } from '@/lib/download';
import { buildDailyBriefingText } from '@/lib/engine';
import { escapeHtml, formatINR } from '@/lib/format';
import { usePrefersDark } from '@/lib/usePrefersDark';
import type {
  ActionStatus,
  BusinessAnalysisResult,
  Severity,
} from '@/lib/types';

function severityStyle(sev: Severity): {
  border: string;
  badge: string;
} {
  if (sev === 'Critical') {
    return {
      border: 'border-l-4 border-l-[var(--od-critical)]',
      badge: 'bg-[var(--od-critical-bg)] text-[var(--od-critical)]',
    };
  }
  if (sev === 'Warning') {
    return {
      border: 'border-l-4 border-l-[var(--od-warning)]',
      badge: 'bg-[var(--od-warning-bg)] text-[var(--od-warning)]',
    };
  }
  return {
    border: 'border-l-4 border-l-[var(--od-ok)]',
    badge: 'bg-[var(--od-ok-bg)] text-[var(--od-ok)]',
  };
}

export function OverviewTab({
  analysis,
  firstName,
  actionStatuses,
  onChangeStatus,
  onGoToData,
  onReloadSample,
}: {
  analysis: BusinessAnalysisResult;
  firstName?: string;
  actionStatuses: Record<string, ActionStatus>;
  onChangeStatus: (id: string, status: ActionStatus) => void;
  onGoToData: () => void;
  onReloadSample: () => void;
}) {
  const [showOrderExplain, setShowOrderExplain] = useState(false);
  const [showBriefing, setShowBriefing] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const isDark = usePrefersDark();

  const exposure3dOptions = useMemo<Highcharts.Options>(() => {
    const ink = isDark ? '#EEF4F0' : '#17382B';
    const muted = isDark ? '#98AAA0' : '#5E6B63';
    const grid = isDark ? '#25362F' : '#E7E2D4';
    const tooltipBg = isDark ? '#0B110F' : '#FFFFFF';
    const tooltipBorder = isDark ? '#25362F' : '#DDD8CA';

    return {
      chart: {
        type: 'column',
        options3d: {
          enabled: true,
          alpha: 12,
          beta: 16,
          depth: 44,
          viewDistance: 25,
        },
      },
      title: { text: undefined },
      xAxis: {
        categories: analysis.moneyAtStake.map((m) => m.label),
        labels: { style: { color: ink, fontSize: '11px', fontWeight: '600' } },
        lineColor: grid,
      },
      yAxis: {
        title: { text: 'Exposure (₹)', style: { color: muted, fontSize: '11px' } },
        labels: {
          style: { color: muted, fontSize: '10px' },
          formatter: function () {
            const val = Number(this.value ?? 0);
            return val >= 100000
              ? `₹${(val / 100000).toFixed(1)}L`
              : formatINR(val);
          },
        },
        gridLineColor: grid,
      },
      legend: { enabled: false },
      tooltip: {
        backgroundColor: tooltipBg,
        borderColor: tooltipBorder,
        style: { color: ink, fontSize: '12px' },
        useHTML: true,
        formatter: function () {
          const pt = this as unknown as {
            x: string;
            y: number;
            options: { summary?: string };
          };
          return `<div style="padding:2px 4px">
            <div style="font-weight:700;margin-bottom:4px">${escapeHtml(String(pt.x))}</div>
            <div>At stake: <strong>${escapeHtml(formatINR(pt.y))}</strong></div>
            <div style="opacity:0.8;margin-top:2px">${escapeHtml(pt.options.summary ?? '')}</div>
          </div>`;
        },
      },
      plotOptions: {
        column: {
          depth: 32,
          borderWidth: 0,
          dataLabels: {
            enabled: true,
            formatter: function () {
              const val = Number(this.y ?? 0);
              return val >= 100000
                ? `₹${(val / 100000).toFixed(1)}L`
                : formatINR(val);
            },
            style: {
              color: ink,
              fontSize: '10px',
              fontWeight: '700',
              textOutline: 'none',
            },
          },
        },
      },
      series: [
        {
          type: 'column',
          name: 'Money at stake',
          data: analysis.moneyAtStake.map((m) => ({
            y: Math.round(m.amountInr),
            summary: m.issueSummary,
            color:
              m.severity === 'Critical'
                ? '#B3262F'
                : m.severity === 'Warning'
                  ? '#D98A1A'
                  : '#2E7D5B',
          })),
        },
      ],
    };
  }, [analysis.moneyAtStake, isDark]);

  if (analysis.healthScore === null) {
    return (
      <div className="saas-card-3d rounded-xl border border-[var(--od-border)] bg-[var(--od-surface)] p-8">
        <h2 className="font-display text-2xl font-bold text-[var(--od-ink)]">
          No spreadsheet data loaded yet
        </h2>
        <p className="mt-2 max-w-xl text-sm text-[var(--od-muted)]">
          Upload at least one CSV file in Data and settings to compute your Business
          Health score and ranked daily action list, or reload the sample business
          data to explore immediately.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onGoToData}
            className="cursor-pointer rounded-md bg-[#17382B] px-5 py-2.5 text-sm font-semibold text-[#C8E37E]"
          >
            Upload CSV files
          </button>
          <button
            type="button"
            onClick={onReloadSample}
            className="cursor-pointer rounded-md border border-[var(--od-border)] px-5 py-2.5 text-sm font-medium text-[var(--od-ink)]"
          >
            Reload sample data
          </button>
        </div>
      </div>
    );
  }

  function handleExportCsv() {
    const csv = buildActionsExportCsv(analysis.topActions, actionStatuses);
    downloadTextFile('overdesk-priority-actions.csv', csv);
  }

  async function handleCopy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2000);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  }

  const briefingText = buildDailyBriefingText(analysis, firstName);
  const healthBarColor =
    analysis.healthScore >= 70
      ? 'bg-[var(--od-ok)]'
      : analysis.healthScore >= 45
        ? 'bg-[var(--od-warning)]'
        : 'bg-[var(--od-critical)]';

  return (
    <div className="space-y-8">
      {/* Business Health + 3D Exposure Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="saas-card-3d flex flex-col justify-between rounded-xl border border-[var(--od-border)] bg-[var(--od-surface)] p-6 lg:col-span-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--od-muted)]">
              Business Health
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-display text-5xl font-bold tabular-nums text-[var(--od-ink)]">
                <AnimatedCounter target={analysis.healthScore} />
              </span>
              <span className="text-sm text-[var(--od-muted)]">/ 100</span>
            </div>
            <div
              className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[var(--od-surface-alt)]"
              aria-hidden="true"
            >
              <div
                className={`h-full transition-all duration-500 ${healthBarColor}`}
                style={{ width: `${analysis.healthScore}%` }}
              />
            </div>
            <p className="mt-3 text-xs text-[var(--od-muted)]">
              Total money at stake:{' '}
              <strong className="font-semibold tabular-nums text-[var(--od-ink)]">
                {formatINR(analysis.totalMoneyAtStake)}
              </strong>
            </p>
          </div>

          <div className="mt-6 space-y-2.5 border-t border-[var(--od-border)] pt-4">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-sm font-bold text-[var(--od-ink)]">
                Module health scores
              </h2>
              <span className="text-[11px] text-[var(--od-muted)]">
                30 / 30 / 20 / 20 weights
              </span>
            </div>

            {analysis.moduleHealth.map((mod) => {
              const barTone = !mod.loaded
                ? 'bg-[var(--od-border)]'
                : mod.score >= 70
                  ? 'bg-[var(--od-ok)]'
                  : mod.score >= 45
                    ? 'bg-[var(--od-warning)]'
                    : 'bg-[var(--od-critical)]';
              return (
                <div key={mod.module} className="grid grid-cols-12 items-center gap-2 text-xs">
                  <span className="col-span-4 font-medium text-[var(--od-ink)]">
                    {mod.label} ({mod.weightPct}%)
                  </span>
                  <div className="col-span-6 h-2 overflow-hidden rounded-full bg-[var(--od-surface-alt)]">
                    <div
                      className={`h-full ${barTone}`}
                      style={{ width: `${mod.loaded ? mod.score : 0}%` }}
                    />
                  </div>
                  <span className="col-span-2 text-right font-semibold tabular-nums text-[var(--od-text)]">
                    {mod.loaded ? `${mod.score}` : '—'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3D Exposure Bar Chart */}
        <div className="saas-card-3d rounded-xl border border-[var(--od-border)] bg-[var(--od-surface)] p-6 lg:col-span-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--od-border)] pb-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--od-ink)]">
                Rupee Exposure by Area (3D)
              </h2>
              <p className="text-xs text-[var(--od-muted)]">
                Interactive 3D view of working capital and revenue currently at stake.
              </p>
            </div>
            <span className="rounded-full bg-[var(--od-page)] px-2.5 py-1 text-[11px] font-semibold tabular-nums text-[var(--od-ink)]">
              {formatINR(analysis.totalMoneyAtStake)} total
            </span>
          </div>

          <div className="mt-3">
            <HighchartsBox
              options={exposure3dOptions}
              height={270}
              ariaLabel="3D column chart showing rupee exposure across business modules"
            />
          </div>
        </div>
      </div>

      {/* Priority Action Center */}
      <div className="saas-card-3d rounded-xl border border-[var(--od-border)] bg-[var(--od-surface)]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--od-border)] p-5">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--od-ink)]">
              Priority Action Center (Top 10)
            </h2>
            <p className="mt-0.5 text-xs text-[var(--od-muted)]">
              One ranked list across all loaded spreadsheets. Mark items Done or
              Ignored as you resolve them.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowOrderExplain((v) => !v)}
              aria-expanded={showOrderExplain}
              className="cursor-pointer rounded-md border border-[var(--od-border)] px-3.5 py-2 text-xs font-semibold text-[var(--od-ink)] hover:bg-[var(--od-surface-alt)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--od-ink)]"
            >
              Why this order?
            </button>
            <button
              type="button"
              onClick={() => setShowBriefing((v) => !v)}
              aria-expanded={showBriefing}
              className="cursor-pointer rounded-md border border-[var(--od-border)] px-3.5 py-2 text-xs font-semibold text-[var(--od-ink)] hover:bg-[var(--od-surface-alt)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--od-ink)]"
            >
              Daily briefing
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="cursor-pointer rounded-md bg-[#17382B] px-3.5 py-2 text-xs font-semibold text-[#C8E37E] hover:bg-[#224e3d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--od-ink)]"
            >
              Export actions as CSV
            </button>
          </div>
        </div>

        {showOrderExplain && (
          <div className="border-b border-[var(--od-border)] bg-[var(--od-surface-alt)] px-5 py-4 text-xs leading-relaxed text-[var(--od-text)]">
            <strong>Ranking formula:</strong>{' '}
            <code>
              Rank score = 0.5 × Severity points (Critical 100, Warning 60, Info 30) +
              0.5 × Rupee-impact percentile
            </code>
            . This keeps urgent operational risks (like imminent stockouts or duplicate
            invoices) alongside high-rupee exposures without letting one factor hide the
            other.
          </div>
        )}

        {showBriefing && (
          <div className="border-b border-[var(--od-border)] bg-[var(--od-page)] p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--od-muted)]">
                Daily briefing summary
              </span>
              <button
                type="button"
                onClick={() => void handleCopy('briefing', briefingText)}
                className="cursor-pointer rounded border border-[var(--od-border)] px-3 py-1 text-xs font-semibold text-[var(--od-ink)]"
              >
                {copiedId === 'briefing' ? 'Copied' : 'Copy briefing'}
              </button>
            </div>
            <pre className="mt-3 whitespace-pre-wrap font-sans text-xs leading-relaxed text-[var(--od-text)]">
              {briefingText}
            </pre>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--od-border)] bg-[var(--od-page)] text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--od-muted)]">
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Why</th>
                <th className="px-4 py-3 text-right">Rupee impact</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--od-border)]">
              {analysis.topActions.map((item, idx) => {
                const st = severityStyle(item.severity);
                const status = actionStatuses[item.id] ?? 'To do';
                return (
                  <tr
                    key={item.id}
                    className={`${st.border} ${
                      status === 'Done' || status === 'Ignored' ? 'opacity-60' : ''
                    }`}
                  >
                    <td className="px-4 py-3.5 text-xs font-semibold tabular-nums text-[var(--od-muted)]">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block rounded px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] ${st.badge}`}
                      >
                        {item.severity}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-medium text-[var(--od-ink)]">
                      {item.action}
                    </td>
                    <td className="max-w-md px-4 py-3.5 text-xs text-[var(--od-muted)]">
                      {item.reason}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-[var(--od-ink)]">
                      {formatINR(item.impactInr)}
                    </td>
                    <td className="px-4 py-3.5 text-xs capitalize text-[var(--od-muted)]">
                      {item.module}
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        aria-label={`Status for ${item.action}`}
                        value={status}
                        onChange={(e) =>
                          onChangeStatus(item.id, e.target.value as ActionStatus)
                        }
                        className="rounded border border-[var(--od-border)] bg-[var(--od-page)] px-2 py-1 text-xs font-medium text-[var(--od-text)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--od-ink)]"
                      >
                        <option value="To do">To do</option>
                        <option value="Done">Done</option>
                        <option value="Ignored">Ignored</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
              {analysis.topActions.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-6 text-center text-sm text-[var(--od-muted)]"
                  >
                    No issues flagged under the current thresholds.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Money at Stake + Cross-Module Insights */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="saas-card-3d rounded-xl border border-[var(--od-border)] bg-[var(--od-surface)] lg:col-span-6">
          <div className="border-b border-[var(--od-border)] px-5 py-4">
            <h2 className="font-display text-lg font-bold text-[var(--od-ink)]">
              Money at stake
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--od-border)] bg-[var(--od-page)] text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--od-muted)]">
                  <th className="px-4 py-2.5">Area</th>
                  <th className="px-4 py-2.5">Drivers</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--od-border)]">
                {analysis.moneyAtStake.map((row) => {
                  const st = severityStyle(row.severity);
                  return (
                    <tr key={row.module} className={st.border}>
                      <td className="px-4 py-3 font-medium text-[var(--od-ink)]">
                        {row.label}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--od-muted)]">
                        {row.issueSummary}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-[var(--od-ink)]">
                        {formatINR(row.amountInr)}
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-[var(--od-surface-alt)] font-semibold text-[var(--od-ink)]">
                  <td className="px-4 py-3" colSpan={2}>
                    Combined exposure
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatINR(analysis.totalMoneyAtStake)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="saas-card-3d rounded-xl border border-[var(--od-border)] bg-[var(--od-surface)] lg:col-span-6">
          <div className="border-b border-[var(--od-border)] px-5 py-4">
            <h2 className="font-display text-lg font-bold text-[var(--od-ink)]">
              Cross-module insights
            </h2>
          </div>
          <ul className="divide-y divide-[var(--od-border)]">
            {analysis.insights.map((ins) => {
              const st = severityStyle(ins.severity);
              return (
                <li key={ins.id} className={`px-5 py-4 ${st.border}`}>
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="text-sm font-semibold text-[var(--od-ink)]">
                      {ins.title}
                    </h3>
                    <span className="shrink-0 text-xs font-semibold tabular-nums text-[var(--od-ink)]">
                      {formatINR(ins.impactInr)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--od-muted)]">
                    {ins.detail}
                  </p>
                </li>
              );
            })}
            {analysis.insights.length === 0 && (
              <li className="px-5 py-6 text-xs text-[var(--od-muted)]">
                Load multiple CSV modules (such as Inventory + Customers or Workload +
                Expenses) to unlock cross-module insights.
              </li>
            )}
          </ul>
        </div>
      </div>

      {/* Drafted messages with real values */}
      {analysis.draftedMessages.length > 0 && (
        <div className="saas-card-3d rounded-xl border border-[var(--od-border)] bg-[var(--od-surface)]">
          <div className="border-b border-[var(--od-border)] px-5 py-4">
            <h2 className="font-display text-lg font-bold text-[var(--od-ink)]">
              Drafted action messages
            </h2>
          </div>
          <div className="divide-y divide-[var(--od-border)]">
            {analysis.draftedMessages.map((msg) => (
              <div key={msg.id} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--od-ink)]">
                      {msg.title}
                    </h3>
                    <p className="text-xs text-[var(--od-muted)]">
                      To: {msg.recipient}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopy(msg.id, msg.body)}
                    className="cursor-pointer rounded border border-[var(--od-border)] px-3 py-1.5 text-xs font-semibold text-[var(--od-ink)] hover:bg-[var(--od-surface-alt)]"
                  >
                    {copiedId === msg.id ? 'Copied' : 'Copy message'}
                  </button>
                </div>
                <pre className="mt-3 whitespace-pre-wrap rounded-md border border-[var(--od-border)] bg-[var(--od-page)] p-3.5 font-sans text-xs leading-relaxed text-[var(--od-text)]">
                  {msg.body}
                </pre>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
