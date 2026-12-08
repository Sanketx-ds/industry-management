import { DEFAULT_THRESHOLDS } from '@/config/brand';
import { clamp } from '@/lib/format';
import type {
  AnalysisThresholds,
  WorkloadAnalysis,
  WorkloadEmployeeMetric,
  WorkloadRebalanceSuggestion,
  WorkloadRow,
  WorkloadStatus,
} from '@/lib/types';

export function analyzeWorkload(
  rows: WorkloadRow[],
  thresholds: AnalysisThresholds = DEFAULT_THRESHOLDS
): WorkloadAnalysis {
  if (rows.length === 0) {
    return {
      loaded: false,
      employees: [],
      overloadedCount: 0,
      underusedCount: 0,
      balancedCount: 0,
      totalOvertimeCost: 0,
      rebalanceSuggestions: [],
      moduleRisk: 0,
    };
  }

  const employees: WorkloadEmployeeMetric[] = rows.map((row) => {
    const capacity = Math.max(0, row.capacity_hours);
    const hours = Math.max(0, row.hours_logged);
    const overtime = Math.max(0, row.overtime_hours);
    const rate = Math.max(0, row.hourly_rate_inr);

    const loadPct = capacity > 0 ? (hours / capacity) * 100 : 0;
    const status: WorkloadStatus =
      loadPct > thresholds.overloadPct
        ? 'Overloaded'
        : loadPct < thresholds.underusePct
          ? 'Underused'
          : 'Balanced';

    const overtimeCost = overtime * rate * 1.5;

    let reason = `At ${Math.round(loadPct)}% capacity (${hours}h / ${capacity}h)`;
    if (status === 'Overloaded') {
      reason = `Logged ${hours}h against ${capacity}h capacity (${Math.round(loadPct)}% load, ${overtime}h overtime)`;
    } else if (status === 'Underused') {
      reason = `Only ${hours}h logged out of ${capacity}h capacity (${Math.round(loadPct)}% load, ${Math.max(0, capacity - hours).toFixed(0)}h spare)`;
    }

    return {
      ...row,
      loadPct,
      status,
      overtimeCost,
      reason,
    };
  });

  employees.sort((a, b) => b.loadPct - a.loadPct);

  const overloaded = employees.filter((e) => e.status === 'Overloaded');
  const underused = [...employees.filter((e) => e.status === 'Underused')].sort(
    (a, b) => a.loadPct - b.loadPct
  );
  const balancedCount = employees.filter((e) => e.status === 'Balanced').length;
  const totalOvertimeCost = employees.reduce((s, e) => s + e.overtimeCost, 0);

  const rebalanceSuggestions: WorkloadRebalanceSuggestion[] = [];
  if (overloaded.length > 0 && underused.length > 0) {
    const remainingSpare = new Map<string, number>();
    for (const u of underused) {
      remainingSpare.set(
        u.employee,
        Math.max(0, u.capacity_hours * 0.85 - u.hours_logged)
      );
    }

    for (const heavy of overloaded) {
      const target = [...underused].sort(
        (a, b) =>
          (remainingSpare.get(b.employee) ?? 0) -
          (remainingSpare.get(a.employee) ?? 0)
      )[0];

      if (!target) continue;
      const spare = remainingSpare.get(target.employee) ?? 0;
      const excessHours = Math.max(1, heavy.hours_logged - heavy.capacity_hours);
      const hoursPerTask =
        heavy.tasks_assigned > 0
          ? heavy.hours_logged / heavy.tasks_assigned
          : 4;
      const desiredTasks = Math.max(1, Math.round(excessHours / Math.max(1, hoursPerTask)));
      const maxAffordableTasks = Math.max(
        1,
        Math.floor(Math.max(hoursPerTask, spare) / Math.max(1, hoursPerTask))
      );
      const tasksToMove = Math.min(
        Math.max(1, heavy.tasks_assigned - 1),
        desiredTasks,
        maxAffordableTasks
      );
      const estimatedHoursSaved = Number((tasksToMove * hoursPerTask).toFixed(1));
      remainingSpare.set(
        target.employee,
        Math.max(0, spare - estimatedHoursSaved)
      );

      rebalanceSuggestions.push({
        fromEmployee: heavy.employee,
        toEmployee: target.employee,
        tasksToMove,
        estimatedHoursSaved,
        reason: `${heavy.employee} is at ${Math.round(heavy.loadPct)}% load while ${target.employee} is at ${Math.round(target.loadPct)}% load.`,
      });
    }
  }

  const count = Math.max(1, employees.length);
  const imbalanceShare =
    ((overloaded.length * 1.5 + underused.length * 0.7) / count) * 55;
  const avgOverloadExcess =
    overloaded.length > 0
      ? overloaded.reduce((s, e) => s + (e.loadPct - 100), 0) / overloaded.length
      : 0;
  const moduleRisk = clamp(
    Math.round(imbalanceShare + avgOverloadExcess * 0.6),
    0,
    100
  );

  return {
    loaded: true,
    employees,
    overloadedCount: overloaded.length,
    underusedCount: underused.length,
    balancedCount,
    totalOvertimeCost,
    rebalanceSuggestions,
    moduleRisk,
  };
}
