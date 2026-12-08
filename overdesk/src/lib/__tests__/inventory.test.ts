import { describe, expect, it } from 'vitest';
import { DEFAULT_THRESHOLDS } from '@/config/brand';
import { analyzeInventory, simulateInventoryWhatIf } from '@/lib/inventory';
import type { InventoryRow } from '@/lib/types';

function makeSeries(
  product: string,
  qtys: number[],
  finalStock: number,
  leadTimeDays = 5,
  unitPrice = 200,
  unitCost = 140
): InventoryRow[] {
  const baseMs = Date.UTC(2026, 10, 1);
  return qtys.map((qty, idx) => ({
    date: new Date(baseMs + idx * 86_400_000).toISOString().slice(0, 10),
    product,
    qty_sold: qty,
    stock: idx === qtys.length - 1 ? finalStock : finalStock + 50,
    lead_time_days: leadTimeDays,
    unit_price: unitPrice,
    unit_cost: unitCost,
  }));
}

describe('inventory formulas and edge cases', () => {
  it('handles empty inventory safely', () => {
    const res = analyzeInventory([]);
    expect(res.loaded).toBe(false);
    expect(res.products).toHaveLength(0);
    expect(res.stockoutCount).toBe(0);
    expect(res.moduleRisk).toBe(0);
  });

  it('handles single row and low confidence without divide by zero', () => {
    const res = analyzeInventory(makeSeries('Single Item', [0], 25, 4, 100, 70));
    expect(res.loaded).toBe(true);
    const p = res.products[0];
    expect(p.avgDailyDemand).toBe(0);
    expect(p.demandStdDev).toBe(0);
    expect(p.safetyStock).toBe(0);
    expect(p.daysOfStock).toBe(Number.POSITIVE_INFINITY);
    expect(p.forecastConfidence).toBe('Low');
    expect(p.isStockoutRisk).toBe(false);
    expect(p.stockoutLoss).toBe(0);
  });

  it('computes 7-day MA, safety stock, reorder point, reorder qty, and stockout loss accurately', () => {
    const qtys = [2, 2, 10, 12, 8, 10, 10, 10, 10]; // last 7 = [10,12,8,10,10,10,10] -> mean 10
    const res = analyzeInventory(makeSeries('Rice', qtys, 20, 5, 150, 100));
    const p = res.products[0];
    expect(p.avgDailyDemand).toBeCloseTo(10, 5);
    const last7 = [10, 12, 8, 10, 10, 10, 10];
    const variance = last7.reduce((s, v) => s + (v - 10) ** 2, 0) / 7;
    const expectedStd = Math.sqrt(variance);
    const expectedSafety = 1.5 * expectedStd * Math.sqrt(5);
    expect(p.demandStdDev).toBeCloseTo(expectedStd, 5);
    expect(p.safetyStock).toBeCloseTo(expectedSafety, 5);
    expect(p.reorderPoint).toBeCloseTo(10 * 5 + expectedSafety, 5);
    expect(p.daysOfStock).toBeCloseTo(2, 5);
    expect(p.isStockoutRisk).toBe(true);
    // stockoutLoss = 10 * 150 * (5 - 2) = 4500
    expect(p.stockoutLoss).toBeCloseTo(4500, 5);
    expect(p.reorderQty).toBe(Math.ceil(14 * 10 + expectedSafety - 20));
  });

  it('flags dead stock when zero sales across 30 days', () => {
    const qtys = [...new Array(5).fill(2), ...new Array(30).fill(0)];
    const res = analyzeInventory(makeSeries('Brass Lamp', qtys, 40, 5, 500, 300));
    const p = res.products[0];
    expect(p.isDeadStock).toBe(true);
    expect(p.deadStockValue).toBe(40 * 300);
    expect(p.isOverstock).toBe(false);
    expect(p.forecastConfidence).toBe('High');
  });

  it('flags overstock above 60 days and calculates cash tied', () => {
    const qtys = new Array(20).fill(2); // avg 2/day, medium confidence
    const res = analyzeInventory(makeSeries('Notebooks', qtys, 200, 4, 120, 80));
    const p = res.products[0];
    expect(p.daysOfStock).toBe(100);
    expect(p.isOverstock).toBe(true);
    expect(p.overstockCashTied).toBe((200 - 60 * 2) * 80);
    expect(p.forecastConfidence).toBe('Medium');
  });

  it('computes 14-day trend and flags growth opportunity', () => {
    const qtys = [...new Array(14).fill(5), ...new Array(14).fill(10)];
    // avg = 10, lead = 6 -> 2*lead = 12; stock = 80 -> 8 days (<12 and >=7 minDays)
    const res = analyzeInventory(makeSeries('Tea', qtys, 80, 6, 300, 200));
    const p = res.products[0];
    expect(p.trendPct).toBeCloseTo(100, 5);
    expect(p.isGrowthOpportunity).toBe(true);
  });

  it('assigns ABC classes by cumulative 70/20/10 revenue split', () => {
    const rows = [
      ...makeSeries('TopSKU', new Array(10).fill(10), 50, 4, 70, 40), // rev 7000 (70%)
      ...makeSeries('MidSKU', new Array(10).fill(10), 50, 4, 20, 10), // rev 2000 (20%)
      ...makeSeries('TailSKU', new Array(10).fill(10), 50, 4, 10, 5), // rev 1000 (10%)
    ];
    const res = analyzeInventory(rows);
    const byName = new Map(res.products.map((p) => [p.product, p.abcClass]));
    expect(byName.get('TopSKU')).toBe('A');
    expect(byName.get('MidSKU')).toBe('B');
    expect(byName.get('TailSKU')).toBe('C');
  });

  it('runs what-if simulation under demand and lead-time increases', () => {
    const rows = makeSeries('Dal', new Array(15).fill(10), 75, 5, 160, 120);
    // baseline: 7.5 days >= max(5, 7) -> not stockout
    const sim = simulateInventoryWhatIf(
      rows,
      { demandChangePct: 50, leadTimeDeltaDays: 3, safetyFactor: 2.5 },
      DEFAULT_THRESHOLDS
    );
    expect(sim.before.stockoutCount).toBe(0);
    // after: demand 15/day -> 75/15 = 5 days < lead 8 days -> stockout!
    expect(sim.after.stockoutCount).toBe(1);
    expect(sim.after.stockoutLoss).toBeGreaterThan(0);
    expect(sim.after.reorderValue).toBeGreaterThan(sim.before.reorderValue);
  });
});
