'use client';

import React, { useEffect, useRef } from 'react';
import { buildTemplateCsv, CSV_TEMPLATES } from '@/lib/csv';
import { downloadTextFile } from '@/lib/download';
import type { ModuleName } from '@/lib/types';

const GUIDE_STEPS = [
  'Export daily stock, customer, staff workload, or expense sheets from Excel, Tally, or Google Sheets as UTF-8 CSV.',
  'Confirm the header names match the exact lowercase columns listed below for each file.',
  'Check that dates use YYYY-MM-DD and numeric fields contain numbers only (no ₹ symbols inside cells).',
  'Keep each file under 10,000 rows so browser analysis completes instantaneously.',
  'Upload one to four CSVs in the Data and settings tab — missing modules never break the others.',
];

const COMMON_ERRORS = [
  {
    error: 'Column lead_time_days is missing from inventory.csv',
    fix: 'Rename your supplier wait-time column header to lead_time_days (lowercase with underscores).',
  },
  {
    error: 'Row 14 has non-numeric amount',
    fix: 'Remove currency symbols (₹, Rs) or text notes inside numeric columns; commas are allowed.',
  },
  {
    error: 'Single unsplit header detected',
    fix: 'Re-save as Comma Separated Values (.csv) rather than Excel workbook (.xlsx).',
  },
];

export function GuideModal({
  open,
  onOpen,
  onClose,
}: {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      closeBtnRef.current?.focus();
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      triggerRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const modules: ModuleName[] = ['inventory', 'customers', 'workload', 'expenses'];

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={onOpen}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="guide-pulse cursor-pointer rounded-full bg-[#D7263D] px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-white transition-transform hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D7263D]"
      >
        Guide
      </button>

      {open && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="guide-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto border border-[var(--od-border)] bg-[var(--od-surface)] p-6 text-[var(--od-text)] sm:p-8">
            <div className="flex items-start justify-between gap-4 border-b border-[var(--od-border)] pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--od-critical)]">
                  CSV preparation guide
                </p>
                <h2
                  id="guide-modal-title"
                  className="font-heading mt-1 text-2xl font-semibold text-[var(--od-ink)]"
                >
                  How to prepare & upload your spreadsheets
                </h2>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                className="cursor-pointer border border-[var(--od-border)] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--od-ink)] hover:bg-[var(--od-surface-alt)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--od-ink)]"
              >
                Close (Esc)
              </button>
            </div>

            <div className="mt-6">
              <h3 className="font-heading text-lg font-semibold text-[var(--od-ink)]">
                5 steps to add CSVs
              </h3>
              <ol className="mt-3 space-y-2 text-sm">
                {GUIDE_STEPS.map((step, i) => (
                  <li key={step} className="flex gap-3">
                    <span className="font-semibold tabular-nums text-[var(--od-ok)]">
                      0{i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-8 space-y-5">
              <h3 className="font-heading text-lg font-semibold text-[var(--od-ink)]">
                Exact columns, example row & templates
              </h3>

              {modules.map((mod) => {
                const tpl = CSV_TEMPLATES[mod];
                return (
                  <div
                    key={mod}
                    className="border border-[var(--od-border)] bg-[var(--od-page)] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-heading text-base font-semibold capitalize text-[var(--od-ink)]">
                        {mod}.csv
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          downloadTextFile(tpl.fileName, buildTemplateCsv(mod))
                        }
                        className="cursor-pointer border border-[var(--od-ink)] px-3 py-1 text-xs font-semibold text-[var(--od-ink)] hover:bg-[var(--od-ink)] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--od-ink)]"
                      >
                        Download template
                      </button>
                    </div>
                    <p className="mt-2 font-mono text-xs text-[var(--od-ink)] break-all">
                      {tpl.headers.join(', ')}
                    </p>
                    <p className="mt-1.5 font-mono text-xs text-[var(--od-muted)] break-all">
                      Example: {tpl.exampleRow.join(', ')}
                    </p>
                    <p className="mt-2 text-xs text-[var(--od-text)]">
                      Tip: {tpl.tip}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 border-t border-[var(--od-border)] pt-5">
              <h3 className="font-heading text-lg font-semibold text-[var(--od-ink)]">
                Common errors & fixes
              </h3>
              <dl className="mt-3 space-y-3 text-sm">
                {COMMON_ERRORS.map((item) => (
                  <div
                    key={item.error}
                    className="border-l-2 border-[var(--od-critical)] pl-3"
                  >
                    <dt className="font-semibold text-[var(--od-ink)]">
                      {item.error}
                    </dt>
                    <dd className="mt-0.5 text-[var(--od-muted)]">{item.fix}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
