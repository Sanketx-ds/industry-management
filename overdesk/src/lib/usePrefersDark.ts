'use client';

import { useSyncExternalStore } from 'react';

function subscribeDark(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
}

function getDarkSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function usePrefersDark(): boolean {
  return useSyncExternalStore(subscribeDark, getDarkSnapshot, () => false);
}
