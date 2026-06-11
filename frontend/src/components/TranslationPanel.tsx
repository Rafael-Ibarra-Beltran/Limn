import { useEffect, useState } from 'react';
import { Languages } from 'lucide-react';
import { fetchTranslations } from '../lib/api';
import { useT } from '../i18n/useLang';

interface TranslationPanelProps {
  timingsFile: string;
  // Índice de la oración que la voz está leyendo (-1 si ninguna todavía)
  activeSentenceIndex: number;
}

// Panel fijo sobre la barra de reproducción: muestra la traducción al español
// de la oración activa (estilo Beelinguapp). Las traducciones se piden al
// backend la primera vez (cacheadas en disco por texto).
export function TranslationPanel({ timingsFile, activeSentenceIndex }: TranslationPanelProps) {
  const t = useT();
  const [translations, setTranslations] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Recuerda la última oración activa para no dejar el panel vacío en pausas.
  const [lastIndex, setLastIndex] = useState(-1);

  useEffect(() => {
    let cancelled = false;
    setTranslations(null);
    setError(null);
    setLastIndex(-1);
    fetchTranslations(timingsFile)
      .then((tr) => { if (!cancelled) setTranslations(tr); })
      .catch((e: unknown) => { if (!cancelled) setError(String(e)); });
    return () => { cancelled = true; };
  }, [timingsFile]);

  useEffect(() => {
    if (activeSentenceIndex >= 0) setLastIndex(activeSentenceIndex);
  }, [activeSentenceIndex]);

  let content: React.ReactNode;
  if (error) {
    content = <span style={{ color: 'var(--text-muted)' }}>{t('trans.error')}</span>;
  } else if (!translations) {
    content = <span style={{ color: 'var(--text-muted)' }}>{t('trans.loading')}</span>;
  } else if (lastIndex >= 0 && lastIndex < translations.length) {
    content = translations[lastIndex];
  } else {
    content = <span style={{ color: 'var(--text-muted)' }}>{t('trans.idle')}</span>;
  }

  return (
    <div
      aria-live="polite"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        padding: '0.75rem 1.5rem',
        borderTop: '1px solid var(--border)',
        background: 'var(--surface-1)',
        flexShrink: 0,
        minHeight: '3.25rem',
      }}
    >
      <Languages size={16} strokeWidth={1.75} style={{ color: 'var(--accent)', flexShrink: 0 }} />
      <p style={{
        margin: 0,
        fontFamily: 'var(--font-read)',
        fontSize: '0.95rem',
        lineHeight: 1.5,
        color: 'var(--text-2)',
      }}>
        {content}
      </p>
    </div>
  );
}
