import type {
  CustomerRow,
  ExpenseRow,
  InventoryRow,
  RawDataset,
  WorkloadRow,
} from '@/lib/types';

/**
 * Deterministic Mulberry32 PRNG so sample data is 100% reproducible.
 */
function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isoDaysAgo(anchorUtcMs: number, daysAgo: number): string {
  const d = new Date(anchorUtcMs - daysAgo * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

interface ProductBlueprint {
  product: string;
  baseDemand: number;
  finalStock: number;
  leadTimeDays: number;
  unitPrice: number;
  unitCost: number;
  pattern: 'stockout' | 'dead' | 'overstock' | 'growing' | 'steady';
}

const PRODUCT_BLUEPRINTS: ProductBlueprint[] = [
  {
    product: 'Basmati Rice',
    baseDemand: 18,
    finalStock: 34, // ~1.9 days of stock < 6d lead time -> Critical stockout
    leadTimeDays: 6,
    unitPrice: 145,
    unitCost: 112,
    pattern: 'stockout',
  },
  {
    product: 'Toor Dal',
    baseDemand: 15,
    finalStock: 42, // ~2.8 days of stock < 5d lead time -> Critical stockout
    leadTimeDays: 5,
    unitPrice: 168,
    unitCost: 130,
    pattern: 'stockout',
  },
  {
    product: 'Sunflower Oil',
    baseDemand: 14,
    finalStock: 38, // ~2.7 days of stock < 7d lead time -> Critical stockout
    leadTimeDays: 7,
    unitPrice: 175,
    unitCost: 142,
    pattern: 'stockout',
  },
  {
    product: 'Tea Powder',
    baseDemand: 8,
    finalStock: 82, // Growing > +20% and ~7.5 days < 2*6=12d -> Growth opportunity
    leadTimeDays: 6,
    unitPrice: 320,
    unitCost: 235,
    pattern: 'growing',
  },
  {
    product: 'Brass Lamp',
    baseDemand: 0,
    finalStock: 46, // 0 sales in last 35+ days -> Dead stock
    leadTimeDays: 10,
    unitPrice: 890,
    unitCost: 560,
    pattern: 'dead',
  },
  {
    product: 'Gift Hamper',
    baseDemand: 0,
    finalStock: 34, // 0 sales in last 35+ days -> Dead stock
    leadTimeDays: 8,
    unitPrice: 1250,
    unitCost: 820,
    pattern: 'dead',
  },
  {
    product: 'Notebook Pack',
    baseDemand: 4,
    finalStock: 440, // ~110 days of stock > 60d -> Overstock
    leadTimeDays: 5,
    unitPrice: 240,
    unitCost: 155,
    pattern: 'overstock',
  },
  {
    product: 'Jaggery Block',
    baseDemand: 10,
    finalStock: 185,
    leadTimeDays: 5,
    unitPrice: 95,
    unitCost: 68,
    pattern: 'steady',
  },
  {
    product: 'Mustard Seeds',
    baseDemand: 7,
    finalStock: 140,
    leadTimeDays: 4,
    unitPrice: 110,
    unitCost: 78,
    pattern: 'steady',
  },
  {
    product: 'Filter Coffee',
    baseDemand: 9,
    finalStock: 175,
    leadTimeDays: 6,
    unitPrice: 280,
    unitCost: 198,
    pattern: 'steady',
  },
];

const FIRST_NAMES = [
  'Aarav', 'Vivaan', 'Aditya', 'Rohan', 'Karthik', 'Arjun', 'Siddharth', 'Pranav',
  'Ananya', 'Diya', 'Kavya', 'Meera', 'Priya', 'Neha', 'Sneha', 'Pooja',
  'Rajesh', 'Suresh', 'Mahesh', 'Ramesh', 'Vikram', 'Nikhil', 'Gaurav', 'Deepak',
  'Lakshmi', 'Shruti', 'Swati', 'Divya', 'Harish', 'Manoj', 'Ashwin', 'Kiran',
  'Varun', 'Tarun', 'Nandini', 'Radha', 'Rekha', 'Sunita', 'Amit', 'Sumit',
];

const LAST_NAMES = [
  'Sharma', 'Patel', 'Kulkarni', 'Reddy', 'Nair', 'Iyer', 'Verma', 'Gupta',
  'Joshi', 'Deshmukh', 'Mehta', 'Agarwal', 'Bhat', 'Rao', 'Menon', 'Sinha',
  'Choudhary', 'Kaur', 'Pillai', 'Bansal', 'Trivedi', 'Saxena', 'Malhotra', 'Kapoor',
];

export function generateSampleDataset(): RawDataset {
  const rng = createRng(20261208);
  // 2026-12-06 is Sunday UTC (anchor for deterministic dates & weekend checks)
  const anchorUtcMs = Date.UTC(2026, 11, 6);

  // 1. Inventory: 10 products x 60 days = 600 rows
  const inventory: InventoryRow[] = [];
  for (const bp of PRODUCT_BLUEPRINTS) {
    const dailyQtys: number[] = [];
    for (let dayIdx = 0; dayIdx < 60; dayIdx++) {
      // dayIdx 0 = 59 days ago, dayIdx 59 = today (0 days ago)
      let qty = 0;
      if (bp.pattern === 'dead') {
        qty = dayIdx < 16 ? (rng() < 0.25 ? 1 : 0) : 0;
      } else if (bp.pattern === 'growing') {
        // Last 14 days (46..59) ~12/day vs prev 14 days (32..45) ~7/day (+70%)
        const target = dayIdx >= 46 ? 12 : 7;
        qty = Math.max(4, Math.round(target + (rng() - 0.5) * 4));
      } else {
        const jitter = (rng() - 0.5) * Math.max(2, bp.baseDemand * 0.35);
        qty = Math.max(1, Math.round(bp.baseDemand + jitter));
      }
      dailyQtys.push(qty);
    }

    // Backfill stock timeline ending at bp.finalStock
    const stocks: number[] = new Array(60).fill(bp.finalStock);
    for (let dayIdx = 58; dayIdx >= 0; dayIdx--) {
      const nextStock = stocks[dayIdx + 1] + dailyQtys[dayIdx + 1];
      stocks[dayIdx] = Math.min(nextStock, bp.finalStock + 260);
    }

    for (let dayIdx = 0; dayIdx < 60; dayIdx++) {
      inventory.push({
        date: isoDaysAgo(anchorUtcMs, 59 - dayIdx),
        product: bp.product,
        qty_sold: dailyQtys[dayIdx],
        stock: stocks[dayIdx],
        lead_time_days: bp.leadTimeDays,
        unit_price: bp.unitPrice,
        unit_cost: bp.unitCost,
      });
    }
  }

  // 2. Customers: 80 customers (~15% at-risk = 12, ~5% lost = 4, 64 loyal; 6+ at-risk on stockout products)
  const customers: CustomerRow[] = [];
  const stockoutProducts = ['Basmati Rice', 'Toor Dal', 'Sunflower Oil'];
  const allFavProducts = PRODUCT_BLUEPRINTS.filter((p) => p.pattern !== 'dead').map(
    (p) => p.product
  );

  for (let i = 0; i < 80; i++) {
    const first = FIRST_NAMES[i % FIRST_NAMES.length];
    const last = LAST_NAMES[(i * 7 + Math.floor(i / 5)) % LAST_NAMES.length];
    const customer_id = `CUST-${String(1001 + i)}`;
    const customer_name = `${first} ${last}`;

    let days_since_last_purchase: number;
    let orders: number;
    let total_spend: number;
    let complaints: number;
    let favorite_product: string;

    if (i < 4) {
      // 4 Likely lost (~5%) -> risk > 65
      days_since_last_purchase = 152 + Math.floor(rng() * 45);
      orders = 1 + Math.floor(rng() * 3);
      total_spend = 7500 + Math.floor(rng() * 11000);
      complaints = 2 + (i % 2);
      favorite_product = stockoutProducts[i % stockoutProducts.length];
    } else if (i < 16) {
      // 12 At-risk (~15%) -> risk 35..65; first 8 favor stockout products
      days_since_last_purchase = 88 + Math.floor(rng() * 38);
      orders = 3 + Math.floor(rng() * 5);
      total_spend = 15000 + Math.floor(rng() * 19000);
      complaints = i % 3 === 0 ? 1 : 0;
      favorite_product =
        i < 12
          ? stockoutProducts[i % stockoutProducts.length]
          : allFavProducts[i % allFavProducts.length];
    } else {
      // 64 Loyal -> risk < 35
      days_since_last_purchase = 3 + Math.floor(rng() * 34);
      orders = 12 + Math.floor(rng() * 18);
      total_spend = 28000 + Math.floor(rng() * 55000);
      complaints = 0;
      favorite_product = allFavProducts[i % allFavProducts.length];
    }

    customers.push({
      customer_id,
      customer_name,
      days_since_last_purchase,
      orders,
      total_spend,
      complaints,
      favorite_product,
    });
  }

  // 3. Workload: 10 employees (2 overloaded, 2 underused, 6 balanced)
  const workload: WorkloadRow[] = [
    {
      employee: 'Rohan Kulkarni',
      tasks_assigned: 26,
      hours_logged: 54,
      overtime_hours: 14,
      capacity_hours: 40,
      hourly_rate_inr: 420,
    },
    {
      employee: 'Priya Nair',
      tasks_assigned: 22,
      hours_logged: 49,
      overtime_hours: 9,
      capacity_hours: 40,
      hourly_rate_inr: 450,
    },
    {
      employee: 'Karthik Reddy',
      tasks_assigned: 15,
      hours_logged: 40,
      overtime_hours: 0,
      capacity_hours: 40,
      hourly_rate_inr: 390,
    },
    {
      employee: 'Ananya Sharma',
      tasks_assigned: 14,
      hours_logged: 38,
      overtime_hours: 0,
      capacity_hours: 40,
      hourly_rate_inr: 410,
    },
    {
      employee: 'Vikram Patel',
      tasks_assigned: 14,
      hours_logged: 37,
      overtime_hours: 0,
      capacity_hours: 40,
      hourly_rate_inr: 380,
    },
    {
      employee: 'Meera Iyer',
      tasks_assigned: 13,
      hours_logged: 36,
      overtime_hours: 0,
      capacity_hours: 40,
      hourly_rate_inr: 360,
    },
    {
      employee: 'Suresh Verma',
      tasks_assigned: 12,
      hours_logged: 34,
      overtime_hours: 0,
      capacity_hours: 40,
      hourly_rate_inr: 350,
    },
    {
      employee: 'Divya Menon',
      tasks_assigned: 11,
      hours_logged: 31,
      overtime_hours: 0,
      capacity_hours: 40,
      hourly_rate_inr: 340,
    },
    {
      employee: 'Nikhil Joshi',
      tasks_assigned: 6,
      hours_logged: 21,
      overtime_hours: 0,
      capacity_hours: 40,
      hourly_rate_inr: 330,
    },
    {
      employee: 'Pooja Deshmukh',
      tasks_assigned: 5,
      hours_logged: 18,
      overtime_hours: 0,
      capacity_hours: 40,
      hourly_rate_inr: 320,
    },
  ];

  // 4. Expenses: ~145 rows over 59 days (2 duplicates, 2 outliers, 1 weekend round-number)
  const expenses: ExpenseRow[] = [];
  const categories: Array<{
    name: string;
    vendors: string[];
    baseMin: number;
    baseMax: number;
  }> = [
    {
      name: 'Logistics',
      vendors: ['Metro Freight', 'Deccan Cargo', 'Swift Parcel'],
      baseMin: 2400,
      baseMax: 5200,
    },
    {
      name: 'Packaging',
      vendors: ['Apex Cartons', 'Shree Poly Pack', 'Narmada Paper'],
      baseMin: 1800,
      baseMax: 4100,
    },
    {
      name: 'Utilities',
      vendors: ['BESCOM Power', 'City Water Supply', 'FiberNet Biz'],
      baseMin: 2200,
      baseMax: 4900,
    },
    {
      name: 'Marketing',
      vendors: ['Local Print Ads', 'Neighborhood Flyers', 'Search Local'],
      baseMin: 2000,
      baseMax: 4600,
    },
    {
      name: 'Maintenance',
      vendors: ['Kaveri Cold Care', 'Om Electricals', 'Star Scale Service'],
      baseMin: 1500,
      baseMax: 3800,
    },
  ];

  // 140 regular entries distributed across 59 days (daysAgo 58 down to 0)
  // Make Logistics spike +55% in last 30 days so cross-module insight triggers cleanly
  for (let i = 0; i < 140; i++) {
    const daysAgo = 58 - Math.floor((i * 59) / 140);
    const dateStr = isoDaysAgo(anchorUtcMs, daysAgo);
    // Avoid accidental weekend round numbers on generated regular rows
    const cat = categories[i % categories.length];
    const vendor = cat.vendors[i % cat.vendors.length];
    let amount =
      Math.round(
        (cat.baseMin + rng() * (cat.baseMax - cat.baseMin)) / 10
      ) * 10;
    if (amount % 1000 === 0) {
      amount += 140;
    }
    if (cat.name === 'Logistics' && daysAgo < 30) {
      amount = Math.round(amount * 1.65);
      if (amount % 1000 === 0) amount += 230;
    }
    expenses.push({
      date: dateStr,
      vendor,
      amount,
      category: cat.name,
    });
  }

  // 2 duplicates (exact same vendor + amount + date)
  const dup1Date = isoDaysAgo(anchorUtcMs, 12);
  expenses.push({
    date: dup1Date,
    vendor: 'Apex Cartons',
    amount: 3420,
    category: 'Packaging',
  });
  expenses.push({
    date: dup1Date,
    vendor: 'Apex Cartons',
    amount: 3420,
    category: 'Packaging',
  });

  const dup2Date = isoDaysAgo(anchorUtcMs, 21);
  expenses.push({
    date: dup2Date,
    vendor: 'BESCOM Power',
    amount: 4680,
    category: 'Utilities',
  });
  expenses.push({
    date: dup2Date,
    vendor: 'BESCOM Power',
    amount: 4680,
    category: 'Utilities',
  });

  // 2 category outliers (z > 3)
  expenses.push({
    date: isoDaysAgo(anchorUtcMs, 9),
    vendor: 'Kaveri Cold Care',
    amount: 38450,
    category: 'Maintenance',
  });
  expenses.push({
    date: isoDaysAgo(anchorUtcMs, 5),
    vendor: 'Swift Parcel',
    amount: 46200,
    category: 'Logistics',
  });

  // 1 weekend round-number payment (>= 5000 and multiple of 1000 on Sunday 2026-11-22)
  expenses.push({
    date: isoDaysAgo(anchorUtcMs, 14), // 2026-11-22 (Sunday)
    vendor: 'Deccan Cargo',
    amount: 6000,
    category: 'Logistics',
  });

  expenses.sort((a, b) => b.date.localeCompare(a.date));

  return { inventory, customers, workload, expenses };
}
