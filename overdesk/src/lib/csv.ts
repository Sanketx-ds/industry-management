import Papa from 'papaparse';
import { sanitizeCsvCell } from '@/lib/format';
import {
  MAX_CSV_ROWS,
  REQUIRED_COLUMNS,
  validateCsvStructure,
} from '@/lib/validation';
import type {
  CustomerRow,
  ExpenseRow,
  InventoryRow,
  ModuleName,
  RankedAction,
  WorkloadRow,
} from '@/lib/types';

export type ParsedModuleResult<T> =
  | { ok: true; rows: T[]; rowCount: number }
  | { ok: false; error: string };

function toNum(v: unknown): number {
  return Number(String(v ?? '').replace(/,/g, '').trim());
}

function toStr(v: unknown): string {
  return String(v ?? '').trim();
}

export function parseModuleCsvText<M extends ModuleName>(
  module: M,
  csvText: string,
  fileName = `${module}.csv`
): ParsedModuleResult<
  M extends 'inventory'
    ? InventoryRow
    : M extends 'customers'
      ? CustomerRow
      : M extends 'workload'
        ? WorkloadRow
        : ExpenseRow
> {
  const trimmed = csvText.replace(/^\uFEFF/, '').trim();
  if (!trimmed) {
    return {
      ok: false,
      error: `${fileName} is empty. Upload a CSV with columns: ${REQUIRED_COLUMNS[module].join(', ')}.`,
    };
  }

  const parsed = Papa.parse<Record<string, unknown>>(trimmed, {
    header: true,
    skipEmptyLines: 'greedy',
    delimitersToGuess: [',', '\t', ';', '|'],
    transformHeader: (header) => header.trim(),
  });

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    return {
      ok: false,
      error: `Could not parse ${fileName}: ${parsed.errors[0]?.message ?? 'Invalid CSV syntax.'}`,
    };
  }

  const headers = parsed.meta.fields ?? [];
  const rows = parsed.data;
  if (rows.length > MAX_CSV_ROWS) {
    return {
      ok: false,
      error: `${fileName} has ${rows.length.toLocaleString('en-IN')} rows, exceeding the ${MAX_CSV_ROWS.toLocaleString('en-IN')}-row limit.`,
    };
  }

  const structureError = validateCsvStructure(
    module,
    fileName,
    headers,
    rows,
    parsed.meta.delimiter
  );
  if (structureError) {
    return { ok: false, error: structureError };
  }

  if (module === 'inventory') {
    const typed: InventoryRow[] = rows.map((r) => ({
      date: toStr(r.date),
      product: toStr(r.product),
      qty_sold: toNum(r.qty_sold),
      stock: toNum(r.stock),
      lead_time_days: toNum(r.lead_time_days),
      unit_price: toNum(r.unit_price),
      unit_cost: toNum(r.unit_cost),
    }));
    return { ok: true, rows: typed, rowCount: typed.length } as ParsedModuleResult<
      M extends 'inventory'
        ? InventoryRow
        : M extends 'customers'
          ? CustomerRow
          : M extends 'workload'
            ? WorkloadRow
            : ExpenseRow
    >;
  }

  if (module === 'customers') {
    const typed: CustomerRow[] = rows.map((r) => ({
      customer_id: toStr(r.customer_id),
      customer_name: toStr(r.customer_name),
      days_since_last_purchase: toNum(r.days_since_last_purchase),
      orders: toNum(r.orders),
      total_spend: toNum(r.total_spend),
      complaints: toNum(r.complaints),
      favorite_product: toStr(r.favorite_product),
    }));
    return { ok: true, rows: typed, rowCount: typed.length } as ParsedModuleResult<
      M extends 'inventory'
        ? InventoryRow
        : M extends 'customers'
          ? CustomerRow
          : M extends 'workload'
            ? WorkloadRow
            : ExpenseRow
    >;
  }

  if (module === 'workload') {
    const typed: WorkloadRow[] = rows.map((r) => ({
      employee: toStr(r.employee),
      tasks_assigned: toNum(r.tasks_assigned),
      hours_logged: toNum(r.hours_logged),
      overtime_hours: toNum(r.overtime_hours),
      capacity_hours: toNum(r.capacity_hours),
      hourly_rate_inr: toNum(r.hourly_rate_inr),
    }));
    return { ok: true, rows: typed, rowCount: typed.length } as ParsedModuleResult<
      M extends 'inventory'
        ? InventoryRow
        : M extends 'customers'
          ? CustomerRow
          : M extends 'workload'
            ? WorkloadRow
            : ExpenseRow
    >;
  }

  const typed: ExpenseRow[] = rows.map((r) => ({
    date: toStr(r.date),
    vendor: toStr(r.vendor),
    amount: toNum(r.amount),
    category: toStr(r.category),
  }));
  return { ok: true, rows: typed, rowCount: typed.length } as ParsedModuleResult<
    M extends 'inventory'
      ? InventoryRow
      : M extends 'customers'
        ? CustomerRow
        : M extends 'workload'
          ? WorkloadRow
          : ExpenseRow
  >;
}

export const CSV_TEMPLATES: Record<
  ModuleName,
  { fileName: string; headers: readonly string[]; exampleRow: readonly string[]; tip: string }
> = {
  inventory: {
    fileName: 'inventory_template.csv',
    headers: REQUIRED_COLUMNS.inventory,
    exampleRow: ['2026-11-28', 'Basmati Rice 25kg', '14', '32', '6', '1850', '1420'],
    tip: 'Include daily rows sorted by date per product so the 7-day average, 14-day trend, and safety stock are accurate.',
  },
  customers: {
    fileName: 'customers_template.csv',
    headers: REQUIRED_COLUMNS.customers,
    exampleRow: ['CUST-101', 'Aarav Traders', '48', '11', '34500', '1', 'Basmati Rice 25kg'],
    tip: 'Match favorite_product spelling with your inventory product names to unlock cross-module stockout risk alerts.',
  },
  workload: {
    fileName: 'workload_template.csv',
    headers: REQUIRED_COLUMNS.workload,
    exampleRow: ['Rohan Kulkarni', '24', '54', '14', '40', '420'],
    tip: 'Use weekly or monthly consistent hours_logged and capacity_hours across every staff member.',
  },
  expenses: {
    fileName: 'expenses_template.csv',
    headers: REQUIRED_COLUMNS.expenses,
    exampleRow: ['2026-11-22', 'Metro Logistics', '18500', 'Transport'],
    tip: 'Use YYYY-MM-DD dates so weekend round-number and 30-day category comparisons work accurately.',
  },
};

export function buildTemplateCsv(module: ModuleName): string {
  const tpl = CSV_TEMPLATES[module];
  return [
    tpl.headers.join(','),
    tpl.exampleRow.map((cell) => sanitizeCsvCell(cell)).join(','),
  ].join('\n');
}

export function buildActionsExportCsv(
  actions: RankedAction[],
  statuses: Record<string, string>
): string {
  const headers = [
    'Rank',
    'Severity',
    'Module',
    'Action',
    'Reason',
    'Rupee Impact (INR)',
    'Status',
  ];
  const lines = [headers.join(',')];
  actions.forEach((item, index) => {
    const row = [
      index + 1,
      item.severity,
      item.module,
      item.action,
      item.reason,
      Math.round(item.impactInr),
      statuses[item.id] ?? 'To do',
    ];
    lines.push(row.map((cell) => sanitizeCsvCell(cell)).join(','));
  });
  return lines.join('\n');
}
