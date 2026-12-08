'use client';

import React, { useMemo, useState } from 'react';
import { formatINR } from '@/lib/format';
import { simulateInventoryWhatIf } from '@/lib/inventory';
import type { AnalysisThresholds, InventoryRow, WhatIfParams } from '@/lib/types';

export function WhatIfTab({
  inventoryRows,
  thresholds,
  onGoToData,
}: {
  inventoryRows: InventoryRow[];
  thresholds: AnalysisThresholds;
  onGoToData: () => void;
}) {
  const [params, setParams] = useState<WhatIfParams>({
    demandChangePct: 15,
    leadTimeDeltaDays: 2,
    safetyFactor: 1.5,
  });

  const sim = useMemo(
    () => simulateInventoryWhatIf(inventoryRows, params, thresholds),
    [inventoryRows, params, thresholds]
  );

  if (inventoryRows.length === 0) {
    return (
      <div className="border border-[var(--od-border)] bg-[var(--od-surface)] p-8">
        <h2 className="font-heading text-xl font-semibold text-[var(--od-ink)]">
          Inventory data needed for What-if scenarios
        </h2>
        <p className="mt-2 text-sm text-[var(--od-muted)]">
          Upload inventory.csv in Data and settings or reload sample data to simulate
          demand surges, supplier delays, and safety-stock buffers.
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

  const rows = [
    {
      metric: 'Products at stockout risk',
      before: String(sim.before.stockoutCount),
      after: String(sim.after.stockoutCount),
      delta: sim.after.stockoutCount - sim.before.stockoutCount,
      isCount: true,
    },
    {
      metric: 'Suggested reorder value',
      before: formatINR(sim.before.reorderValue),
      after: formatINR(sim.after.reorderValue),
      delta: sim.after.reorderValue - sim.before.reorderValue,
      isCount: false,
    },
    {
      metric: 'Estimated stockout loss',
      before: formatINR(sim.before.stockoutLoss),
      after: formatINR(sim.after.stockoutLoss),
      delta: sim.after.stockoutLoss - sim.before.stockoutLoss,
      isCount: false,
    },
    {
      metric: 'Cash tied in overstock',
      before: formatINR(sim.before.overstockCash),
      after: formatINR(sim.after.overstockCash),
      delta: sim.after.overstockCash - sim.before.overstockCash,
      isCount: false,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--od-border)] pb-4">
        <div>
          <h2 className="font-heading text-2xl font-semibold text-[var(--od-ink)]">
            What-if stress test
          </h2>
          <p className="mt-1 text-xs text-[var(--od-muted)]">
            Adjust demand, supplier lead times, and safety factor to see stockout and
            working-capital impact before it hits.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setParams({
              demandChangePct: 0,
              leadTimeDeltaDays: 0,
              safetyFactor: 1.5,
            })
          }
          className="cursor-pointer border border-[var(--od-border)] px-3.5 py-2 text-xs font-semibold text-[var(--od-ink)]"
        >
          Reset baseline
        </button>
      </div>

      {/* Sliders */}
      <div className="grid grid-cols-1 gap-6 border border-[var(--od-border)] bg-[var(--od-surface)] p-6 md:grid-cols-3">
        <div>
          <div className="flex justify-between text-xs font-semibold text-[var(--od-ink)]">
            <label htmlFor="sim-demand">Demand change</label>
            <span className="tabular-nums">
              {params.demandChangePct >= 0 ? '+' : ''}
              {params.demandChangePct}%
            </span>
          </div>
          <input
            id="sim-demand"
            type="range"
            min={-30}
            max={50}
            step={5}
            value={params.demandChangePct}
            onChange={(e) =>
              setParams((p) => ({ ...p, demandChangePct: Number(e.target.value) }))
            }
            className="mt-3 w-full accent-[#17382B]"
          />
          <div className="mt-1 flex justify-between text-[11px] text-[var(--od-muted)]">
            <span>-30%</span>
            <span>+50%</span>
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs font-semibold text-[var(--od-ink)]">
            <label htmlFor="sim-lead">Lead-time change</label>
            <span className="tabular-nums">
              {params.leadTimeDeltaDays >= 0 ? '+' : ''}
              {params.leadTimeDeltaDays} days
            </span>
          </div>
          <input
            id="sim-lead"
            type="range"
            min={-5}
            max={10}
            step={1}
            value={params.leadTimeDeltaDays}
            onChange={(e) =>
              setParams((p) => ({
                ...p,
                leadTimeDeltaDays: Number(e.target.value),
              }))
            }
            className="mt-3 w-full accent-[#17382B]"
          />
          <div className="mt-1 flex justify-between text-[11px] text-[var(--od-muted)]">
            <span>-5d</span>
            <span>+10d</span>
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs font-semibold text-[var(--od-ink)]">
            <label htmlFor="sim-safety">Safety-stock factor</label>
            <span className="tabular-nums">{params.safetyFactor.toFixed(1)}×</span>
          </div>
          <input
            id="sim-safety"
            type="range"
            min={0.5}
            max={3}
            step={0.1}
            value={params.safetyFactor}
            onChange={(e) =>
              setParams((p) => ({ ...p, safetyFactor: Number(e.target.value) }))
            }
            className="mt-3 w-full accent-[#17382B]"
          />
          <div className="mt-1 flex justify-between text-[11px] text-[var(--od-muted)]">
            <span>0.5×</span>
            <span>3.0×</span>
          </div>
        </div>
      </div>

      {/* Before / After table */}
      <div className="overflow-x-auto border border-[var(--od-border)] bg-[var(--od-surface)]">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--od-border)] bg-[var(--od-page)] text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--od-muted)]">
              <th className="px-4 py-3">Metric</th>
              <th className="px-4 py-3 text-right">Current baseline</th>
              <th className="px-4 py-3 text-right">Simulated</th>
              <th className="px-4 py-3 text-right">Change</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--od-border)]">
            {rows.map((r) => (
              <tr key={r.metric}>
                <td className="px-4 py-3.5 font-medium text-[var(--od-ink)]">
                  {r.metric}
                </td>
                <td className="px-4 py-3.5 text-right tabular-nums text-[var(--od-muted)]">
                  {r.before}
                </td>
                <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-[var(--od-ink)]">
                  {r.after}
                </td>
                <td className="px-4 py-3.5 text-right font-semibold tabular-nums">
                  {r.delta > 0 ? '+' : ''}
                  {r.isCount ? r.delta : formatINR(r.delta)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
