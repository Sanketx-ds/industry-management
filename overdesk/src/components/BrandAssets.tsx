'use client';

import React, { useId } from 'react';

export function LogoMark({
  size = 32,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="40" height="40" rx="11" fill="#C8E37E" />
      <circle
        cx="20"
        cy="17"
        r="8"
        fill="none"
        stroke="#17382B"
        strokeWidth="3.2"
      />
      <circle cx="20" cy="17" r="2.7" fill="#17382B" />
      <path
        d="M9 30h22"
        stroke="#17382B"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function GhostMascot({
  size = 72,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const gbId = `gb-${uid}`;
  const gsId = `gs-${uid}`;
  const height = Math.round((size * 130) / 120);

  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 120 130"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={gbId} x1="60" y1="6" x2="60" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#CBE4BA" />
        </linearGradient>
        <radialGradient
          id={gsId}
          cx="0"
          cy="0"
          r="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(44 27) rotate(-22) scale(17 11)"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="60" cy="123" rx="30" ry="4.5" fill="#000000" fillOpacity="0.2" />

      <ellipse
        cx="12"
        cy="74"
        rx="10"
        ry="6.5"
        transform="rotate(-25 12 74)"
        fill={`url(#${gbId})`}
      />
      <ellipse
        cx="108"
        cy="74"
        rx="10"
        ry="6.5"
        transform="rotate(25 108 74)"
        fill={`url(#${gbId})`}
      />

      <path
        d="M18 56C18 28 34 6 60 6s42 22 42 50v48Q91.5 118 81 104T60 104T39 104T18 104Z"
        fill={`url(#${gbId})`}
      />

      <ellipse
        cx="44"
        cy="27"
        rx="17"
        ry="11"
        transform="rotate(-22 44 27)"
        fill={`url(#${gsId})`}
      />

      <ellipse cx="46" cy="52" rx="6.5" ry="8.5" fill="#17382B" />
      <circle cx="48.2" cy="48.4" r="2.3" fill="#FFFFFF" />

      <ellipse cx="74" cy="52" rx="6.5" ry="8.5" fill="#17382B" />
      <circle cx="76.2" cy="48.4" r="2.3" fill="#FFFFFF" />

      <ellipse cx="35" cy="68" rx="6" ry="3.5" fill="#C8E37E" fillOpacity="0.8" />
      <ellipse cx="85" cy="68" rx="6" ry="3.5" fill="#C8E37E" fillOpacity="0.8" />

      <path
        d="M53 67q7 9 14 0"
        stroke="#17382B"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />

      <circle
        cx="60"
        cy="89"
        r="6.5"
        stroke="#2E7D5B"
        strokeWidth="2.6"
        fill="none"
      />
      <circle cx="60" cy="89" r="2" fill="#2E7D5B" />
    </svg>
  );
}

export function SplashMonitorSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 140"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Monitor outer frame */}
      <rect
        x="16"
        y="14"
        width="148"
        height="94"
        rx="6"
        stroke="#0F100E"
        strokeWidth="4.5"
      />
      {/* Monitor inner screen border */}
      <rect
        x="26"
        y="24"
        width="128"
        height="72"
        rx="2"
        stroke="#0F100E"
        strokeWidth="2.5"
      />
      {/* Rising chart line */}
      <path
        d="M38 82 L64 62 L88 71 L126 38"
        stroke="#0F100E"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Arrow head */}
      <path
        d="M112 37 L128 36 L127 52"
        stroke="#0F100E"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Stand neck and base */}
      <path
        d="M78 108 L74 126 M102 108 L106 126 M54 126 L126 126"
        stroke="#0F100E"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
