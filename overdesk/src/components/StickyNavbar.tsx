'use client';

import React, { useState } from 'react';
import { LogoMark } from '@/components/BrandAssets';

export function StickyNavbar({
  onScrollToSection,
  onExploreDashboard,
}: {
  onScrollToSection: (id: string) => void;
  onExploreDashboard: () => void;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { label: 'Features', id: 'features' },
    { label: 'How It Works', id: 'how-it-works' },
    { label: 'About', id: 'about' },
  ];

  function handleNavClick(id: string) {
    setMobileOpen(false);
    onScrollToSection(id);
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-[#090E0C]/85 text-white backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
        <a
          href="#hero"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('hero');
          }}
          className="inline-flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8E37E]"
        >
          <LogoMark size={30} />
          <span className="font-display text-lg font-semibold tracking-tight text-white">
            Over<span className="text-[#C8E37E]">Desk</span>
            <span className="text-xs font-normal text-white/60">.com</span>
          </span>
        </a>

        {/* Desktop Nav */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 md:flex"
        >
          {navItems.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => {
                e.preventDefault();
                handleNavClick(item.id);
              }}
              className="text-sm font-medium text-white/75 transition-colors hover:text-[#C8E37E] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8E37E]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <button
            type="button"
            onClick={onExploreDashboard}
            className="cursor-pointer px-3 py-2 text-xs font-semibold text-white/80 transition-colors hover:text-[#C8E37E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8E37E]"
          >
            Dashboard
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('create-desk')}
            className="cursor-pointer rounded-md bg-[#C8E37E] px-4 py-2 text-xs font-semibold text-[#17382B] transition-all hover:bg-[#d7ee99] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8E37E]"
          >
            Get Started
          </button>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
          className="cursor-pointer border border-white/20 px-3 py-1.5 text-xs font-semibold text-white md:hidden"
        >
          {mobileOpen ? 'Close' : 'Menu'}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#0B120F] px-5 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            {navItems.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(item.id);
                }}
                className="text-sm font-medium text-white/85 hover:text-[#C8E37E]"
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onExploreDashboard();
              }}
              className="text-left text-sm font-medium text-[#C8E37E]"
            >
              Explore Dashboard
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('create-desk')}
              className="mt-1 cursor-pointer rounded-md bg-[#C8E37E] px-4 py-2.5 text-center text-xs font-semibold text-[#17382B]"
            >
              Get Started
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
