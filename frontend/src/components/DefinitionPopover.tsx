import { useEffect, useRef, useCallback } from 'react';
import { Volume2 } from 'lucide-react';
import type { WordStatus } from '../types';
import type { DictionaryResult } from '../hooks/useDictionary';
import { useWordStore } from '../store/useWordStore';
import { useT } from '../i18n/useLang';

type Props = {
  word: string;
  isKey: boolean; // solo las palabras clave (marcadas por la IA) se pueden marcar new/learning/known
  anchorRect: DOMRect | null;
  dictionaryState:
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'ok'; data: DictionaryResult }
    | { status: 'error'; message: string };
  translationState:
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'ok'; translation: string }
    | { status: 'error' };
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onClose: () => void;
};

const STATUS_COLORS: Record<WordStatus, string> = {
  0: 'var(--accent)',
  1: '#C99A3A',
  2: 'var(--text-2)',
};

export function DefinitionPopover({ word, isKey, anchorRect, dictionaryState, translationState, onMouseEnter, onMouseLeave, onClose }: Props) {
  const t = useT();
  const popoverRef = useRef<HTMLDivElement>(null);
  const { getStatus, setStatus } = useWordStore();
  const status = getStatus(word);
  const statusLabel = (s: WordStatus) => t(`status.${s}` as 'status.0' | 'status.1' | 'status.2');

  // Cierra con Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const style = usePopoverPosition(anchorRect, popoverRef);

  const playPronunciation = useCallback((url: string) => {
    new Audio(url).play().catch(() => {});
  }, []);

  const audioUrl = dictionaryState.status === 'ok'
    ? dictionaryState.data.phonetics.find((p) => p.audio)?.audio
    : undefined;

  return (
    <div
      ref={popoverRef}
      role="dialog"
      aria-label={`${t('popover.def')} ${word}`}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      style={{
        ...style,
        position: 'fixed',
        zIndex: 100,
        width: '300px',
        background: 'var(--surface-2)',
        border: '1px solid var(--border-strong)',
        borderRadius: '12px',
        boxShadow: '0 12px 40px rgba(0,0,0,0.55)',
        overflow: 'hidden',
        animation: 'popIn 120ms ease',
      }}
    >
      {/* Header */}
      <div style={{ padding: '0.875rem 1rem 0.75rem', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
          <span style={{ fontFamily: 'var(--font-read)', fontSize: '1.375rem', fontWeight: 600, color: 'var(--text)' }}>
            {word}
          </span>
          {dictionaryState.status === 'ok' && dictionaryState.data.phonetic && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              {dictionaryState.data.phonetic}
            </span>
          )}
          {audioUrl && (
            <button
              onClick={() => playPronunciation(audioUrl)}
              title={t('popover.listen')}
              style={{ ...iconBtnStyle, marginLeft: 'auto' }}
            >
              <Volume2 size={15} strokeWidth={1.75} />
            </button>
          )}
        </div>

        {/* Traducción al español (siempre visible) */}
        <div style={{ marginTop: '0.5rem', minHeight: '1.2rem' }}>
          {translationState.status === 'loading' && (
            <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>…</span>
          )}
          {translationState.status === 'ok' && (
            <span style={{ fontFamily: 'var(--font-read)', fontSize: '1rem', color: 'var(--speaking-bg)', fontStyle: 'italic' }}>
              {translationState.translation.toLowerCase()}
            </span>
          )}
        </div>

        {/* Marcado de estado: solo para palabras clave */}
        {isKey && (
        <div style={{ display: 'flex', gap: '0.375rem', marginTop: '0.75rem' }}>
          {([0, 1, 2] as WordStatus[]).map((s) => (
            <button
              key={s}
              onClick={() => setStatus(word, s)}
              style={{
                flex: 1,
                padding: '0.3rem 0',
                borderRadius: '6px',
                border: `1px solid ${status === s ? STATUS_COLORS[s] : 'var(--border)'}`,
                background: status === s ? `color-mix(in srgb, ${STATUS_COLORS[s]} 16%, transparent)` : 'transparent',
                color: status === s ? STATUS_COLORS[s] : 'var(--text-muted)',
                fontFamily: 'var(--font-ui)',
                fontSize: '0.72rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 120ms',
              }}
            >
              {statusLabel(s)}
            </button>
          ))}
        </div>
        )}
      </div>

      {/* Body */}
      <div style={{ padding: '0.75rem 1rem', maxHeight: '240px', overflowY: 'auto' }}>
        {dictionaryState.status === 'loading' && (
          <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{t('popover.searching')}</span>
        )}
        {dictionaryState.status === 'error' && (
          <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{t('popover.noDef')}</span>
        )}
        {dictionaryState.status === 'ok' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {dictionaryState.data.meanings.slice(0, 3).map((m, mi) => (
              <div key={mi}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--accent)', fontStyle: 'italic', marginBottom: '0.3rem' }}>
                  {m.partOfSpeech}
                </div>
                {m.definitions.slice(0, 2).map((d, di) => (
                  <div key={di} style={{ marginBottom: '0.375rem' }}>
                    <div style={{ fontSize: '0.875rem', color: 'var(--text)', lineHeight: 1.5 }}>
                      {d.definition}
                    </div>
                    {d.example && (
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontFamily: 'var(--font-read)', fontStyle: 'italic', marginTop: '0.125rem' }}>
                        "{d.example}"
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function usePopoverPosition(anchorRect: DOMRect | null, ref: React.RefObject<HTMLDivElement | null>) {
  if (!anchorRect) return { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' };

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const popW = 300;
  const popH = ref.current?.offsetHeight ?? 320;
  const gap = 8;

  let top = anchorRect.bottom + gap;
  if (top + popH > vh - 16) top = anchorRect.top - popH - gap;

  let left = anchorRect.left + anchorRect.width / 2 - popW / 2;
  left = Math.max(12, Math.min(left, vw - popW - 12));

  return { top: `${top}px`, left: `${left}px` };
}

const iconBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: 'var(--surface-1)',
  border: '1px solid var(--border)',
  color: 'var(--text-2)',
  cursor: 'pointer',
  padding: '4px 6px',
  borderRadius: '6px',
  lineHeight: 1,
};
