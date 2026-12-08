'use client';

import React, { useMemo, useState, useSyncExternalStore } from 'react';
import { DEFAULT_THRESHOLDS } from '@/config/brand';
import { AppWorkspace, type AppTab } from '@/components/AppWorkspace';
import { AssistantWidget } from '@/components/AssistantWidget';
import { GuideModal } from '@/components/GuideModal';
import { HeroSection } from '@/components/HeroSection';
import { LandingSection } from '@/components/LandingSection';
import { StickyNavbar } from '@/components/StickyNavbar';
import {
  buildAggregatedChatSummary,
  runBusinessAnalysis,
} from '@/lib/engine';
import { generateSampleDataset } from '@/lib/sampleData';
import type {
  ActionStatus,
  AnalysisThresholds,
  ModuleName,
  RawDataset,
  UserProfile,
} from '@/lib/types';

const PROFILE_STORAGE_KEY = 'overdesk_profile_v1';
const PROFILE_EVENT = 'overdesk-profile-updated';

function subscribeProfile(onStoreChange: () => void): () => void {
  window.addEventListener('storage', onStoreChange);
  window.addEventListener(PROFILE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener('storage', onStoreChange);
    window.removeEventListener(PROFILE_EVENT, onStoreChange);
  };
}

function getProfileSnapshot(): string | null {
  try {
    return window.localStorage.getItem(PROFILE_STORAGE_KEY);
  } catch {
    return null;
  }
}

export default function HomePage() {
  const [dataset, setDataset] = useState<RawDataset>(() =>
    generateSampleDataset()
  );
  const [isSampleMode, setIsSampleMode] = useState(true);
  const [thresholds, setThresholds] =
    useState<AnalysisThresholds>(DEFAULT_THRESHOLDS);
  const [actionStatuses, setActionStatuses] = useState<
    Record<string, ActionStatus>
  >({});
  const [activeTab, setActiveTab] = useState<AppTab>('overview');
  const [guideOpen, setGuideOpen] = useState(false);

  const rawProfileJson = useSyncExternalStore(
    subscribeProfile,
    getProfileSnapshot,
    () => null
  );

  const profile = useMemo<UserProfile | null>(() => {
    if (!rawProfileJson) return null;
    try {
      const parsed = JSON.parse(rawProfileJson) as UserProfile;
      return parsed && typeof parsed.firstName === 'string' ? parsed : null;
    } catch {
      return null;
    }
  }, [rawProfileJson]);

  const analysis = useMemo(
    () => runBusinessAnalysis(dataset, thresholds),
    [dataset, thresholds]
  );

  const chatSummary = useMemo(
    () => buildAggregatedChatSummary(analysis, profile?.businessType ?? null),
    [analysis, profile?.businessType]
  );

  function smoothScrollTo(id: string) {
    const el = document.getElementById(id);
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }

  function openAppTab(tab: AppTab) {
    setActiveTab(tab);
    smoothScrollTo('app');
  }

  function handleSaveProfile(nextProfile: UserProfile) {
    try {
      window.localStorage.setItem(
        PROFILE_STORAGE_KEY,
        JSON.stringify(nextProfile)
      );
      window.dispatchEvent(new Event(PROFILE_EVENT));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }

  function handleUploadModule<M extends ModuleName>(
    module: M,
    rows: RawDataset[M]
  ) {
    setDataset((prev) => ({
      ...prev,
      [module]: rows,
    }));
    setIsSampleMode(false);
  }

  function handleClearModule(module: ModuleName) {
    setDataset((prev) => ({
      ...prev,
      [module]: [],
    }));
    setIsSampleMode(false);
  }

  function handleReloadSample() {
    setDataset(generateSampleDataset());
    setIsSampleMode(true);
    setActionStatuses({});
  }

  function handleClearAll() {
    setDataset({
      inventory: [],
      customers: [],
      workload: [],
      expenses: [],
    });
    setIsSampleMode(false);
    setActionStatuses({});
  }

  return (
    <div className="min-h-screen w-full overflow-x-clip">
      <a
        href="#app"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-[#17382B] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-[#C8E37E]"
      >
        Skip to workspace
      </a>
      <StickyNavbar
        onScrollToSection={smoothScrollTo}
        onExploreDashboard={() => openAppTab('overview')}
      />

      <HeroSection
        analysis={analysis}
        onGetStarted={() => smoothScrollTo('create-desk')}
        onExploreDashboard={() => openAppTab('overview')}
        onOpenDataTab={() => openAppTab('data')}
      />

      <LandingSection
        analysis={analysis}
        profile={profile}
        onSaveProfile={handleSaveProfile}
        onOpenTab={openAppTab}
      />

      <AppWorkspace
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        dataset={dataset}
        analysis={analysis}
        thresholds={thresholds}
        isSampleMode={isSampleMode}
        profile={profile}
        actionStatuses={actionStatuses}
        onChangeStatus={(id, status) =>
          setActionStatuses((prev) => ({ ...prev, [id]: status }))
        }
        onUploadModule={handleUploadModule}
        onClearModule={handleClearModule}
        onUpdateThresholds={setThresholds}
        onResetThresholds={() => setThresholds(DEFAULT_THRESHOLDS)}
        onReloadSample={handleReloadSample}
        onClearAll={handleClearAll}
      />

      {/* Fixed Bottom-Right Controls: Ask Overdesk + Red Glowing Guide */}
      <div className="fixed bottom-4 right-4 z-40 flex items-center gap-3">
        <AssistantWidget
          summary={chatSummary}
          firstName={profile?.firstName}
        />
        <GuideModal
          open={guideOpen}
          onOpen={() => setGuideOpen(true)}
          onClose={() => setGuideOpen(false)}
        />
      </div>
    </div>
  );
}
