import { describe, expect, it } from 'vitest';
import { analyzeCustomers } from '@/lib/customers';
import type { CustomerRow } from '@/lib/types';

describe('customer risk and RFM analysis', () => {
  it('handles empty customer array safely', () => {
    const res = analyzeCustomers([]);
    expect(res.loaded).toBe(false);
    expect(res.customers).toHaveLength(0);
    expect(res.totalRevenueAtRisk).toBe(0);
  });

  it('calculates exact risk score, segment, revenue at risk, and main reason', () => {
    const rows: CustomerRow[] = [
      {
        customer_id: 'C1',
        customer_name: 'Aarav',
        days_since_last_purchase: 180, // 0.4 * 1 = 0.40
        orders: 0, // 0.25 * 1 = 0.25
        total_spend: 50000, // 0.15 * 0 = 0
        complaints: 3, // 0.20 * 1 = 0.20 => total 85
        favorite_product: 'Rice',
      },
      {
        customer_id: 'C2',
        customer_name: 'Meera',
        days_since_last_purchase: 10,
        orders: 20,
        total_spend: 60000,
        complaints: 0,
        favorite_product: 'Dal',
      },
    ];
    const res = analyzeCustomers(rows);
    const c1 = res.customers.find((c) => c.customer_id === 'C1')!;
    const c2 = res.customers.find((c) => c.customer_id === 'C2')!;

    expect(c1.riskScore).toBeCloseTo(85, 5);
    expect(c1.segment).toBe('Likely lost');
    expect(c1.revenueAtRisk).toBeCloseTo(50000 * 0.85, 5);
    expect(c1.mainReason).toContain('180 days');

    expect(c2.riskScore).toBeCloseTo(2.222, 2);
    expect(c2.segment).toBe('Loyal');
    expect(c2.revenueAtRisk).toBe(0);
  });

  it('assigns RFM quartiles and maps Champions vs Dormant', () => {
    const rows: CustomerRow[] = [
      {
        customer_id: 'C-CHAMP',
        customer_name: 'Champ',
        days_since_last_purchase: 2,
        orders: 30,
        total_spend: 90000,
        complaints: 0,
        favorite_product: 'Rice',
      },
      {
        customer_id: 'C-MID1',
        customer_name: 'Mid1',
        days_since_last_purchase: 30,
        orders: 12,
        total_spend: 35000,
        complaints: 0,
        favorite_product: 'Rice',
      },
      {
        customer_id: 'C-MID2',
        customer_name: 'Mid2',
        days_since_last_purchase: 60,
        orders: 8,
        total_spend: 20000,
        complaints: 1,
        favorite_product: 'Dal',
      },
      {
        customer_id: 'C-DORM',
        customer_name: 'Dorm',
        days_since_last_purchase: 170,
        orders: 1,
        total_spend: 4000,
        complaints: 2,
        favorite_product: 'Oil',
      },
    ];
    const res = analyzeCustomers(rows);
    const champ = res.customers.find((c) => c.customer_id === 'C-CHAMP')!;
    const dorm = res.customers.find((c) => c.customer_id === 'C-DORM')!;
    expect(champ.rfmGroup).toBe('Champions');
    expect(dorm.rfmGroup).toBe('Dormant');
  });
});
