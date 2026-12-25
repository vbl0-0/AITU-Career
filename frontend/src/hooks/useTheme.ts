import { useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark';
// index.html reads the same key before first paint. Light is used until the user picks dark.
export const themeStorageKey = 'aitu-career.theme';

const root = document.documentElement;
const listeners = new Set<() => void>();
const current = (): Theme => root.classList.contains('dark') ? 'dark' : 'light';

function apply(theme: Theme) {
  root.classList.toggle('dark', theme === 'dark');
  listeners.forEach(listener => listener());
}

// Keep other open tabs in step.
function onStorage(event: StorageEvent) {
  if (event.key === themeStorageKey || event.key === null) apply(event.newValue === 'dark' ? 'dark' : 'light');
}

function subscribe(listener: () => void) {
  if (!listeners.size) window.addEventListener('storage', onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) window.removeEventListener('storage', onStorage);
  };
}

function setTheme(theme: Theme) {
  try { localStorage.setItem(themeStorageKey, theme); } catch { /* Switching still works without persistence. */ }
  apply(theme);
}

export function useTheme() {
  return { theme: useSyncExternalStore(subscribe, current), setTheme };
}
