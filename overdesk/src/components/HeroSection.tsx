'use client';

import React, { useMemo, useState } from 'react';
import { TEAM_LABEL } from '@/config/brand';
import { AnimatedCounter } from '@/components/AnimatedCounter';
import { GhostMascot } from '@/components/BrandAssets';
import { formatINR } from '@/lib/format';
import { getLabourDashboardData } from '@/lib/labourData';
import type { BusinessAnalysisResult } from '@/lib/types';

export function HeroSection({
  analysis,
  onGetStarted,
  onExploreDashboard,
  onOpenDataTab,
}: {
  analysis: BusinessAnalysisResult;
  onGetStarted: () => void;
  onExploreDashboard: () => void;
  onOpenDataTab: () => void;
}) {
  const [tilt, setTilt] = useState({ rx: 3, ry: -5 });
  const labour = useMemo(() => getLabourDashboardData('All'), []);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const py = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({
      rx: Number((-py * 7).toFixed(2)),
      ry: Number((px * 9).toFixed(2)),
    });
  }

  function handleMouseLeave() {
    setTilt({ rx: 3, ry: -5 });
  }

  const topAction = analysis.topActions[0];
  const lowStockProducts = analysis.inventory.products
    .filter((p) => p.isStockoutRisk)
    .slice(0, 3);

  return (
    <section
      id="hero"
      aria-label="OverDesk platform overview"
      className="hero-mesh-bg relative overflow-hidden text-white"
    >
      {/* Subtle animated background grid texture */}
      <div
        aria-hidden="true"
        className="hero-grid-texture pointer-events-none absolute inset-0"
      />

      <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-5 pb-20 pt-14 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:pb-24 lg:pt-20">
        {/* Left Column: Split-Screen SaaS Messaging */}
        <div className="lg:col-span-6">
          <div className="inline-flex flex-wrap items-center gap-2.5 rounded-full border border-[#C8E37E]/30 bg-[#17382B]/70 px-3.5 py-1.5 backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-[#C8E37E]" aria-hidden="true" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C8E37E]">
              BUSINESS MANAGEMENT, SIMPLIFIED.
            </span>
            <span className="text-[10px] uppercase tracking-[0.14em] text-white/75">
              · {TEAM_LABEL}
            </span>
          </div>

          <h1
            aria-label="Every Business Has Data. Make It Work For You."
            className="font-display mt-6 text-4xl font-bold leading-[1.04] tracking-[-0.03em] text-[#FAF7F0] sm:text-5xl xl:text-[3.75rem]"
          >
            Every Business Has Data.{' '}
            <span className="font-serif-accent block font-semibold italic text-[#C8E37E]">
              Make It Work For You.
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/78 sm:text-lg">
            One intelligent workspace to understand your stock, customers, staff
            and spending.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onGetStarted}
              className="cursor-pointer rounded-md bg-[#C8E37E] px-6 py-3.5 text-sm font-semibold text-[#17382B] shadow-[0_14px_30px_-10px_rgba(200,227,126,0.45)] transition-all hover:-translate-y-0.5 hover:bg-[#d9ef9b] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8E37E]"
            >
              Get Started →
            </button>
            <button
              type="button"
              onClick={onExploreDashboard}
              className="cursor-pointer rounded-md border border-white/25 bg-white/5 px-6 py-3.5 text-sm font-medium text-white backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-[#C8E37E]/70 hover:bg-white/10 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8E37E]"
            >
              Explore Dashboard
            </button>
          </div>

          {/* Animated Numerical Counters Strip */}
          <div className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/15 pt-6">
            <div>
              <p className="font-display text-2xl font-bold text-[#FAF7F0] sm:text-3xl">
                <AnimatedCounter target={4} />
              </p>
              <p className="mt-0.5 text-xs text-white/75">
                CSV streams merged
              </p>
            </div>
            <div>
              <p className="font-display text-2xl font-bold text-[#C8E37E] sm:text-3xl">
                <AnimatedCounter target={labour.kpis.avgProductivityPct} decimals={1} suffix="%" />
              </p>
              <p className="mt-0.5 text-xs text-white/75">
                Avg plant output
              </p>
            </div>
            <div>
              <p className="font-display text-2xl font-bold text-[#FAF7F0] sm:text-3xl">
                <AnimatedCounter target={100} suffix="%" />
              </p>
              <p className="mt-0.5 text-xs text-white/75">
                Browser-private analysis
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: 3D Parallax Floating Dashboard Illustration */}
        <div
          className="relative lg:col-span-6"
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        >
          {/* Floating Satellite Card 1: Top-Right Mascot + Live Priority Alert */}
          <div className="float-slow pointer-events-none relative z-20 mb-3 flex items-end justify-end sm:mb-0 sm:pr-4">
            <div className="glass-chip flex items-center gap-3 rounded-xl px-3.5 py-2.5">
              <GhostMascot size={42} />
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#C8E37E]">
                  Top priority today
                </p>
                <p className="max-w-[210px] truncate text-xs font-medium text-white">
                  {topAction ? topAction.action : 'Reorder critical stock'}
                </p>
              </div>
              {topAction && (
                <span className="rounded bg-[#C8E37E]/15 px-2 py-0.5 text-xs font-semibold tabular-nums text-[#C8E37E]">
                  {formatINR(topAction.impactInr)}
                </span>
              )}
            </div>
          </div>

          {/* Main 3D Perspective Dashboard Card */}
          <div
            className="glass-panel relative z-10 rounded-2xl p-4 transition-transform duration-300 ease-out sm:p-5"
            style={{
              transform: `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            }}
          >
            {/* Window Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#B3262F]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#D98A1A]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#2E7D5B]" />
                <span className="ml-2 text-xs font-medium text-white/75">
                  OverDesk Command Center
                </span>
              </div>
              <span className="rounded-full border border-[#C8E37E]/35 bg-[#C8E37E]/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#C8E37E]">
                Sample Data Preview
              </span>
            </div>

            {/* 6-Panel Bento Grid inside Floating 3D Preview */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* 1. Business Overview Card */}
              <div className="rounded-xl border border-white/10 bg-black/30 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-white/60">
                    Business Overview
                  </span>
                  <span className="text-[11px] font-semibold text-[#C8E37E]">
                    Health {analysis.healthScore ?? 0}/100
                  </span>
                </div>
                <p className="font-display mt-2 text-xl font-bold tabular-nums text-white">
                  {formatINR(analysis.totalMoneyAtStake)}
                </p>
                <p className="text-[11px] text-white/65">
                  Total rupee exposure identified across modules
                </p>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full bg-[#C8E37E]"
                    style={{ width: `${analysis.healthScore ?? 60}%` }}
                  />
                </div>
              </div>

              {/* 2. Revenue & Spending Graph */}
              <div className="rounded-xl border border-white/10 bg-black/30 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-white/60">
                    Revenue vs Spending
                  </span>
                  <span className="text-[11px] text-[#66CA9D]">30d pulse</span>
                </div>
                <div className="mt-3 flex h-14 items-end gap-2" aria-hidden="true">
                  {[62, 74, 68, 86, 80, 94].map((h, i) => (
                    <div key={h} className="flex flex-1 items-end gap-0.5">
                      <div
                        className="w-1/2 rounded-t bg-[#C8E37E]/85"
                        style={{ height: `${h}%` }}
                      />
                      <div
                        className="w-1/2 rounded-t bg-[#2E7D5B]"
                        style={{ height: `${Math.max(30, h - 18 - (i % 2) * 8)}%` }}
                      />
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex justify-between text-[10px] text-white/55">
                  <span>Last 30d spend: {formatINR(analysis.expenses.last30DaysTotal)}</span>
                  <span>+14% net</span>
                </div>
              </div>

              {/* 3. Employee Productivity Statistics */}
              <div className="rounded-xl border border-white/10 bg-black/30 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-white/60">
                    Employee Productivity
                  </span>
                  <span className="text-[11px] font-semibold text-[#C8E37E]">
                    {labour.kpis.attendanceRatePct}% attendance
                  </span>
                </div>
                <div className="mt-2.5 flex items-baseline justify-between">
                  <span className="font-display text-lg font-bold tabular-nums text-white">
                    {labour.kpis.avgProductivityPct}%
                  </span>
                  <span className="text-[11px] text-white/60">
                    {labour.kpis.totalEmployees} staff · 3 shifts
                  </span>
                </div>
                <div className="mt-2 flex h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <div className="bg-[#2E7D5B]" style={{ width: '46.25%' }} title="Morning 46.3%" />
                  <div className="bg-[#839F14]" style={{ width: '33.75%' }} title="Afternoon 33.8%" />
                  <div className="bg-[#C8E37E]" style={{ width: '20%' }} title="Night 20%" />
                </div>
              </div>

              {/* 4. Inventory Status */}
              <div className="rounded-xl border border-white/10 bg-black/30 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-white/60">
                    Inventory Status
                  </span>
                  <span className="text-[11px] font-semibold text-[#F28B92]">
                    {analysis.inventory.stockoutCount} low stock
                  </span>
                </div>
                <ul className="mt-2 space-y-1.5 text-[11px]">
                  {lowStockProducts.map((p) => (
                    <li key={p.product} className="flex items-center justify-between gap-2">
                      <span className="truncate text-white/85">{p.product}</span>
                      <span className="shrink-0 font-semibold tabular-nums text-[#F28B92]">
                        {p.daysOfStock.toFixed(1)}d left
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* 5. Customer Activity */}
              <div className="rounded-xl border border-white/10 bg-black/30 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-white/60">
                    Customer Activity
                  </span>
                  <span className="text-[11px] text-[#F2BE5C]">
                    {analysis.customers.atRiskCount + analysis.customers.lostCount} flagged
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="font-display text-lg font-bold tabular-nums text-white">
                    {formatINR(analysis.customers.totalRevenueAtRisk)}
                  </span>
                  <span className="text-[11px] text-white/60">
                    {analysis.customers.loyalCount} loyal
                  </span>
                </div>
                <p className="mt-1 text-[10px] text-white/55">
                  RFM segmentation across {analysis.customers.customers.length} accounts
                </p>
              </div>

              {/* 6. Spreadsheet Upload Preview */}
              <div className="rounded-xl border border-dashed border-[#C8E37E]/35 bg-[#17382B]/40 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#C8E37E]">
                    Spreadsheet Upload
                  </span>
                  <button
                    type="button"
                    onClick={onOpenDataTab}
                    className="cursor-pointer text-[10px] font-semibold text-white underline underline-offset-2 hover:text-[#C8E37E]"
                  >
                    Upload CSV
                  </button>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {['inventory.csv', 'customers.csv', 'workload.csv', 'expenses.csv'].map(
                    (f) => (
                      <span
                        key={f}
                        className="rounded border border-white/15 bg-black/35 px-2 py-0.5 font-mono text-[10px] text-white/85"
                      >
                        {f}
                      </span>
                    )
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Floating Satellite Card 2: Bottom-Left Wage & Shift Pulse */}
          <div className="float-slow pointer-events-none relative z-20 -mt-3 ml-2 inline-flex items-center gap-3 rounded-xl px-4 py-2.5 glass-chip">
            <div className="h-2.5 w-2.5 rounded-full bg-[#66CA9D]" />
            <span className="text-xs font-medium text-white">
              3D Labour Analytics:{' '}
              <strong className="text-[#C8E37E]">
                {formatINR(labour.kpis.totalLabourCostInr)}
              </strong>{' '}
              monthly wage split
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
