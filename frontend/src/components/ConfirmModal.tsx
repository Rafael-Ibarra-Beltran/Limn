import { useEffect, useRef } from 'react';
import { useT } from '../i18n/useLang';

type Props = {
  title: string;
  message: string;
  /** Detalle resaltado (p.ej. el título del texto a borrar) */
  highlight?: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

// Modal de confirmación centrado, coherente con DESIGN.md (surface-2, hairline, popIn).
export function ConfirmModal({ title, message, highlight, confirmLabel, danger = false, onConfirm, onCancel }: Props) {
  const t = useT();
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelRef.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onCancel();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 100,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(0,0,0,0.55)',
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        style={{
          width: '400px', maxWidth: 'calc(100vw - 2rem)',
          background: 'var(--surface-2)',
          border: '1px solid var(--border-strong)',
          borderRadius: '12px',
          boxShadow: '0 12px 40px rgba(0,0,0,0.55)',
          animation: 'popIn 120ms ease',
          overflow: 'hidden',
        }}
      >
        <div style={{ padding: '1.25rem 1.5rem 1rem' }}>
          <h2
            id="confirm-modal-title"
            style={{ margin: 0, fontFamily: 'var(--font-ui)', fontSize: '1rem', fontWeight: 600, color: 'var(--text)' }}
          >
            {title}
          </h2>
          {highlight && (
            <p style={{
              margin: '0.75rem 0 0', padding: '0.5rem 0.75rem',
              background: 'var(--surface-1)', border: '1px solid var(--border)', borderRadius: '7px',
              fontFamily: 'var(--font-read)', fontStyle: 'italic', fontSize: '0.9375rem',
              color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>
              {highlight}
            </p>
          )}
          <p style={{ margin: '0.75rem 0 0', fontFamily: 'var(--font-ui)', fontSize: '0.875rem', lineHeight: 1.6, color: 'var(--text-2)' }}>
            {message}
          </p>
        </div>
        <div style={{
          display: 'flex', justifyContent: 'flex-end', gap: '0.625rem',
          padding: '0.875rem 1.5rem', borderTop: '1px solid var(--border)',
        }}>
          <button
            ref={cancelRef}
            onClick={onCancel}
            style={{
              padding: '0.45rem 1rem', borderRadius: '7px',
              border: '1px solid var(--border)', background: 'transparent',
              color: 'var(--text-2)', fontFamily: 'var(--font-ui)', fontSize: '0.875rem', fontWeight: 500,
              cursor: 'pointer', transition: 'border-color 120ms, color 120ms',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--border-strong)'; e.currentTarget.style.color = 'var(--text)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-2)'; }}
          >
            {t('common.cancel')}
          </button>
          <button
            onClick={onConfirm}
            style={{
              padding: '0.45rem 1rem', borderRadius: '7px', border: 'none',
              background: danger ? 'var(--danger)' : 'var(--accent)',
              color: '#fff', fontFamily: 'var(--font-ui)', fontSize: '0.875rem', fontWeight: 600,
              cursor: 'pointer', transition: 'filter 120ms',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.filter = 'brightness(1.12)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.filter = 'none'; }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
