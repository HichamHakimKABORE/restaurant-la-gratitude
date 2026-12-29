'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useBodyScrollLock } from '@/lib/use-body-scroll-lock';
import { CloseIcon } from './Icons';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warning';
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Oui, confirmer',
  cancelLabel = 'Non, annuler',
  tone = 'danger',
  busy = false,
  onConfirm,
  onCancel
}: ConfirmDialogProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, busy, onCancel]);

  if (!mounted || !open || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100001] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overscroll-none"
      onClick={() => {
        if (!busy) onCancel();
      }}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-message"
    >
      <div
        className={`w-full max-w-sm bg-[#fffcf7] text-[#2b1810] rounded-2xl shadow-2xl border-2 p-5 space-y-4 ${
          tone === 'danger' ? 'border-rose-700' : 'border-[#eab308]'
        }`}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h3
              id="confirm-dialog-title"
              className={`font-extrabold text-base leading-snug ${
                tone === 'danger' ? 'text-rose-800' : 'text-[#881313]'
              }`}
            >
              {title}
            </h3>
            <p
              id="confirm-dialog-message"
              className="text-xs sm:text-sm text-stone-700 leading-relaxed"
            >
              {message}
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            aria-label="Fermer"
            onClick={onCancel}
            className="w-7 h-7 rounded-full bg-stone-100 hover:bg-stone-200 disabled:opacity-50 text-stone-600 flex items-center justify-center shrink-0"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-stone-200">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="touch-manipulation py-2.5 px-3 rounded-xl bg-stone-100 hover:bg-stone-200 active:scale-95 disabled:opacity-50 text-stone-800 font-extrabold text-xs sm:text-sm transition"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`touch-manipulation py-2.5 px-3 rounded-xl active:scale-95 disabled:opacity-50 text-white font-extrabold text-xs sm:text-sm shadow transition ${
              tone === 'danger'
                ? 'bg-rose-700 hover:bg-rose-800'
                : 'bg-[#881313] hover:bg-[#680e0e]'
            }`}
          >
            {busy ? 'En cours...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
