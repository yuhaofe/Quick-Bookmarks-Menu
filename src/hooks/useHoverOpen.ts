import { useCallback, useEffect, useRef } from 'preact/hooks';
import type { HoverEnterSpeed } from '../utils/config';
import { HOVER_ENTER_DELAY_MS } from '../utils/interaction';

interface UseHoverOpenOptions {
  speed: HoverEnterSpeed;
  enabled: boolean;
  onOpen: () => void;
  shouldSuppress?: () => boolean;
}

export function useHoverOpen({ speed, enabled, onOpen, shouldSuppress }: UseHoverOpenOptions) {
  const timeoutRef = useRef<number | null>(null);
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;
  const shouldSuppressRef = useRef(shouldSuppress);
  shouldSuppressRef.current = shouldSuppress;

  const cancel = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  useEffect(() => cancel, [cancel]);

  const handleMouseOver = useCallback(() => {
    if (!enabled || speed === 'off' || shouldSuppressRef.current?.()) {
      return;
    }
    cancel();
    timeoutRef.current = window.setTimeout(() => {
      timeoutRef.current = null;
      onOpenRef.current();
    }, HOVER_ENTER_DELAY_MS[speed]);
  }, [enabled, speed, cancel]);

  return { handleMouseOver, handleMouseOut: cancel };
}
