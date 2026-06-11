import { useEffect, useRef, useState } from 'react';
import {
  useReaderPrefsStore,
  FONT_VALUES,
  SIZE_VALUES,
  COLOR_VALUES,
  type ReaderFont,
  type ReaderSize,
  type ReaderColor,
} from '../store/useReaderPrefsStore';
import { useT } from '../i18n/useLang';

// Botón "Aa" de la barra del lector + popover con los ajustes de tipografía:
// fuente, tamaño y color de letra (3 opciones cada uno).

export function ReaderSettingsButton() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Cerrar con clic fuera o Escape
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={wrapRef} style={{ position: 'relative', marginLeft: 'auto' }}>
      <button
        onClick={() => setOpen((o) => !o)}
        title={t('reader.typography')}
        aria-label={t('reader.typography')}
        aria-expanded={open}
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '0.35rem 0.7rem', borderRadius: '7px',
          border: `1px solid ${open ? 'var(--accent)' : 'var(--border)'}`,
          background: 'transparent',
          color: open ? 'var(--accent)' : 'var(--text-2)',
          fontFamily: 'var(--font-read)', fontSize: '0.875rem', fontWeight: 600,
          cursor: 'pointer', transition: 'border-color 120ms, color 120ms',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent)'; }}
        onMouseLeave={(e) => { if (!open) { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-2)'; } }}
      >
        Aa
      </button>

      {open && <ReaderSettingsPopover />}
    </div>
  );
}

function ReaderSettingsPopover() {
  const t = useT();
  const { font, size, color, setFont, setSize, setColor } = useReaderPrefsStore();

  return (
    <div
      role="dialog"
      aria-label={t('reader.typography')}
      style={{
        position: 'absolute',
        top: 'calc(100% + 8px)',
        right: 0,
        zIndex: 50,
        width: '264px',
        padding: '0.875rem',
        background: 'var(--surface-1)',
        border: '1px solid var(--border)',
        borderRadius: '10px',
        boxShadow: '0 8px 28px rgba(0, 0, 0, 0.45)',
        animation: 'popIn 140ms ease',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.875rem',
      }}
    >
      <Row label={t('reader.font')}>
        {(Object.keys(FONT_VALUES) as ReaderFont[]).map((f) => (
          <OptionBtn key={f} active={font === f} onClick={() => setFont(f)} label={t(`reader.font.${f}` as Parameters<typeof t>[0])}>
            <span style={{ fontFamily: FONT_VALUES[f], fontSize: '0.9rem' }}>Aa</span>
          </OptionBtn>
        ))}
      </Row>

      <Row label={t('reader.fontSize')}>
        {(Object.keys(SIZE_VALUES) as ReaderSize[]).map((s) => (
          <OptionBtn key={s} active={size === s} onClick={() => setSize(s)} label={t(`reader.size.${s}` as Parameters<typeof t>[0])}>
            <span style={{
              fontFamily: 'var(--font-read)',
              fontSize: s === 'sm' ? '0.75rem' : s === 'md' ? '0.95rem' : '1.15rem',
              lineHeight: 1,
            }}>
              A
            </span>
          </OptionBtn>
        ))}
      </Row>

      <Row label={t('reader.textColor')}>
        {(Object.keys(COLOR_VALUES) as ReaderColor[]).map((c) => (
          <OptionBtn key={c} active={color === c} onClick={() => setColor(c)} label={t(`reader.color.${c}` as Parameters<typeof t>[0])}>
            <span style={{
              width: '14px', height: '14px', borderRadius: '50%',
              background: COLOR_VALUES[c],
              border: '1px solid var(--border-strong)',
              display: 'inline-block',
            }} />
          </OptionBtn>
        ))}
      </Row>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div style={{
        fontFamily: 'var(--font-mono)', fontSize: '0.65rem', fontWeight: 600,
        letterSpacing: '0.06em', textTransform: 'uppercase',
        color: 'var(--text-muted)', marginBottom: '0.4rem',
      }}>
        {label}
      </div>
      <div role="group" aria-label={label} style={{ display: 'flex', gap: '6px' }}>
        {children}
      </div>
    </div>
  );
}

function OptionBtn({ active, onClick, label, children }: {
  active: boolean;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      title={label}
      style={{
        flex: 1,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        gap: '3px',
        padding: '0.45rem 0.25rem',
        borderRadius: '7px',
        border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
        background: active ? 'var(--accent-weak)' : 'transparent',
        color: active ? 'var(--accent)' : 'var(--text-2)',
        cursor: 'pointer',
        transition: 'border-color 120ms, color 120ms, background-color 120ms',
      }}
      onMouseEnter={(e) => { if (!active) e.currentTarget.style.borderColor = 'var(--border-strong)'; }}
      onMouseLeave={(e) => { if (!active) e.currentTarget.style.borderColor = 'var(--border)'; }}
    >
      {children}
      <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.65rem', fontWeight: 500 }}>{label}</span>
    </button>
  );
}
