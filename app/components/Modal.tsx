'use client';

import React from 'react';
import { modalStyles, cn } from '@/lib/design-system';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  large?: boolean;
}

/**
 * Reusable Modal Component - Manus Design System
 *
 * Usage:
 * <Modal open={isOpen} onClose={handleClose} title="Dialog">
 *   Modal content here
 * </Modal>
 */
export const Modal = ({
  open,
  onClose,
  title,
  children,
  footer,
  large = false,
}: ModalProps) => {
  React.useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [open]);

  if (!open) return null;

  return (
    <>
      {/* Overlay */}
      <div className={modalStyles.overlay} onClick={onClose} />

      {/* Modal Container */}
      <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none p-4 sm:p-6">
        <div
          className={cn(
            modalStyles.content,
            large && 'max-w-2xl w-full',
            !large && 'max-w-md w-full',
            'pointer-events-auto max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] flex flex-col p-4 sm:p-6 shadow-xl'
          )}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          {title && (
            <div className="flex items-center justify-between pb-3 border-b border-[var(--color-hairline)] mb-4 shrink-0">
              <h2 className={modalStyles.title}>{title}</h2>
              <button
                onClick={onClose}
                className="w-11 h-11 -mr-2 flex items-center justify-center rounded-lg text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--color-surface-strong)] transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
          )}

          {/* Body */}
          <div className="text-[var(--color-body)] text-sm leading-relaxed overflow-y-auto pr-1">{children}</div>

          {/* Footer */}
          {footer && <div className="flex items-center gap-3 justify-end mt-4 pt-3 border-t border-[var(--color-hairline)] shrink-0">{footer}</div>}
        </div>
      </div>
    </>
  );
};

export default Modal;
