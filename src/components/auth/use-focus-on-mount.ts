import { useEffect, type RefObject } from 'react';
import type { TextInput } from 'react-native';

/**
 * Focuses an input once it can take focus. `autoFocus` alone misses on the
 * web: Reanimated's entering animations keep the content `visibility: hidden`
 * for their first frames, and a hidden input can't be focused — so keep trying
 * for a couple of seconds, stopping as soon as it's focused.
 */
export function useFocusOnMount(ref: RefObject<TextInput | null>, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    let tries = 0;
    const timer = setInterval(() => {
      const input = ref.current;
      tries += 1;
      if (input?.isFocused() || tries > 25) {
        clearInterval(timer);
        return;
      }
      input?.focus();
    }, 120);
    return () => clearInterval(timer);
  }, [ref, enabled]);
}
