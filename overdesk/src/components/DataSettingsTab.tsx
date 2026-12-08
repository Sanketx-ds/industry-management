'use client';

import React, { useState } from 'react';
import { DEFAULT_THRESHOLDS } from '@/config/brand';
import { buildTemplateCsv, CSV_TEMPLATES, parseModuleCsvText } from '@/lib/csv';
import { downloadTextFile } from '@/lib/download';
import type { AnalysisThresholds, ModuleName, RawDataset } from '@/lib/types';

const MAX_CSV_FILE_BYTES = 5 * 1024 * 1024;

export function DataSettingsTab({
  dataset,
  thresholds,
  onUploadModule,
  onClearModule,
  onUpdateThresholds,
  onResetThresholds,
  onReloadSample,
  onClearAll,
}: {
  dataset: RawDataset;
  thresholds: AnalysisThresholds;
  onUploadModule: <M extends ModuleName>(
    module: M,
    rows: RawDataset[M]
  ) => void;
  onClearModule: (module: ModuleName) => void;
  onUpdateThresholds: (next: AnalysisThresholds) => void;
  onResetThresholds: () => void;
  onReloadSample: () => void;
  onClearAll: () => void;
}) {
  const [uploadMessages, setUploadMessages] = useState<
    Partial<Record<ModuleName, { ok: boolean; text: string }>>
  >({});

  function handleFileChange(module: ModuleName, file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_CSV_FILE_BYTES) {
      setUploadMessages((prev) => ({
        ...prev,
        [module]: {
          ok: false,
          text: `${file.name} is ${(file.size / (1024 * 1024)).toFixed(1)} MB, which exceeds the 5 MB browser upload limit.`,
        },
      }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = parseModuleCsvText(module, content, file.name);
      if (!result.ok) {
        setUploadMessages((prev) => ({
          ...prev,
          [module]: { ok: false, text: result.error },
        }));
        return;
      }
      onUploadModule(module, result.rows as RawDataset[typeof module]);
      setUploadMessages((prev) => ({
        ...prev,
        [module]: {
          ok: true,
          text: `Loaded ${result.rowCount.toLocaleString('en-IN')} rows from ${file.name}.`,
        },
      }));
    };
    reader.onerror = () => {
      setUploadMessages((prev) => ({
        ...prev,
        [module]: {
          ok: false,
          text: `Could not read ${file.name}. Make sure it is a plain UTF-8 CSV file.`,
        },
      }));
    };
    reader.readAsText(file);
  }

  function downloadTemplate(mod: ModuleName) {
    const tpl = CSV_TEMPLATES[mod];
    downloadTextFile(tpl.fileName, buildTemplateCsv(mod));
  }

  const modules: Array<{ key: ModuleName; title: string }> = [
    { key: 'inventory', title: 'Inventory CSV' },
    { key: 'customers', title: 'Customers CSV' },
    { key: 'workload', title: 'Workload CSV' },
    { key: 'expenses', title: 'Expenses CSV' },
  ];

  const thresholdFields: Array<{
    key: keyof AnalysisThresholds;
    label: string;
    step: number;
    min: number;
    max: number;
  }> = [
    {
      key: 'minDaysOfStock',
      label: 'Minimum days of stock',
      step: 1,
      min: 1,
      max: 60,
    },
    { key: 'overstockDays', label: 'Overstock threshold (days)', step: 5, min: 20, max: 180 },
    { key: 'overloadPct', label: 'Staff overload %', step: 5, min: 90, max: 160 },
    { key: 'underusePct', label: 'Staff underuse %', step: 5, min: 20, max: 85 },
    {
      key: 'customerAtRiskScore',
      label: 'Customer At-risk score',
      step: 1,
      min: 15,
      max: 60,
    },
    {
      key: 'customerLostScore',
      label: 'Customer Likely lost score',
      step: 1,
      min: 45,
      max: 90,
    },
    { key: 'expenseZScore', label: 'Expense outlier z-score', step: 0.5, min: 1.5, max: 6 },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--od-border)] pb-4">
        <div>
          <h2 className="font-heading text-2xl font-semibold text-[var(--od-ink)]">
            Data sources & analysis thresholds
          </h2>
          <p className="mt-1 text-xs text-[var(--od-muted)]">
            Files stay in your browser (10,000-row limit per file). Missing modules
            never break the rest of your workspace.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onReloadSample}
            className="cursor-pointer border border-[var(--od-border)] px-3.5 py-2 text-xs font-semibold text-[var(--od-ink)]"
          >
            Reload sample data
          </button>
          <button
            type="button"
            onClick={onClearAll}
            className="cursor-pointer border border-[var(--od-critical)] px-3.5 py-2 text-xs font-semibold text-[var(--od-critical)]"
          >
            Clear all data
          </button>
        </div>
      </div>

      {/* CSV Upload list (divided rows, not identical card grid) */}
      <div className="divide-y divide-[var(--od-border)] border border-[var(--od-border)] bg-[var(--od-surface)]">
        {modules.map(({ key, title }) => {
          const rowCount = dataset[key].length;
          const tpl = CSV_TEMPLATES[key];
          const msg = uploadMessages[key];
          return (
            <div
              key={key}
              className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-12 lg:items-center"
            >
              <div className="lg:col-span-5">
                <div className="flex items-center gap-3">
                  <h3 className="font-heading text-lg font-semibold text-[var(--od-ink)]">
                    {title}
                  </h3>
                  <span className="text-xs font-semibold tabular-nums text-[var(--od-muted)]">
                    {rowCount > 0 ? `${rowCount} rows loaded` : 'Empty'}
                  </span>
                </div>
                <p className="mt-1 font-mono text-[11px] text-[var(--od-muted)] break-all">
                  {tpl.headers.join(', ')}
                </p>
                {msg && (
                  <p
                    role="status"
                    className={`mt-2 text-xs font-medium ${
                      msg.ok ? 'text-[var(--od-ok)]' : 'text-[var(--od-critical)]'
                    }`}
                  >
                    {msg.text}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 lg:col-span-7 lg:justify-end">
                <label className="cursor-pointer border border-[var(--od-ink)] bg-[var(--od-page)] px-3.5 py-2 text-xs font-semibold text-[var(--od-ink)] hover:bg-[var(--od-surface-alt)]">
                  <span>Upload {key}.csv</span>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    className="sr-only"
                    onChange={(e) => {
                      handleFileChange(key, e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>

                <button
                  type="button"
                  onClick={() => downloadTemplate(key)}
                  className="cursor-pointer border border-[var(--od-border)] px-3 py-2 text-xs font-medium text-[var(--od-text)] hover:bg-[var(--od-surface-alt)]"
                >
                  Template
                </button>

                {rowCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onClearModule(key);
                      setUploadMessages((prev) => ({
                        ...prev,
                        [key]: { ok: true, text: `Cleared ${key} rows.` },
                      }));
                    }}
                    className="cursor-pointer px-2.5 py-2 text-xs font-medium text-[var(--od-muted)] hover:text-[var(--od-critical)]"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Editable Thresholds */}
      <div className="border border-[var(--od-border)] bg-[var(--od-surface)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--od-border)] pb-4">
          <div>
            <h3 className="font-heading text-lg font-semibold text-[var(--od-ink)]">
              Rule thresholds
            </h3>
            <p className="text-xs text-[var(--od-muted)]">
              Adjusting any number recalculates all scores, ranks, and actions
              immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetThresholds}
            className="cursor-pointer border border-[var(--od-border)] px-3.5 py-2 text-xs font-semibold text-[var(--od-ink)]"
          >
            Reset defaults ({DEFAULT_THRESHOLDS.minDaysOfStock}d /{' '}
            {DEFAULT_THRESHOLDS.overloadPct}%)
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {thresholdFields.map((f) => (
            <div key={f.key}>
              <label
                htmlFor={`thr-${f.key}`}
                className="block text-xs font-semibold text-[var(--od-ink)]"
              >
                {f.label}
              </label>
              <input
                id={`thr-${f.key}`}
                type="number"
                step={f.step}
                min={f.min}
                max={f.max}
                value={thresholds[f.key]}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (!Number.isFinite(val)) return;
                  onUpdateThresholds({ ...thresholds, [f.key]: val });
                }}
                className="mt-1.5 w-full border border-[var(--od-border)] bg-[var(--od-page)] px-3 py-2 text-sm tabular-nums text-[var(--od-text)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--od-ink)]"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
