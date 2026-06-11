import { useEffect, useMemo } from 'react';
import { Volume2, GraduationCap, CheckCircle2 } from 'lucide-react';
import type { WordStatus } from '../types';
import { useWordStore } from '../store/useWordStore';
import { useT } from '../i18n/useLang';

// Reproduce la pronunciación vía el endpoint TTS del diccionario gratuito.
function speak(word: string) {
  fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`)
    .then((r) => r.json())
    .then((data) => {
      const audio = data?.[0]?.phonetics?.find((p: { audio?: string }) => p.audio)?.audio;
      if (audio) new Audio(audio).play().catch(() => {});
    })
    .catch((e) => console.warn('speak:', e));
}

export function VocabularyView() {
  const t = useT();
  const { statuses, loaded, load, setStatus } = useWordStore();

  useEffect(() => { if (!loaded) load(); }, [loaded, load]);

  const { learning, known } = useMemo(() => {
    const learning: string[] = [];
    const known: string[] = [];
    for (const [word, status] of statuses) {
      if (status === 1) learning.push(word);
      else if (status === 2) known.push(word);
    }
    learning.sort();
    known.sort();
    return { learning, known };
  }, [statuses]);

  const empty = learning.length === 0 && known.length === 0;

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: '3rem 2rem' }}>
      <div style={{ maxWidth: '880px', margin: '0 auto' }}>
        <h1 style={{ fontFamily: 'var(--font-read)', fontSize: '2rem', fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--text)', margin: '0 0 2rem' }}>
          {t('vocab.title')}
        </h1>

        {empty && (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '3rem 0' }}>
            {t('vocab.empty')}
          </div>
        )}

        {learning.length > 0 && (
          <Group
            icon={<GraduationCap size={16} />}
            color="#C99A3A"
            label={t('vocab.learning')}
            count={`${learning.length} ${t('vocab.count')}`}
          >
            {learning.map((w) => (
              <WordRow key={w} word={w} status={1} onSet={setStatus} t={t} />
            ))}
          </Group>
        )}

        {known.length > 0 && (
          <Group
            icon={<CheckCircle2 size={16} />}
            color="#4ade80"
            label={t('vocab.known')}
            count={`${known.length} ${t('vocab.count')}`}
          >
            {known.map((w) => (
              <WordRow key={w} word={w} status={2} onSet={setStatus} t={t} />
            ))}
          </Group>
        )}
      </div>
    </div>
  );
}

function Group({ icon, color, label, count, children }: {
  icon: React.ReactNode; color: string; label: string; count: string; children: React.ReactNode;
}) {
  return (
    <section style={{ marginBottom: '2rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem', color }}>
        {icon}
        <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.95rem', fontWeight: 600, color: 'var(--text)' }}>{label}</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-muted)' }}>· {count}</span>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        {children}
      </div>
    </section>
  );
}

function WordRow({ word, status, onSet, t }: {
  word: string; status: WordStatus; onSet: (w: string, s: WordStatus) => void; t: (k: 'status.1' | 'status.2') => string;
}) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '0.4rem',
      background: 'var(--surface-1)', border: '1px solid var(--border)',
      borderRadius: '8px', padding: '0.35rem 0.5rem 0.35rem 0.75rem',
    }}>
      <span style={{ fontFamily: 'var(--font-read)', fontSize: '1rem', color: 'var(--text)' }}>{word}</span>
      <button onClick={() => speak(word)} title={word} style={miniBtn} aria-label="play">
        <Volume2 size={13} strokeWidth={1.75} />
      </button>
      {/* Cambia de estado: aprendiendo ↔ conocida, o desmarca a nueva */}
      <button
        onClick={() => onSet(word, status === 1 ? 2 : 1)}
        style={{ ...miniBtn, fontFamily: 'var(--font-ui)', fontSize: '0.68rem', fontWeight: 600, width: 'auto', padding: '0 0.4rem' }}
      >
        {status === 1 ? t('status.2') : t('status.1')}
      </button>
      <button onClick={() => onSet(word, 0)} style={miniBtn} aria-label="remove">✕</button>
    </div>
  );
}

const miniBtn: React.CSSProperties = {
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  width: '24px', height: '24px', borderRadius: '5px',
  border: 'none', background: 'var(--surface-2)', color: 'var(--text-muted)',
  cursor: 'pointer',
};
