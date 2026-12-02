import { useSyncExternalStore } from 'react';

import { Env } from '@/config/env';

/**
 * Confetti, callable from anywhere: `celebrate()`. The CelebrationHost mounted
 * at the app root plays it over every screen, so it keeps going even when the
 * screen that asked for it changes (signing in moves straight on to Home).
 * Off when EXPO_PUBLIC_CELEBRATIONS=false.
 */
let playing = 0; // id of the current burst; 0 = none
let nextId = 1;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function celebrate() {
  if (!Env.celebrations) return;
  playing = nextId++;
  emit();
}

/** Called by the host when the animation has played out. */
export function celebrationDone(id: number) {
  if (playing !== id) return;
  playing = 0;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useCelebration() {
  return useSyncExternalStore(subscribe, () => playing);
}
