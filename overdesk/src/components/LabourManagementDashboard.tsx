'use client';

import React, { useMemo, useState } from 'react';
import type Highcharts from 'highcharts';
import { AnimatedCounter } from '@/components/AnimatedCounter';
import { HighchartsBox } from '@/components/HighchartsBox';
import { escapeHtml, formatINR } from '@/lib/format';
import { getLabourDashboardData, type ShiftFilter } from '@/lib/labourData';
import { usePrefersDark } from '@/lib/usePrefersDark';

const SHIFT_FILTERS: ShiftFilter[] = ['All', 'Morning', 'Afternoon', 'Night'];

export function LabourManagementDashboard() {
  const [shiftFilter, setShiftFilter] = useState<ShiftFilter>('All');
  const isDark = usePrefersDark();

  const data = useMemo(() => getLabourDashboardData(shiftFilter), [shiftFilter]);

  const theme = useMemo(
    () => ({
      ink: isDark ? '#EBF3EE' : '#17382B',
      muted: isDark ? '#98AAA0' : '#5E6B63',
      grid: isDark ? '#26352E' : '#E7E2D4',
      tooltipBg: isDark ? '#0E1512' : '#FFFFFF',
      tooltipBorder: isDark ? '#35493F' : '#DDD8CA',
      primary: '#17382B',
      emerald: '#2E7D5B',
      olive: '#5B6E19',
      lime: '#C8E37E',
      amber: '#D98A1A',
      crimson: '#B3262F',
      slateTeal: '#3E6B62',
    }),
    [isDark]
  );

  // 1. Workforce Distribution – Interactive 3D Pie Chart
  const workforcePieOptions = useMemo<Highcharts.Options>(
    () => ({
      chart: {
        type: 'pie',
        options3d: {
          enabled: true,
          alpha: 44,
          beta: 0,
        },
      },
      title: { text: undefined },
      tooltip: {
        backgroundColor: theme.tooltipBg,
        borderColor: theme.tooltipBorder,
        style: { color: theme.ink, fontSize: '12px' },
        useHTML: true,
        formatter: function () {
          const pt = this as unknown as {
            name: string;
            y: number;
            percentage: number;
            options: { hoursLabel?: string; attendance?: number };
          };
          return `<div style="padding:2px 4px">
            <div style="font-weight:700;margin-bottom:4px">${escapeHtml(pt.name)} Shift</div>
            <div>Employees: <strong>${pt.y}</strong> (${pt.percentage.toFixed(1)}%)</div>
            <div style="opacity:0.8;margin-top:2px">Hours: ${escapeHtml(pt.options.hoursLabel ?? '')} · Attendance: ${pt.options.attendance ?? 0}%</div>
          </div>`;
        },
      },
      legend: {
        enabled: true,
        itemStyle: { color: theme.ink, fontWeight: '500', fontSize: '12px' },
        itemHoverStyle: { color: theme.emerald },
      },
      plotOptions: {
        pie: {
          allowPointSelect: true,
          cursor: 'pointer',
          depth: 38,
          slicedOffset: 12,
          showInLegend: true,
          dataLabels: {
            enabled: true,
            format: '{point.name}: {point.percentage:.1f}%',
            style: {
              color: theme.ink,
              fontSize: '11px',
              fontWeight: '600',
              textOutline: 'none',
            },
          },
        },
      },
      series: [
        {
          type: 'pie',
          name: 'Workforce',
          data: data.shiftDistribution.map((s, idx) => ({
            name: s.shift,
            y: s.employees,
            sliced: shiftFilter === s.shift || (shiftFilter === 'All' && idx === 0),
            color:
              s.shift === 'Morning'
                ? '#2E7D5B'
                : s.shift === 'Afternoon'
                  ? '#839F14'
                  : '#17382B',
            hoursLabel: s.hoursLabel,
            attendance: s.attendanceRate,
          })),
        },
      ],
    }),
    [data.shiftDistribution, shiftFilter, theme]
  );

  // 2. Employee Productivity – Bar Graph
  const deptBarOptions = useMemo<Highcharts.Options>(
    () => ({
      chart: {
        type: 'column',
      },
      title: { text: undefined },
      xAxis: {
        categories: data.departmentProductivity.map((d) => d.department),
        labels: { style: { color: theme.ink, fontSize: '12px', fontWeight: '600' } },
        lineColor: theme.grid,
      },
      yAxis: {
        min: 60,
        max: 100,
        title: {
          text: 'Productivity (%)',
          style: { color: theme.muted, fontSize: '11px' },
        },
        labels: {
          format: '{value}%',
          style: { color: theme.muted, fontSize: '11px' },
        },
        gridLineColor: theme.grid,
      },
      legend: {
        enabled: true,
        itemStyle: { color: theme.ink, fontWeight: '500', fontSize: '12px' },
      },
      tooltip: {
        shared: true,
        backgroundColor: theme.tooltipBg,
        borderColor: theme.tooltipBorder,
        style: { color: theme.ink, fontSize: '12px' },
        valueSuffix: '%',
      },
      plotOptions: {
        column: {
          borderWidth: 0,
          borderRadius: 2,
          dataLabels: {
            enabled: true,
            format: '{y:.1f}%',
            style: {
              color: theme.ink,
              fontSize: '11px',
              fontWeight: '700',
              textOutline: 'none',
            },
          },
        },
      },
      series: [
        {
          type: 'column',
          name: 'Actual Productivity',
          color: '#2E7D5B',
          data: data.departmentProductivity.map((d) => ({
            y: d.productivityPct,
            color:
              d.productivityPct >= d.targetPct ? '#2E7D5B' : '#D98A1A',
          })),
        },
        {
          type: 'line',
          name: 'Target Benchmark',
          color: theme.crimson,
          dashStyle: 'Dash',
          marker: { enabled: true, radius: 4 },
          data: data.departmentProductivity.map((d) => d.targetPct),
          dataLabels: { enabled: false },
        },
      ],
    }),
    [data.departmentProductivity, theme]
  );

  // 3. Labour Cost Analysis – 3D Donut Chart
  const costDonutOptions = useMemo<Highcharts.Options>(
    () => ({
      chart: {
        type: 'pie',
        options3d: {
          enabled: true,
          alpha: 42,
          beta: 0,
        },
      },
      title: { text: undefined },
      tooltip: {
        backgroundColor: theme.tooltipBg,
        borderColor: theme.tooltipBorder,
        style: { color: theme.ink, fontSize: '12px' },
        useHTML: true,
        formatter: function () {
          const pt = this as unknown as {
            name: string;
            y: number;
            percentage: number;
            options: { note?: string };
          };
          return `<div style="padding:2px 4px">
            <div style="font-weight:700;margin-bottom:4px">${escapeHtml(pt.name)}</div>
            <div>Amount: <strong>${escapeHtml(formatINR(pt.y))}</strong> (${pt.percentage.toFixed(1)}%)</div>
            <div style="opacity:0.8;margin-top:2px;max-width:220px;white-space:normal">${escapeHtml(pt.options.note ?? '')}</div>
          </div>`;
        },
      },
      legend: {
        enabled: true,
        itemStyle: { color: theme.ink, fontWeight: '500', fontSize: '12px' },
        itemHoverStyle: { color: theme.emerald },
      },
      plotOptions: {
        pie: {
          innerSize: '48%',
          depth: 36,
          allowPointSelect: true,
          cursor: 'pointer',
          showInLegend: true,
          dataLabels: {
            enabled: true,
            format: '{point.name}: {point.percentage:.1f}%',
            style: {
              color: theme.ink,
              fontSize: '11px',
              fontWeight: '600',
              textOutline: 'none',
            },
          },
        },
      },
      series: [
        {
          type: 'pie',
          name: 'Labour Cost',
          data: data.labourCostBreakdown.map((c) => ({
            name: c.category,
            y: c.amountInr,
            note: c.note,
            color:
              c.category === 'Salaries'
                ? '#17382B'
                : c.category === 'Overtime'
                  ? '#B3262F'
                  : c.category === 'Bonuses'
                    ? '#839F14'
                    : '#C8E37E',
          })),
        },
      ],
    }),
    [data.labourCostBreakdown, theme]
  );

  // 4. Monthly Productivity – Line Graph
  const monthlyLineOptions = useMemo<Highcharts.Options>(
    () => ({
      chart: {
        type: 'areaspline',
      },
      title: { text: undefined },
      xAxis: {
        categories: data.monthlyProductivity.map((m) => m.month),
        labels: { style: { color: theme.ink, fontSize: '11px', fontWeight: '500' } },
        lineColor: theme.grid,
      },
      yAxis: {
        min: 74,
        max: 96,
        title: {
          text: 'Productivity (%)',
          style: { color: theme.muted, fontSize: '11px' },
        },
        labels: {
          format: '{value}%',
          style: { color: theme.muted, fontSize: '11px' },
        },
        gridLineColor: theme.grid,
      },
      legend: {
        enabled: true,
        itemStyle: { color: theme.ink, fontWeight: '500', fontSize: '12px' },
      },
      tooltip: {
        shared: true,
        backgroundColor: theme.tooltipBg,
        borderColor: theme.tooltipBorder,
        style: { color: theme.ink, fontSize: '12px' },
        useHTML: true,
        formatter: function () {
          const ctx = this as unknown as {
            x: string;
            points?: Array<{
              series: { name: string };
              y: number;
              point: { delta?: number; attendance?: number };
            }>;
          };
          const mainPt = ctx.points?.[0];
          const targetPt = ctx.points?.[1];
          const delta = mainPt?.point?.delta ?? 0;
          const deltaLabel = `${delta >= 0 ? '+' : ''}${delta.toFixed(1)}% vs prior month`;
          return `<div style="padding:2px 4px">
            <div style="font-weight:700;margin-bottom:4px">${escapeHtml(String(ctx.x))}</div>
            <div>Productivity: <strong>${mainPt?.y?.toFixed(1)}%</strong> (${escapeHtml(deltaLabel)})</div>
            <div>Target: ${targetPt?.y?.toFixed(1)}% · Attendance: ${mainPt?.point?.attendance ?? 0}%</div>
          </div>`;
        },
      },
      plotOptions: {
        areaspline: {
          fillColor: isDark
            ? 'rgba(200, 227, 126, 0.14)'
            : 'rgba(46, 125, 91, 0.12)',
          lineWidth: 3,
          marker: {
            enabled: true,
            radius: 4,
            fillColor: '#C8E37E',
            lineWidth: 2,
            lineColor: '#17382B',
          },
        },
      },
      series: [
        {
          type: 'areaspline',
          name: 'Monthly Productivity (%)',
          color: isDark ? '#C8E37E' : '#2E7D5B',
          data: data.monthlyProductivity.map((m) => ({
            y: m.productivityPct,
            delta: m.deltaFromPrevPct,
            attendance: m.attendancePct,
          })),
        },
        {
          type: 'line',
          name: 'Monthly Target (%)',
          color: theme.muted,
          dashStyle: 'ShortDash',
          marker: { enabled: false },
          data: data.monthlyProductivity.map((m) => m.targetPct),
        },
      ],
    }),
    [data.monthlyProductivity, isDark, theme]
  );

  return (
    <div className="space-y-8">
      {/* Header & Demonstration Data Banner */}
      <div className="space-y-4 border-b border-[var(--od-border)] pb-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--od-muted)]">
              Business Management
            </p>
            <h2 className="font-heading mt-1 text-2xl font-semibold text-[var(--od-ink)] sm:text-3xl">
              Labour Management Dashboard
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-[var(--od-muted)]">
              Analyse shift coverage, departmental output, overtime burn, and
              month-over-month workforce productivity across your plant.
            </p>
          </div>

          {/* Interactive Shift Filter */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter dashboard by shift">
            {SHIFT_FILTERS.map((shift) => {
              const active = shiftFilter === shift;
              return (
                <button
                  key={shift}
                  type="button"
                  onClick={() => setShiftFilter(shift)}
                  aria-pressed={active}
                  className={`cursor-pointer border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--od-ink)] ${
                    active
                      ? 'border-[#17382B] bg-[#17382B] text-[#C8E37E]'
                      : 'border-[var(--od-border)] bg-[var(--od-surface)] text-[var(--od-ink)] hover:bg-[var(--od-surface-alt)]'
                  }`}
                >
                  {shift === 'All' ? 'All Shifts' : `${shift} Shift`}
                </button>
              );
            })}
          </div>
        </div>

        <div
          role="note"
          className="border-l-4 border-[var(--od-warning)] bg-[var(--od-warning-bg)] px-4 py-2.5 text-xs font-medium text-[var(--od-text)]"
        >
          {data.demonstrationNotice}
        </div>
      </div>

      {/* 5. Key Performance Indicators (KPI Strip) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="saas-card-3d rounded-xl border border-[var(--od-border)] border-l-4 border-l-[#17382B] bg-[var(--od-surface)] p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--od-muted)]">
            Total Employees
          </p>
          <p className="font-display mt-2 text-3xl font-bold tabular-nums text-[var(--od-ink)]">
            <AnimatedCounter target={data.kpis.totalEmployees} />
          </p>
          <p className="mt-1.5 text-xs text-[var(--od-muted)]">
            {shiftFilter === 'All'
              ? 'Across Morning, Afternoon & Night shifts'
              : `Assigned to ${shiftFilter} shift`}
          </p>
        </div>

        <div className="saas-card-3d rounded-xl border border-[var(--od-border)] border-l-4 border-l-[var(--od-ok)] bg-[var(--od-surface)] p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--od-muted)]">
            Attendance Rate
          </p>
          <p className="font-display mt-2 text-3xl font-bold tabular-nums text-[var(--od-ink)]">
            <AnimatedCounter
              target={data.kpis.attendanceRatePct}
              decimals={1}
              suffix="%"
            />
          </p>
          <p className="mt-1.5 text-xs font-medium text-[var(--od-ok)]">
            +1.2% vs prior 30 days
          </p>
        </div>

        <div className="saas-card-3d rounded-xl border border-[var(--od-border)] border-l-4 border-l-[#839F14] bg-[var(--od-surface)] p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--od-muted)]">
            Average Productivity
          </p>
          <p className="font-display mt-2 text-3xl font-bold tabular-nums text-[var(--od-ink)]">
            <AnimatedCounter
              target={data.kpis.avgProductivityPct}
              decimals={1}
              suffix="%"
            />
          </p>
          <p className="mt-1.5 text-xs text-[var(--od-muted)]">
            Benchmark target: 85.0%
          </p>
        </div>

        <div className="saas-card-3d rounded-xl border border-[var(--od-border)] border-l-4 border-l-[var(--od-critical)] bg-[var(--od-surface)] p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--od-muted)]">
            Total Labour Cost
          </p>
          <p className="font-display mt-2 text-3xl font-bold tabular-nums text-[var(--od-ink)]">
            <AnimatedCounter
              target={data.kpis.totalLabourCostInr}
              prefix="₹"
              formatIndian
            />
          </p>
          <p className="mt-1.5 text-xs tabular-nums text-[var(--od-muted)]">
            Avg {formatINR(data.kpis.costPerEmployeeInr)} / employee
          </p>
        </div>
      </div>

      {/* Charts Grid: Row 1 (3D Pie + Bar Graph) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="saas-card-3d rounded-xl border border-[var(--od-border)] bg-[var(--od-surface)] p-5 lg:col-span-6">
          <div className="border-b border-[var(--od-border)] pb-3">
            <h3 className="font-display text-lg font-bold text-[var(--od-ink)]">
              Workforce Distribution by Shift (3D)
            </h3>
            <p className="mt-0.5 text-xs text-[var(--od-muted)]">
              Hover or click a slice to inspect shift headcount and attendance.
            </p>
          </div>
          <div className="mt-3">
            <HighchartsBox
              options={workforcePieOptions}
              height={340}
              ariaLabel="Interactive 3D pie chart of workforce distribution across Morning, Afternoon, and Night shifts"
            />
          </div>
        </div>

        <div className="saas-card-3d rounded-xl border border-[var(--od-border)] bg-[var(--od-surface)] p-5 lg:col-span-6">
          <div className="border-b border-[var(--od-border)] pb-3">
            <h3 className="font-display text-lg font-bold text-[var(--od-ink)]">
              Department Employee Productivity
            </h3>
            <p className="mt-0.5 text-xs text-[var(--od-muted)]">
              Actual efficiency vs benchmark target across 4 core departments.
            </p>
          </div>
          <div className="mt-3">
            <HighchartsBox
              options={deptBarOptions}
              height={340}
              ariaLabel="Bar graph comparing productivity across Production, Packaging, Quality Control, and Maintenance"
            />
          </div>
        </div>
      </div>

      {/* Charts Grid: Row 2 (3D Donut + Monthly Line Graph) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="saas-card-3d rounded-xl border border-[var(--od-border)] bg-[var(--od-surface)] p-5 lg:col-span-5">
          <div className="border-b border-[var(--od-border)] pb-3">
            <h3 className="font-display text-lg font-bold text-[var(--od-ink)]">
              Labour Cost Analysis (3D Donut)
            </h3>
            <p className="mt-0.5 text-xs text-[var(--od-muted)]">
              Monthly wage split across Salaries, Overtime, Bonuses, and Other Expenses.
            </p>
          </div>
          <div className="mt-3">
            <HighchartsBox
              options={costDonutOptions}
              height={340}
              ariaLabel="Interactive 3D donut chart breaking down labour expenses into Salaries, Overtime, Bonuses, and Other Expenses"
            />
          </div>
        </div>

        <div className="saas-card-3d rounded-xl border border-[var(--od-border)] bg-[var(--od-surface)] p-5 lg:col-span-7">
          <div className="border-b border-[var(--od-border)] pb-3">
            <h3 className="font-display text-lg font-bold text-[var(--od-ink)]">
              Monthly Workforce Productivity Trend
            </h3>
            <p className="mt-0.5 text-xs text-[var(--od-muted)]">
              12-month output trajectory highlighting seasonal dips and peak efficiency months.
            </p>
          </div>
          <div className="mt-3">
            <HighchartsBox
              options={monthlyLineOptions}
              height={340}
              ariaLabel="Line graph showing monthly workforce productivity trends over 12 months"
            />
          </div>
        </div>
      </div>

      {/* Detailed Department & Cost Table */}
      <div className="border border-[var(--od-border)] bg-[var(--od-surface)]">
        <div className="border-b border-[var(--od-border)] px-5 py-4">
          <h3 className="font-heading text-lg font-semibold text-[var(--od-ink)]">
            Department Shift & Output Breakdown
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--od-border)] bg-[var(--od-page)] text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--od-muted)]">
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3 text-right">Headcount</th>
                <th className="px-4 py-3 text-right">Productivity</th>
                <th className="px-4 py-3 text-right">Target</th>
                <th className="px-4 py-3 text-right">Overtime hrs</th>
                <th className="px-4 py-3">Unit metric</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--od-border)]">
              {data.departmentProductivity.map((dept) => {
                const meetsTarget = dept.productivityPct >= dept.targetPct;
                return (
                  <tr
                    key={dept.department}
                    className={
                      meetsTarget
                        ? 'border-l-4 border-l-[var(--od-ok)]'
                        : 'border-l-4 border-l-[var(--od-warning)]'
                    }
                  >
                    <td className="px-4 py-3 font-medium text-[var(--od-ink)]">
                      {dept.department}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {dept.employees}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-[var(--od-ink)]">
                      {dept.productivityPct.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-[var(--od-muted)]">
                      {dept.targetPct}%
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {dept.overtimeHours}h
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--od-muted)]">
                      {dept.unitOutputLabel}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] ${
                          meetsTarget
                            ? 'bg-[var(--od-ok-bg)] text-[var(--od-ok)]'
                            : 'bg-[var(--od-warning-bg)] text-[var(--od-warning)]'
                        }`}
                      >
                        {meetsTarget ? 'On target' : 'Below target'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
