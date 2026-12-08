import type { BusinessType, ModuleName } from '@/lib/types';

export const MAX_CSV_ROWS = 10_000;

export const REQUIRED_COLUMNS: Record<ModuleName, readonly string[]> = {
  inventory: [
    'date',
    'product',
    'qty_sold',
    'stock',
    'lead_time_days',
    'unit_price',
    'unit_cost',
  ],
  customers: [
    'customer_id',
    'customer_name',
    'days_since_last_purchase',
    'orders',
    'total_spend',
    'complaints',
    'favorite_product',
  ],
  workload: [
    'employee',
    'tasks_assigned',
    'hours_logged',
    'overtime_hours',
    'capacity_hours',
    'hourly_rate_inr',
  ],
  expenses: ['date', 'vendor', 'amount', 'category'],
};

export const NUMERIC_COLUMNS: Record<ModuleName, readonly string[]> = {
  inventory: ['qty_sold', 'stock', 'lead_time_days', 'unit_price', 'unit_cost'],
  customers: [
    'days_since_last_purchase',
    'orders',
    'total_spend',
    'complaints',
  ],
  workload: [
    'tasks_assigned',
    'hours_logged',
    'overtime_hours',
    'capacity_hours',
    'hourly_rate_inr',
  ],
  expenses: ['amount'],
};

export interface SignupFormInput {
  fullName: string;
  phone: string;
  email: string;
  businessType: string;
}

export interface SignupValidationErrors {
  fullName?: string;
  phone?: string;
  email?: string;
  businessType?: string;
}

const VALID_BUSINESS_TYPES: readonly BusinessType[] = [
  'Small business',
  'Institute',
  'Industry',
];

/**
 * Validates an Indian mobile number:
 * 10 digits starting 6-9, with optional +91, 91, or 0 prefix; spaces and dashes allowed.
 */
export function isValidIndianMobile(raw: string): boolean {
  const cleaned = raw.trim().replace(/[\s-]/g, '');
  if (!cleaned) return false;
  let digits = cleaned;
  if (digits.startsWith('+91')) {
    digits = digits.slice(3);
  } else if (digits.startsWith('91') && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0') && digits.length === 11) {
    digits = digits.slice(1);
  }
  return /^[6-9]\d{9}$/.test(digits);
}

export function normalizeIndianMobile(raw: string): string {
  const cleaned = raw.trim().replace(/[\s-]/g, '');
  let digits = cleaned;
  if (digits.startsWith('+91')) {
    digits = digits.slice(3);
  } else if (digits.startsWith('91') && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0') && digits.length === 11) {
    digits = digits.slice(1);
  }
  return digits;
}

export function validateSignupForm(input: SignupFormInput): {
  valid: boolean;
  errors: SignupValidationErrors;
} {
  const errors: SignupValidationErrors = {};

  const trimmedName = input.fullName.trim();
  const letterCount = (trimmedName.match(/[a-zA-Z\u0900-\u097F]/g) ?? []).length;
  if (letterCount < 2) {
    errors.fullName = 'Enter your full name (at least 2 letters).';
  }

  if (!isValidIndianMobile(input.phone)) {
    errors.phone =
      'Enter a valid 10-digit Indian mobile starting with 6–9 (optional +91, 91, or 0).';
  }

  const trimmedEmail = input.email.trim();
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail);
  if (!emailOk) {
    errors.email = 'Enter a valid email address (for example, ananya@company.in).';
  }

  if (!VALID_BUSINESS_TYPES.includes(input.businessType as BusinessType)) {
    errors.businessType = 'Select Small business, Institute, or Industry.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateCsvStructure(
  module: ModuleName,
  fileName: string,
  headers: string[],
  rows: Record<string, unknown>[],
  detectedDelimiter?: string
): string | null {
  const safeName = fileName || `${module}.csv`;

  if (headers.length === 0 && rows.length === 0) {
    return `${safeName} is empty. Add column headers and at least one data row.`;
  }

  if (headers.length === 1 && headers[0]?.includes(';')) {
    return `${safeName} appears to use semicolons as delimiters or a single unsplit header. Save as a standard comma-, tab-, or semicolon-separated CSV.`;
  }

  if (detectedDelimiter && ![',', '\t', ';', '|'].includes(detectedDelimiter)) {
    return `${safeName} uses an unsupported delimiter ("${detectedDelimiter}"). Export with comma (,) delimiters.`;
  }

  const normalizedHeaders = new Set(headers.map((h) => h.trim()));
  const required = REQUIRED_COLUMNS[module];
  for (const col of required) {
    if (!normalizedHeaders.has(col)) {
      return `Column ${col} is missing from ${safeName}.`;
    }
  }

  if (rows.length === 0) {
    return `${safeName} has headers but zero data rows.`;
  }

  if (rows.length > MAX_CSV_ROWS) {
    return `${safeName} has ${rows.length.toLocaleString('en-IN')} rows, which exceeds the ${MAX_CSV_ROWS.toLocaleString('en-IN')}-row browser limit.`;
  }

  const numericCols = NUMERIC_COLUMNS[module];
  for (let idx = 0; idx < rows.length; idx++) {
    const row = rows[idx];
    for (const col of required) {
      const val = row[col];
      if (val === undefined || val === null || String(val).trim() === '') {
        return `Row ${idx + 2} in ${safeName} is missing a value for ${col}.`;
      }
    }
    for (const numCol of numericCols) {
      const rawVal = String(row[numCol] ?? '').replace(/,/g, '').trim();
      const parsed = Number(rawVal);
      if (!Number.isFinite(parsed)) {
        return `Row ${idx + 2} in ${safeName} has non-numeric ${numCol} ("${String(row[numCol])}").`;
      }
      if (parsed < 0) {
        return `Row ${idx + 2} in ${safeName} has a negative ${numCol} (${parsed}).`;
      }
    }
  }

  return null;
}
