'use client';

import React from 'react';
import { BUSINESS_TYPE_TIPS } from '@/config/brand';
import { LogoMark } from '@/components/BrandAssets';
import { DataSettingsTab } from '@/components/DataSettingsTab';
import { LabourManagementDashboard } from '@/components/LabourManagementDashboard';
import {
  CustomersTab,
  ExpensesTab,
  InventoryTab,
  WorkloadTab,
} from '@/components/ModuleTabs';
import { OverviewTab } from '@/components/OverviewTab';
import { WhatIfTab } from '@/components/WhatIfTab';
import type {
  ActionStatus,
  AnalysisThresholds,
  BusinessAnalysisResult,
  ModuleName,
  RawDataset,
  UserProfile,
} from '@/lib/types';

export type AppTab =
  | 'overview'
  | 'inventory'
  | 'customers'
  | 'workload'
  | 'expenses'
  | 'whatif'
  | 'labour'
  | 'data';

const NAV_TABS: Array<{ id: AppTab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'customers', label: 'Customers' },
  { id: 'workload', label: 'Workload' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'whatif', label: 'What if' },
  { id: 'data', label: 'Data and settings' },
];

export function AppWorkspace({
  activeTab,
  onSelectTab,
  dataset,
  analysis,
  thresholds,
  isSampleMode,
  profile,
  actionStatuses,
  onChangeStatus,
  onUploadModule,
  onClearModule,
  onUpdateThresholds,
  onResetThresholds,
  onReloadSample,
  onClearAll,
}: {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  dataset: RawDataset;
  analysis: BusinessAnalysisResult;
  thresholds: AnalysisThresholds;
  isSampleMode: boolean;
  profile: UserProfile | null;
  actionStatuses: Record<string, ActionStatus>;
  onChangeStatus: (id: string, status: ActionStatus) => void;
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
  const supplierDraft = analysis.draftedMessages.find(
    (m) => m.id === 'draft-supplier'
  );
  const winbackDraft = analysis.draftedMessages.find(
    (m) => m.id === 'draft-winback'
  );

  function handleClearAndUseMine() {
    onClearAll();
    onSelectTab('data');
  }

  return (
    <section
      id="app"
      aria-label="Overdesk Operations Workspace"
      className="min-h-screen w-full border-t border-[var(--od-border)] bg-[var(--od-page)] text-[var(--od-text)]"
    >
      <div className="flex min-h-screen flex-col lg:flex-row">
        {/* Sidebar: black -> #17382B vertical gradient; stacks above on mobile */}
        <aside
          aria-label="Workspace navigation"
          className="flex w-full shrink-0 flex-col justify-between p-5 text-white lg:w-64 lg:p-6"
          style={{
            background: 'linear-gradient(180deg, #000000 0%, #17382B 100%)',
          }}
        >
          <div>
            <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-4">
              <div className="flex items-center gap-2.5">
                <LogoMark size={30} />
                <div>
                  <span className="font-heading block text-base font-semibold text-white">
                    Overdesk
                  </span>
                  <span className="block text-[11px] text-white/65">
                    {profile ? `Welcome, ${profile.firstName}` : 'Operations Desk'}
                  </span>
                </div>
              </div>
              {profile && (
                <span className="border border-[#C8E37E]/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#C8E37E]">
                  {profile.businessType}
                </span>
              )}
            </div>

            <nav aria-label="Workspace sections" className="mt-4">
              <ul className="flex flex-wrap gap-1.5 lg:flex-col lg:gap-1">
                {NAV_TABS.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <li key={tab.id}>
                      <button
                        type="button"
                        onClick={() => onSelectTab(tab.id)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`w-full cursor-pointer px-3 py-2 text-left text-xs font-semibold tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8E37E] lg:text-sm ${
                          isActive
                            ? 'border-l-4 border-[#C8E37E] bg-white/10 text-[#C8E37E]'
                            : 'text-white/80 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-4 border-t border-white/15 pt-4">
                <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/55">
                  Business Management
                </p>
                <button
                  type="button"
                  onClick={() => onSelectTab('labour')}
                  aria-current={activeTab === 'labour' ? 'page' : undefined}
                  className={`mt-1.5 w-full cursor-pointer px-3 py-2 text-left text-xs font-semibold tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8E37E] lg:text-sm ${
                    activeTab === 'labour'
                      ? 'border-l-4 border-[#C8E37E] bg-white/10 text-[#C8E37E]'
                      : 'text-white/85 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  Labour Management
                </button>
              </div>
            </nav>
          </div>

          <div className="mt-6 border-t border-white/15 pt-4">
            <button
              type="button"
              onClick={onReloadSample}
              className="w-full cursor-pointer border border-white/30 px-3 py-2 text-xs font-semibold text-white transition-colors hover:border-[#C8E37E] hover:text-[#C8E37E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8E37E]"
            >
              Reload sample data
            </button>
            <p className="mt-3 text-[11px] text-white/65">
              No setup, no migration.
            </p>
          </div>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1 px-5 py-6 pb-28 sm:px-8 sm:py-8">
          <div className="mx-auto max-w-6xl space-y-6">
            {isSampleMode && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-3 border border-[var(--od-border)] bg-[var(--od-surface)] px-4 py-3"
              >
                <p className="text-xs font-medium text-[var(--od-ink)]">
                  <strong>Showing sample data</strong> — 10 products, 80 customers,
                  10 employees, and 147 expenses loaded in your browser.
                </p>
                <button
                  type="button"
                  onClick={handleClearAndUseMine}
                  className="cursor-pointer border border-[var(--od-ink)] px-3 py-1.5 text-xs font-semibold text-[var(--od-ink)] hover:bg-[var(--od-ink)] hover:text-white"
                >
                  Clear and use my data
                </button>
              </div>
            )}

            {profile && (
              <div className="border-l-4 border-[var(--od-lime)] bg-[var(--od-surface)] px-4 py-2.5 text-xs text-[var(--od-muted)]">
                <strong className="text-[var(--od-ink)]">
                  {profile.businessType} focus:
                </strong>{' '}
                {BUSINESS_TYPE_TIPS[profile.businessType]}
              </div>
            )}

            {activeTab === 'overview' && (
              <OverviewTab
                analysis={analysis}
                firstName={profile?.firstName}
                actionStatuses={actionStatuses}
                onChangeStatus={onChangeStatus}
                onGoToData={() => onSelectTab('data')}
                onReloadSample={onReloadSample}
              />
            )}

            {activeTab === 'inventory' && (
              <InventoryTab
                analysis={analysis}
                draftedSupplier={supplierDraft}
                onGoToData={() => onSelectTab('data')}
              />
            )}

            {activeTab === 'customers' && (
              <CustomersTab
                analysis={analysis}
                draftedWinback={winbackDraft}
                onGoToData={() => onSelectTab('data')}
              />
            )}

            {activeTab === 'workload' && (
              <WorkloadTab
                analysis={analysis}
                onGoToData={() => onSelectTab('data')}
              />
            )}

            {activeTab === 'expenses' && (
              <ExpensesTab
                analysis={analysis}
                onGoToData={() => onSelectTab('data')}
              />
            )}

            {activeTab === 'whatif' && (
              <WhatIfTab
                inventoryRows={dataset.inventory}
                thresholds={thresholds}
                onGoToData={() => onSelectTab('data')}
              />
            )}

            {activeTab === 'labour' && <LabourManagementDashboard />}

            {activeTab === 'data' && (
              <DataSettingsTab
                dataset={dataset}
                thresholds={thresholds}
                onUploadModule={onUploadModule}
                onClearModule={onClearModule}
                onUpdateThresholds={onUpdateThresholds}
                onResetThresholds={onResetThresholds}
                onReloadSample={onReloadSample}
                onClearAll={onClearAll}
              />
            )}
          </div>
        </main>
      </div>
    </section>
  );
}
