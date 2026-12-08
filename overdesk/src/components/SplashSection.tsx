'use client';

import React from 'react';
import { TEAM_LABEL } from '@/config/brand';
import { LogoMark, SplashMonitorSvg } from '@/components/BrandAssets';

export function SplashSection({ onContinue }: { onContinue: () => void }) {
  return (
    <section
      id="splash"
      aria-label="Overdesk introduction"
      className="relative flex h-[100dvh] min-h-[600px] w-full flex-col justify-between overflow-hidden px-5 py-6 sm:px-10 sm:py-8"
      style={{
        background:
          'linear-gradient(180deg, #839F14 0%, #5B6E19 35%, #3B461F 65%, #232420 100%)',
      }}
    >
      {/* Top Bar */}
      <div className="splash-fade relative z-10 flex items-center justify-between">
        <a
          href="#landing"
          onClick={(e) => {
            e.preventDefault();
            onContinue();
          }}
          aria-label="Go to Overdesk overview"
          className="inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5F1EE]"
        >
          <LogoMark size={28} />
        </a>
        <span className="font-splash text-xs font-semibold tracking-[0.22em] uppercase text-[#3E2415] sm:text-sm">
          {TEAM_LABEL}
        </span>
      </div>

      {/* Center Wordmark & Subcopy */}
      <div className="splash-fade relative z-10 mx-auto flex max-w-5xl flex-col items-center text-center">
        <h1
          aria-label="Overdesk"
          className="font-splash relative z-10 select-none text-white leading-[0.95] tracking-[-0.02em]"
          style={{ fontSize: 'clamp(3rem, 9vw, 7.5rem)' }}
        >
          <span className="relative inline-block">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -left-[0.16em] top-[0.05em] -z-10 h-[0.96em] w-[0.96em] rounded-full bg-[#C9D1DC]"
            />
            <span>Ov</span>
          </span>
          <span>er</span>
          <span className="inline-block border-b-[1.5px] border-white/95 pb-[0.04em] leading-[0.9]">
            DESK.com
          </span>
        </h1>

        <p className="font-splash mt-6 text-xs tracking-[0.28em] uppercase text-white sm:mt-8 sm:text-sm md:text-base">
          ONE DESK FOR BUSINESS
        </p>

        <p className="mt-4 max-w-xl text-sm text-white/75 sm:text-base">
          Upload your spreadsheets. See what needs attention today.
        </p>

        <p className="mt-2 text-xs tracking-[0.14em] text-white/65 sm:text-sm">
          Stock · Customers · Staff · Spending
        </p>
      </div>

      {/* Bottom Row: quiet footnote left, square cream CTA center, monitor SVG right */}
      <div className="splash-fade relative z-10 grid grid-cols-1 items-end gap-4 sm:grid-cols-3">
        <p className="order-3 text-center text-xs text-white/70 sm:order-1 sm:text-left">
          Free to try · Files are analyzed in your browser
        </p>

        <div className="order-1 flex justify-center sm:order-2">
          <button
            type="button"
            onClick={onContinue}
            className="font-splash cursor-pointer rounded-none bg-[#F5F1EE] px-7 py-3.5 text-xs font-semibold tracking-[0.2em] uppercase text-[#5A2E1F] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5F1EE] sm:px-9 sm:py-4 sm:text-sm"
          >
            CONTINUE →
          </button>
        </div>

        <div className="order-2 flex justify-end sm:order-3">
          <SplashMonitorSvg className="h-auto w-[96px] shrink-0 sm:w-[180px]" />
        </div>
      </div>
    </section>
  );
}
