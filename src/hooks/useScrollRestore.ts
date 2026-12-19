import { useEffect } from 'react';
import { useApp } from '@/stores/AppContext';

export function useScrollRestore(key: string, ready = true) {
  const { getScrollPosition, saveScrollPosition } = useApp();

  useEffect(() => {
    if (!ready) return;
    const savedY = getScrollPosition(key);
    if (savedY > 0) {
      requestAnimationFrame(() => {
        window.scrollTo({ top: savedY, behavior: 'instant' as ScrollBehavior });
      });
    }
    return () => {
      saveScrollPosition(key, window.scrollY);
    };
  }, [key, ready, getScrollPosition, saveScrollPosition]);
}
