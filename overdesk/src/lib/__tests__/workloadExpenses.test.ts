import { describe, expect, it } from 'vitest';
import { analyzeExpenses } from '@/lib/expenses';
import { analyzeWorkload } from '@/lib/workload';

describe('workload and expenses analysis', () => {
  it('detects overloaded/underused staff, overtime cost, and rebalance suggestions', () => {
    const res = analyzeWorkload([
      {
        employee: 'Rohan',
        tasks_assigned: 20,
        hours_logged: 52,
        overtime_hours: 12,
        capacity_hours: 40,
        hourly_rate_inr: 400,
      },
      {
        employee: 'Pooja',
        tasks_assigned: 4,
        hours_logged: 16,
        overtime_hours: 0,
        capacity_hours: 40,
        hourly_rate_inr: 300,
      },
    ]);

    expect(res.overloadedCount).toBe(1);
    expect(res.underusedCount).toBe(1);
    // 12 * 400 * 1.5 = 7200
    expect(res.totalOvertimeCost).toBe(7200);
    expect(res.rebalanceSuggestions).toHaveLength(1);
    expect(res.rebalanceSuggestions[0].fromEmployee).toBe('Rohan');
    expect(res.rebalanceSuggestions[0].toEmployee).toBe('Pooja');
    expect(res.rebalanceSuggestions[0].tasksToMove).toBeGreaterThanOrEqual(1);
  });

  it('handles zero capacity_hours without divide by zero', () => {
    const res = analyzeWorkload([
      {
        employee: 'ZeroCap',
        tasks_assigned: 0,
        hours_logged: 10,
        overtime_hours: 0,
        capacity_hours: 0,
        hourly_rate_inr: 300,
      },
    ]);
    expect(res.employees[0].loadPct).toBe(0);
    expect(Number.isFinite(res.moduleRisk)).toBe(true);
  });

  it('detects duplicate expenses, category outliers, weekend round payments, and 30d trends', () => {
    const res = analyzeExpenses([
      // Duplicate pair on weekday (2026-11-25 Wednesday)
      { date: '2026-11-25', vendor: 'Apex', amount: 3000, category: 'Packaging' },
      { date: '2026-11-25', vendor: 'Apex', amount: 3000, category: 'Packaging' },
      // Normal entries in Logistics
      { date: '2026-10-15', vendor: 'Metro', amount: 2500, category: 'Logistics' },
      { date: '2026-10-20', vendor: 'Metro', amount: 2600, category: 'Logistics' },
      { date: '2026-11-18', vendor: 'Metro', amount: 2700, category: 'Logistics' },
      { date: '2026-11-19', vendor: 'Metro', amount: 2550, category: 'Logistics' },
      // Outlier in Logistics
      { date: '2026-11-26', vendor: 'Metro', amount: 45000, category: 'Logistics' },
      // Weekend round payment (2026-11-22 is Sunday)
      { date: '2026-11-22', vendor: 'Print Ads', amount: 10000, category: 'Marketing' },
    ]);

    expect(res.duplicateCount).toBe(1);
    expect(res.outlierCount).toBe(1);
    expect(res.weekendRoundCount).toBe(1);
    expect(res.categoryTrends.length).toBeGreaterThanOrEqual(3);
  });
});
