'use client';

import React, { useState } from 'react';
import { BUSINESS_TYPE_TIPS } from '@/config/brand';
import type { AppTab } from '@/components/AppWorkspace';
import { LogoMark } from '@/components/BrandAssets';
import { ScrollReveal } from '@/components/ScrollReveal';
import { formatINR } from '@/lib/format';
import type { BusinessAnalysisResult, BusinessType, UserProfile } from '@/lib/types';
import { normalizeIndianMobile, validateSignupForm } from '@/lib/validation';

interface LandingSectionProps {
  analysis: BusinessAnalysisResult;
  profile: UserProfile | null;
  onSaveProfile: (profile: UserProfile) => void;
  onOpenTab: (tab: AppTab) => void;
}

const BUSINESS_TYPES: BusinessType[] = [
  'Small business',
  'Institute',
  'Industry',
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Upload your spreadsheet',
    detail:
      'Drop in CSV exports for inventory, customers, staff workload, or expenses — or explore immediately using the built-in demonstration dataset.',
  },
  {
    step: '02',
    title: 'Let OverDesk analyse your data',
    detail:
      'Pure browser-side formulas compute 7-day demand velocity, safety stock, customer churn risk, 3D shift productivity, and billing anomalies.',
  },
  {
    step: '03',
    title: 'Get meaningful insights and identify areas needing attention',
    detail:
      'Act on a single priority list ranked by rupee exposure and severity, complete with What-If stress testing and ready-to-send supplier or customer drafts.',
  },
];

export function LandingSection({
  analysis,
  profile,
  onSaveProfile,
  onOpenTab,
}: LandingSectionProps) {
  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [email, setEmail] = useState(profile?.email ?? '');
  const [businessType, setBusinessType] = useState<string>(
    profile?.businessType ?? ''
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedProfile, setSubmittedProfile] = useState<UserProfile | null>(
    profile
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const result = validateSignupForm({
      fullName,
      phone,
      email,
      businessType,
    });
    if (!result.valid) {
      setErrors(result.errors as Record<string, string>);
      return;
    }

    setErrors({});
    const cleanName = fullName.trim();
    const firstName = cleanName.split(/\s+/)[0] || cleanName;
    const nextProfile: UserProfile = {
      fullName: cleanName,
      firstName,
      phone: normalizeIndianMobile(phone),
      email: email.trim(),
      businessType: businessType as BusinessType,
      createdAt: new Date().toISOString(),
    };
    onSaveProfile(nextProfile);
    setSubmittedProfile(nextProfile);
    onOpenTab('overview');
  }

  const activeTip = submittedProfile
    ? BUSINESS_TYPE_TIPS[submittedProfile.businessType]
    : null;

  const features: Array<{
    id: AppTab;
    title: string;
    description: string;
    badge: string;
    metricLabel: string;
    icon: React.ReactNode;
    visual: React.ReactNode;
  }> = [
    {
      id: 'inventory',
      title: 'Inventory Intelligence',
      description: 'Track stock and identify shortages before best-sellers run dry.',
      badge: 'Stock & Reorder',
      metricLabel: `${analysis.inventory.stockoutCount} near stockout`,
      icon: (
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 8l-9-5-9 5v8l9 5 9-5V8z" />
          <path d="M3 8l9 5 9-5M12 13v9" />
        </svg>
      ),
      visual: (
        <div className="mt-4 space-y-1.5">
          <div className="flex items-center gap-2 text-[11px] text-[var(--od-muted)]">
            <span className="w-20 truncate">Basmati Rice</span>
            <div className="h-1.5 flex-1 bg-[var(--od-surface-alt)]">
              <div className="h-full w-[24%] bg-[var(--od-critical)]" />
            </div>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-[var(--od-muted)]">
            <span className="w-20 truncate">Tea Powder</span>
            <div className="h-1.5 flex-1 bg-[var(--od-surface-alt)]">
              <div className="h-full w-[68%] bg-[var(--od-ok)]" />
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'customers',
      title: 'Customer Analytics',
      description: 'Understand customer activity, churn risk, and RFM loyalty tiers.',
      badge: 'Retention & RFM',
      metricLabel: `${formatINR(analysis.customers.totalRevenueAtRisk)} at risk`,
      icon: (
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="9" cy="7" r="4" />
          <path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2" />
          <path d="M16 11l2 2 4-4" />
        </svg>
      ),
      visual: (
        <div className="mt-4 flex items-center gap-2 text-[11px]">
          <span className="rounded bg-[var(--od-ok-bg)] px-2 py-0.5 font-semibold text-[var(--od-ok)]">
            {analysis.customers.loyalCount} Loyal
          </span>
          <span className="rounded bg-[var(--od-warning-bg)] px-2 py-0.5 font-semibold text-[var(--od-warning)]">
            {analysis.customers.atRiskCount} At-risk
          </span>
          <span className="rounded bg-[var(--od-critical-bg)] px-2 py-0.5 font-semibold text-[var(--od-critical)]">
            {analysis.customers.lostCount} Lost
          </span>
        </div>
      ),
    },
    {
      id: 'labour',
      title: 'Labour Management',
      description:
        'Monitor employee attendance, shifts, wages and productivity in interactive 3D.',
      badge: '3D Workforce Suite',
      metricLabel: '160 staff · 94.6% attendance',
      icon: (
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 3" />
        </svg>
      ),
      visual: (
        <div className="mt-4">
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-[var(--od-surface-alt)]">
            <div className="bg-[#2E7D5B]" style={{ width: '46%' }} />
            <div className="bg-[#839F14]" style={{ width: '34%' }} />
            <div className="bg-[#17382B]" style={{ width: '20%' }} />
          </div>
          <p className="mt-1.5 text-[11px] text-[var(--od-muted)]">
            Morning 46% · Afternoon 34% · Night 20%
          </p>
        </div>
      ),
    },
    {
      id: 'expenses',
      title: 'Expense Management',
      description: 'Analyse spending, duplicate invoices, and 30-day financial patterns.',
      badge: 'Spend Audit',
      metricLabel: `${analysis.expenses.anomalies.length} anomalies flagged`,
      icon: (
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 19h16M7 15v-4M12 15V7M17 15v-6" />
        </svg>
      ),
      visual: (
        <div className="mt-4 flex h-7 items-end gap-1.5" aria-hidden="true">
          {[38, 52, 46, 84, 62, 71].map((h) => (
            <div
              key={h}
              className="flex-1 rounded-t bg-[#17382B]/80 dark:bg-[#C8E37E]/75"
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
      ),
    },
  ];

  return (
    <div className="w-full bg-[var(--od-page)] text-[var(--od-text)]">
      {/* 3. INTERACTIVE FEATURE SECTION */}
      <section
        id="features"
        aria-label="Core platform capabilities"
        className="mx-auto max-w-7xl border-b border-[var(--od-border)] px-5 py-20 sm:px-8 lg:py-24"
      >
        <ScrollReveal>
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--od-ok)]">
                Connected intelligence
              </p>
              <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-[var(--od-ink)] sm:text-4xl">
                Four desks.{' '}
                <span className="font-serif-accent font-semibold italic">
                  One operational pulse.
                </span>
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-[var(--od-muted)]">
              Click any module below to jump straight into its live interactive
              charts, anomaly tables, and actionable rupee estimates.
            </p>
          </div>
        </ScrollReveal>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {features.map((feat, idx) => (
            <ScrollReveal key={feat.id} delayMs={idx * 70}>
              <button
                type="button"
                onClick={() => onOpenTab(feat.id)}
                className="saas-card-3d group flex h-full w-full cursor-pointer flex-col justify-between rounded-xl border border-[var(--od-border)] bg-[var(--od-surface)] p-6 text-left hover:border-[#2E7D5B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--od-ink)]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#17382B] text-[#C8E37E] transition-transform duration-200 group-hover:scale-105">
                      {feat.icon}
                    </div>
                    <span className="rounded-full border border-[var(--od-border)] bg-[var(--od-page)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--od-muted)]">
                      {feat.badge}
                    </span>
                  </div>

                  <h3 className="font-display mt-5 text-lg font-bold text-[var(--od-ink)]">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--od-muted)]">
                    {feat.description}
                  </p>
                  {feat.visual}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[var(--od-border)] pt-3.5 text-xs">
                  <span className="font-semibold tabular-nums text-[var(--od-ink)]">
                    {feat.metricLabel}
                  </span>
                  <span className="font-semibold text-[var(--od-ok)] transition-transform group-hover:translate-x-1">
                    Open →
                  </span>
                </div>
              </button>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* 4. HOW IT WORKS */}
      <section
        id="how-it-works"
        aria-label="How OverDesk works"
        className="mx-auto max-w-7xl border-b border-[var(--od-border)] px-5 py-20 sm:px-8 lg:py-24"
      >
        <ScrollReveal>
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--od-ok)]">
              Zero migration
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-[var(--od-ink)] sm:text-4xl">
              From raw CSVs to clear action in three steps.
            </h2>
          </div>
        </ScrollReveal>

        <div className="relative mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {HOW_IT_WORKS.map((item, idx) => (
            <ScrollReveal key={item.step} delayMs={idx * 90}>
              <div className="saas-card-3d relative h-full rounded-xl border border-[var(--od-border)] bg-[var(--od-surface)] p-6">
                <div className="flex items-center justify-between">
                  <span className="font-display inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#C8E37E] text-sm font-bold tabular-nums text-[#17382B]">
                    {item.step}
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--od-muted)]">
                    Step {idx + 1} of 3
                  </span>
                </div>
                <h3 className="font-display mt-5 text-xl font-bold text-[var(--od-ink)]">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--od-muted)]">
                  {item.detail}
                </p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* ABOUT + CREATE YOUR DESK */}
      <section
        id="about"
        aria-label="About OverDesk and create your workspace"
        className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24"
      >
        <div id="create-desk" className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <ScrollReveal>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--od-ok)]">
                About OverDesk
              </p>
              <h2 className="font-display mt-2 text-3xl font-bold tracking-tight text-[var(--od-ink)] sm:text-4xl">
                Built to sit above spreadsheets,{' '}
                <span className="font-serif-accent font-semibold italic">
                  not replace your ERP.
                </span>
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[var(--od-muted)]">
                OverDesk is a fast browser-based intelligence layer for small
                businesses, institutes, and industrial units. Personalize your desk
                below so terminology, guidance, and assistant answers match your
                operation.
              </p>

              {submittedProfile && activeTip && (
                <div
                  role="status"
                  className="mt-6 rounded-lg border-l-4 border-[var(--od-ok)] bg-[var(--od-ok-bg)] p-4"
                >
                  <p className="font-display text-base font-bold text-[var(--od-ink)]">
                    Welcome, {submittedProfile.firstName}
                  </p>
                  <p className="mt-1 text-sm text-[var(--od-text)]">{activeTip}</p>
                </div>
              )}
            </ScrollReveal>
          </div>

          <ScrollReveal delayMs={90} className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="saas-card-3d rounded-2xl border border-[var(--od-border)] bg-[var(--od-surface)] p-6 sm:p-8"
            >
              <h3 className="font-display text-xl font-bold text-[var(--od-ink)]">
                Create your desk
              </h3>
              <p className="mt-1 text-xs text-[var(--od-muted)]">
                Instant setup — no password or database account needed.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="od-fullname"
                    className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--od-muted)]"
                  >
                    Full name
                  </label>
                  <input
                    id="od-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (errors.fullName) setErrors((p) => ({ ...p, fullName: '' }));
                    }}
                    placeholder="Ananya Sharma"
                    aria-invalid={Boolean(errors.fullName)}
                    aria-describedby={errors.fullName ? 'err-fullname' : undefined}
                    className="mt-2 w-full rounded-md border border-[var(--od-border)] bg-[var(--od-page)] px-3.5 py-2.5 text-sm text-[var(--od-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--od-ink)]"
                  />
                  {errors.fullName && (
                    <p
                      id="err-fullname"
                      className="mt-1.5 text-xs font-medium text-[var(--od-critical)]"
                    >
                      {errors.fullName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="od-phone"
                    className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--od-muted)]"
                  >
                    Phone number
                  </label>
                  <input
                    id="od-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (errors.phone) setErrors((p) => ({ ...p, phone: '' }));
                    }}
                    placeholder="+91 98765 43210"
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={errors.phone ? 'err-phone' : undefined}
                    className="mt-2 w-full rounded-md border border-[var(--od-border)] bg-[var(--od-page)] px-3.5 py-2.5 text-sm text-[var(--od-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--od-ink)]"
                  />
                  {errors.phone && (
                    <p
                      id="err-phone"
                      className="mt-1.5 text-xs font-medium text-[var(--od-critical)]"
                    >
                      {errors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="od-email"
                    className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--od-muted)]"
                  >
                    Email
                  </label>
                  <input
                    id="od-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((p) => ({ ...p, email: '' }));
                    }}
                    placeholder="ananya@bluevalley.in"
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'err-email' : undefined}
                    className="mt-2 w-full rounded-md border border-[var(--od-border)] bg-[var(--od-page)] px-3.5 py-2.5 text-sm text-[var(--od-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--od-ink)]"
                  />
                  {errors.email && (
                    <p
                      id="err-email"
                      className="mt-1.5 text-xs font-medium text-[var(--od-critical)]"
                    >
                      {errors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="od-btype"
                    className="block text-xs font-semibold uppercase tracking-[0.1em] text-[var(--od-muted)]"
                  >
                    Business type
                  </label>
                  <select
                    id="od-btype"
                    value={businessType}
                    onChange={(e) => {
                      setBusinessType(e.target.value);
                      if (errors.businessType) {
                        setErrors((p) => ({ ...p, businessType: '' }));
                      }
                    }}
                    aria-invalid={Boolean(errors.businessType)}
                    aria-describedby={errors.businessType ? 'err-btype' : undefined}
                    className="mt-2 w-full rounded-md border border-[var(--od-border)] bg-[var(--od-page)] px-3.5 py-2.5 text-sm text-[var(--od-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--od-ink)]"
                  >
                    <option value="">Select type</option>
                    {BUSINESS_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  {errors.businessType && (
                    <p
                      id="err-btype"
                      className="mt-1.5 text-xs font-medium text-[var(--od-critical)]"
                    >
                      {errors.businessType}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-6 flex flex-col items-start justify-between gap-4 border-t border-[var(--od-border)] pt-5 sm:flex-row sm:items-center">
                <p className="text-xs text-[var(--od-muted)]">
                  Your details stay in this browser.
                </p>
                <button
                  type="submit"
                  className="cursor-pointer rounded-md bg-[#17382B] px-6 py-3 text-sm font-semibold text-[#C8E37E] transition-all hover:-translate-y-0.5 hover:bg-[#214c3b] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--od-ink)]"
                >
                  Save & open my desk →
                </button>
              </div>
            </form>
          </ScrollReveal>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--od-border)] px-5 py-6 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div className="inline-flex items-center gap-2.5">
            <LogoMark size={26} />
            <span className="font-display text-sm font-semibold text-[var(--od-ink)]">
              OverDesk.com — One desk, your whole business.
            </span>
          </div>
          <p className="text-xs text-[var(--od-muted)]">
            Overdesk analyzes the files you upload and does not replace an ERP.
          </p>
        </div>
      </footer>
    </div>
  );
}
