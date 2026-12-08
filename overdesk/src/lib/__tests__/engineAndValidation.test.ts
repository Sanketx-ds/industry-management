import { describe, expect, it } from 'vitest';
import { sanitizeChatSummary } from '@/lib/chatSummaryGuard';
import { buildActionsExportCsv, parseModuleCsvText } from '@/lib/csv';
import { runBusinessAnalysis } from '@/lib/engine';
import { escapeHtml, formatINR, sanitizeCsvCell } from '@/lib/format';
import { answerLocallyFromSummary } from '@/lib/localAssistant';
import { generateSampleDataset } from '@/lib/sampleData';
import { validateSignupForm } from '@/lib/validation';
import { buildAggregatedChatSummary } from '@/lib/engine';

describe('integration engine, sample data, validation, and security guards', () => {
  it('generates deterministic sample data matching counts and cross-module criteria', () => {
    const sample = generateSampleDataset();
    const analysis = runBusinessAnalysis(sample);

    expect(analysis.inventory.products).toHaveLength(10);
    expect(analysis.inventory.stockoutCount).toBeGreaterThanOrEqual(3);
    expect(analysis.inventory.deadStockCount).toBe(2);
    expect(analysis.inventory.overstockCount).toBe(1);
    expect(analysis.inventory.growthCount).toBeGreaterThanOrEqual(1);

    expect(analysis.customers.customers).toHaveLength(80);
    expect(analysis.customers.atRiskCount).toBe(12);
    expect(analysis.customers.lostCount).toBe(4);

    expect(analysis.workload.employees).toHaveLength(10);
    expect(analysis.workload.overloadedCount).toBe(2);
    expect(analysis.workload.underusedCount).toBe(2);

    expect(sample.expenses.length).toBeGreaterThanOrEqual(140);
    expect(analysis.expenses.duplicateCount).toBe(2);
    expect(analysis.expenses.outlierCount).toBe(2);
    expect(analysis.expenses.weekendRoundCount).toBe(1);

    expect(analysis.topActions).toHaveLength(10);
    expect(analysis.insights.length).toBeGreaterThanOrEqual(3);
    expect(analysis.healthScore).not.toBeNull();
  });

  it('renormalizes Business Health score when modules are missing', () => {
    const sample = generateSampleDataset();
    const onlyWorkload = runBusinessAnalysis({
      inventory: [],
      customers: [],
      workload: sample.workload,
      expenses: [],
    });
    expect(onlyWorkload.healthScore).toBe(100 - onlyWorkload.workload.moduleRisk);

    const empty = runBusinessAnalysis({
      inventory: [],
      customers: [],
      workload: [],
      expenses: [],
    });
    expect(empty.healthScore).toBeNull();
    expect(empty.allActions).toHaveLength(0);
  });

  it('ranks Priority Action Center items by 0.5*severity + 0.5*impactPercentile', () => {
    const sample = generateSampleDataset();
    const analysis = runBusinessAnalysis(sample);
    for (let i = 1; i < analysis.topActions.length; i++) {
      expect(analysis.topActions[i - 1].rankScore).toBeGreaterThanOrEqual(
        analysis.topActions[i].rankScore
      );
    }
  });

  it('validates Indian mobile numbers, names, emails, and business types', () => {
    expect(
      validateSignupForm({
        fullName: 'Ananya Sharma',
        phone: '+91 98765-43210',
        email: 'ananya@bluevalley.in',
        businessType: 'Industry',
      }).valid
    ).toBe(true);

    expect(
      validateSignupForm({
        fullName: 'A',
        phone: '05123456789',
        email: 'bad-email',
        businessType: '',
      })
    ).toEqual({
      valid: false,
      errors: {
        fullName: expect.any(String),
        phone: expect.any(String),
        email: expect.any(String),
        businessType: expect.any(String),
      },
    });
  });

  it('reports missing column and empty file errors cleanly on CSV upload', () => {
    const missingCol = parseModuleCsvText(
      'inventory',
      'date,product,qty_sold,stock,unit_price,unit_cost\n2026-11-01,Rice,5,10,100,80',
      'inventory.csv'
    );
    expect(missingCol).toEqual({
      ok: false,
      error: 'Column lead_time_days is missing from inventory.csv.',
    });

    const empty = parseModuleCsvText('expenses', '   ', 'expenses.csv');
    expect(empty.ok).toBe(false);
  });

  it('neutralizes CSV formula injection cells (=, +, -, @) and escapes HTML', () => {
    expect(sanitizeCsvCell('=CMD("calc")')).toBe('"\'=CMD(""calc"")"');
    expect(sanitizeCsvCell('+SUM(A1:A2)')).toBe("'+SUM(A1:A2)");
    expect(sanitizeCsvCell('-100')).toBe("'-100");
    expect(sanitizeCsvCell('@HYPERLINK')).toBe("'@HYPERLINK");
    expect(escapeHtml('<script>alert("x")</script>')).toBe(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;'
    );

    const csv = buildActionsExportCsv(
      [
        {
          id: '1',
          severity: 'Critical',
          severityPoints: 100,
          impactPercentile: 100,
          rankScore: 100,
          action: '=MALICIOUS()',
          reason: '@bad',
          impactInr: 125000,
          module: 'inventory',
          entityKey: 'Rice',
        },
      ],
      { '1': 'To do' }
    );
    expect(csv).toContain("'=MALICIOUS()");
    expect(csv).toContain("'@bad");
    expect(formatINR(125000)).toBe('₹1,25,000');
  });

  it('answers locally via rule-based engine using aggregated summary only', () => {
    const sample = generateSampleDataset();
    const analysis = runBusinessAnalysis(sample);
    const summary = buildAggregatedChatSummary(analysis, 'Industry');
    const reply = answerLocallyFromSummary('Explain my health score', summary, 'Ananya');
    expect(reply).toContain('Ananya');
    expect(reply).toContain('/100');
    expect(reply).toContain('₹');
  });

  it('rejects chat summary payloads containing raw rows or PII at server boundary', () => {
    const sample = generateSampleDataset();
    const analysis = runBusinessAnalysis(sample);
    const summary = buildAggregatedChatSummary(analysis, 'Industry');

    expect(sanitizeChatSummary(summary)).not.toBeNull();
    expect(
      sanitizeChatSummary({ ...summary, rows: sample.customers })
    ).toBeNull();
    expect(
      sanitizeChatSummary({ ...summary, email: 'leak@example.com' })
    ).toBeNull();
    expect(
      sanitizeChatSummary({ ...summary, phone: '9876543210' })
    ).toBeNull();
  });
});
