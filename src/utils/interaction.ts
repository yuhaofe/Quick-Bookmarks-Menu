import type { HoverEnterSpeed } from './config';

export const HOVER_ENTER_DELAY_MS: Readonly<Record<Exclude<HoverEnterSpeed, 'off'>, number>> = {
  slow: 750,
  medium: 450,
  fast: 200,
};

export const KEYBOARD_HOVER_SUPPRESS_MS = 300;
let lastKeyboardNavAt = 0;

export function markKeyboardNavigation(now = Date.now()): void {
  lastKeyboardNavAt = now;
}

export function clearKeyboardNavigation(): void {
  lastKeyboardNavAt = 0;
}

export function isRecentKeyboardNavigation(
  now = Date.now(),
  windowMs = KEYBOARD_HOVER_SUPPRESS_MS,
): boolean {
  return lastKeyboardNavAt > 0 && now - lastKeyboardNavAt < windowMs;
}
