'use client';

import { useEffect } from 'react';

let activeLocksCount = 0;
let savedScrollY = 0;
let savedBodyStyles: {
  position: string;
  top: string;
  left: string;
  right: string;
  width: string;
  overflow: string;
} | null = null;
let savedHtmlOverflow = '';

/**
 * Verrouille réellement le défilement de l'arrière-plan (molette souris + tactile iOS/Android)
 * tant qu'au moins une fenêtre modale ou une lightbox est ouverte.
 */
export function useBodyScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    if (activeLocksCount === 0) {
      savedScrollY = window.scrollY;
      savedBodyStyles = {
        position: document.body.style.position,
        top: document.body.style.top,
        left: document.body.style.left,
        right: document.body.style.right,
        width: document.body.style.width,
        overflow: document.body.style.overflow
      };
      savedHtmlOverflow = document.documentElement.style.overflow;

      document.documentElement.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.top = `-${savedScrollY}px`;
      document.body.style.left = '0';
      document.body.style.right = '0';
      document.body.style.width = '100%';
      document.body.style.overflow = 'hidden';
    }
    activeLocksCount += 1;

    return () => {
      activeLocksCount = Math.max(0, activeLocksCount - 1);
      if (activeLocksCount === 0 && savedBodyStyles) {
        document.documentElement.style.overflow = savedHtmlOverflow;
        document.body.style.position = savedBodyStyles.position;
        document.body.style.top = savedBodyStyles.top;
        document.body.style.left = savedBodyStyles.left;
        document.body.style.right = savedBodyStyles.right;
        document.body.style.width = savedBodyStyles.width;
        document.body.style.overflow = savedBodyStyles.overflow;
        const restoreY = savedScrollY;
        savedBodyStyles = null;
        window.scrollTo(0, restoreY);
      }
    };
  }, [locked]);
}
