import { useEffect } from 'react';
import { useAppStore } from '@/stores/useAppStore';

/**
 * NAV-06 — Keyboard shortcuts:
 *  - Escape       → go back
 *  - Ctrl/Cmd + K → open search callback
 */
export function useKeyboardNav(onSearch?: () => void) {
  const goBack = useAppStore((s) => s.goBack);
  const canGoBack = useAppStore((s) => s.canGoBack);

  useEffect(() => {
    function handler(e: KeyboardEvent) {
      // Ctrl+K or Cmd+K → trigger search
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        onSearch?.();
        return;
      }
      // Escape → go back (only if no modal/dialog is open)
      if (e.key === 'Escape' && canGoBack) {
        const openDialog = document.querySelector('[data-state="open"][role="dialog"]');
        if (!openDialog) {
          e.preventDefault();
          goBack();
        }
      }
    }
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [goBack, canGoBack, onSearch]);
}
