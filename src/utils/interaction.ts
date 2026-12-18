import type { HoverEnterSpeed } from './config';

export const HOVER_ENTER_DELAY_MS: Readonly<Record<Exclude<HoverEnterSpeed, 'off'>, number>> = {
  slow: 750,
  medium: 450,
  fast: 200,
};
