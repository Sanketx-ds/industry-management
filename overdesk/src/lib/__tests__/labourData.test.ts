import { describe, expect, it } from 'vitest';
import { getLabourDashboardData } from '@/lib/labourData';

describe('labour management dashboard data', () => {
  it('computes consistent shift headcounts, percentages, and labour costs for All shifts', () => {
    const data = getLabourDashboardData('All');
    expect(data.isDemonstrationData).toBe(true);
    expect(data.kpis.totalEmployees).toBe(160);
    expect(data.kpis.totalLabourCostInr).toBe(4280000);

    const shiftHeadcountSum = data.shiftDistribution.reduce(
      (s, item) => s + item.employees,
      0
    );
    const shiftPctSum = data.shiftDistribution.reduce(
      (s, item) => s + item.percentage,
      0
    );
    expect(shiftHeadcountSum).toBe(160);
    expect(shiftPctSum).toBeCloseTo(100, 1);

    const costSum = data.labourCostBreakdown.reduce(
      (s, c) => s + c.amountInr,
      0
    );
    expect(costSum).toBe(4280000);
    expect(data.departmentProductivity).toHaveLength(4);
    expect(data.monthlyProductivity).toHaveLength(12);
  });

  it('filters KPIs, department productivity, and cost breakdown by shift', () => {
    const morning = getLabourDashboardData('Morning');
    const night = getLabourDashboardData('Night');

    expect(morning.kpis.totalEmployees).toBe(74);
    expect(night.kpis.totalEmployees).toBe(32);
    expect(morning.kpis.attendanceRatePct).toBeGreaterThan(
      night.kpis.attendanceRatePct
    );
    expect(morning.kpis.avgProductivityPct).toBeGreaterThan(
      night.kpis.avgProductivityPct
    );
  });
});
