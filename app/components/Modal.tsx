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
      <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
        <div
          className={cn(
            modalStyles.content,
            large && 'max-w-2xl w-full mx-4',
            !large && 'max-w-md w-full mx-4',
            'pointer-events-auto'
          )}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          {title && (
            <div className={modalStyles.header}>
              <h2 className={modalStyles.title}>{title}</h2>
              <button
                onClick={onClose}
                className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors"
              >
                <svg
                  className="w-6 h-6"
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
          <div className={modalStyles.body}>{children}</div>

          {/* Footer */}
          {footer && <div className={modalStyles.footer}>{footer}</div>}
        </div>
      </div>
    </>
  );
};

export default Modal;
