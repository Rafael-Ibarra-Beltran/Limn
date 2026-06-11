import { useEffect, useMemo, useState } from 'react';
import { Flame, CheckCircle2, GraduationCap, Plus, Trash2, Play } from 'lucide-react';
import type { LibraryEntry } from '../types';
import { useGameStore } from '../store/useGameStore';
import { useWordStore } from '../store/useWordStore';
import { useT } from '../i18n/useLang';
import { db } from '../db';

type Props = {
  library: LibraryEntry[];
  userTexts: LibraryEntry[];
  onSelect: (entry: LibraryEntry) => void;
  onDelete: (entry: LibraryEntry) => void;
  onGenerate: () => void;
  onVocab: () => void;
};

const LEVEL_ORDER = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export function Dashboard({ library, userTexts, onSelect, onDelete, onGenerate, onVocab }: Props) {
  const t = useT();
  const { streak, load, loaded } = useGameStore();
  const { statuses, loaded: wordsLoaded, load: loadWords } = useWordStore();
  const [lastEntry, setLastEntry] = useState<LibraryEntry | null>(null);

  // Palabras aprendidas/aprendiendo contadas de los estados reales.
  const { known, learning } = useMemo(() => {
    let known = 0, learning = 0;
    for (const s of statuses.values()) {
      if (s === 2) known++;
      else if (s === 1) learning++;
    }
    return { known, learning };
  }, [statuses]);

  const all = [...userTexts, ...library];

  useEffect(() => {
    if (!loaded) load();
    if (!wordsLoaded) loadWords();
    db.stats.get('lastTextId').then((r) => {
      if (r) setLastEntry(all.find((e) => e.id === r.value) ?? null);
    });
  }, [loaded, load, wordsLoaded, loadWords, library, userTexts]);

  // Agrupa por nivel
  const byLevel = LEVEL_ORDER
    .map((lvl) => ({ level: lvl, items: all.filter((e) => e.level === lvl) }))
    .filter((g) => g.items.length > 0);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? t('dash.morning') : hour < 19 ? t('dash.afternoon') : t('dash.evening');

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: '3rem 2rem' }}>
      <div style={{ maxWidth: '880px', margin: '0 auto' }}>
        {/* Saludo */}
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-read)', fontSize: '2rem', fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--text)', margin: 0 }}>
              {greeting}
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9375rem', margin: '0.375rem 0 0' }}>
              {t('dash.subtitle')}
            </p>
          </div>
          <button onClick={onGenerate} style={ctaBtn}>
            <Plus size={16} strokeWidth={2} /> {t('app.new')}
          </button>
        </div>

        {/* Métricas: racha + palabras aprendidas (clic → vocabulario) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.75rem', marginBottom: '2rem' }}>
          <Metric icon={<Flame size={16} />} color="#f97316" label={t('dash.streak')} value={`${streak} ${streak !== 1 ? t('dash.days') : t('dash.day')}`} />
          <Metric icon={<CheckCircle2 size={16} />} color="#4ade80" label={t('dash.known')} value={`${known}`} onClick={onVocab} />
          <Metric icon={<GraduationCap size={16} />} color="#C99A3A" label={t('vocab.learning')} value={`${learning}`} onClick={onVocab} />
        </div>

        {/* Continuar leyendo */}
        {lastEntry && (
          <Block label={t('dash.continue')}>
            <button onClick={() => onSelect(lastEntry)} style={{ ...textCard, display: 'flex', alignItems: 'center', gap: '1rem', width: '100%' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '40px', height: '40px', borderRadius: '8px', background: 'var(--accent-weak)', color: 'var(--accent)', flexShrink: 0 }}>
                <Play size={18} strokeWidth={1.75} />
              </div>
              <div style={{ textAlign: 'left', minWidth: 0 }}>
                <div style={{ fontFamily: 'var(--font-read)', fontSize: '1.0625rem', fontWeight: 600, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{lastEntry.title}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-muted)' }}>{lastEntry.level} · {lastEntry.wordCount} {t('common.words')}</div>
              </div>
            </button>
          </Block>
        )}

        {/* Biblioteca por nivel */}
        {byLevel.map((group) => (
          <Block key={group.level} label={`${t('dash.level')} ${group.level}`}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.75rem' }}>
              {group.items.map((entry) => (
                <TextCard key={entry.id} entry={entry} onSelect={onSelect} onDelete={onDelete} t={t} />
              ))}
            </div>
          </Block>
        ))}

        {all.length === 0 && (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '3rem 0' }}>
            {t('dash.emptyTexts')}
          </div>
        )}
      </div>
    </div>
  );
}

function Metric({ icon, color, label, value, onClick }: { icon: React.ReactNode; color: string; label: string; value: string; onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      style={{ background: 'var(--surface-1)', border: '1px solid var(--border)', borderRadius: '10px', padding: '0.875rem 1rem', cursor: onClick ? 'pointer' : 'default' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color, marginBottom: '0.375rem' }}>
        {icon}
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{label}</span>
      </div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.5rem', fontWeight: 700, color: 'var(--text)' }}>{value}</div>
    </div>
  );
}

function Block({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section style={{ marginBottom: '2rem' }}>
      <h2 style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
        {label}
      </h2>
      {children}
    </section>
  );
}

function TextCard({ entry, onSelect, onDelete, t }: { entry: LibraryEntry; onSelect: (e: LibraryEntry) => void; onDelete: (e: LibraryEntry) => void; t: (k: 'common.words' | 'common.mine' | 'common.delete') => string }) {
  const [hover, setHover] = useState(false);
  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={() => onSelect(entry)}
      style={{ ...textCard, position: 'relative', cursor: 'pointer', borderColor: hover ? 'var(--border-strong)' : 'var(--border)' }}
    >
      <div style={{ fontFamily: 'var(--font-read)', fontSize: '1rem', fontWeight: 600, color: 'var(--text)', lineHeight: 1.35, marginBottom: '0.5rem', paddingRight: '1.25rem' }}>
        {entry.title}
      </div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
        {entry.level} · {entry.wordCount} {t('common.words')}{entry.source === 'user' ? ` · ${t('common.mine')}` : ''}
      </div>
      <button
        onClick={(e) => { e.stopPropagation(); onDelete(entry); }}
        title={t('common.delete')}
        aria-label={t('common.delete')}
        style={{
          position: 'absolute', top: '8px', right: '8px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          width: '26px', height: '26px', borderRadius: '6px',
          border: 'none', background: 'var(--surface-2)', color: 'var(--text-muted)',
          cursor: 'pointer', opacity: hover ? 1 : 0, transition: 'opacity 120ms, color 120ms',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.color = '#f87171'; }}
        onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-muted)'; }}
      >
        <Trash2 size={13} strokeWidth={1.6} />
      </button>
    </div>
  );
}

const textCard: React.CSSProperties = {
  background: 'var(--surface-1)',
  border: '1px solid var(--border)',
  borderRadius: '10px',
  padding: '1rem',
  transition: 'border-color 120ms',
};

const ctaBtn: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '0.4rem',
  padding: '0.5rem 1rem',
  borderRadius: '8px',
  border: 'none',
  background: 'var(--accent)',
  color: '#fff',
  fontFamily: 'var(--font-ui)',
  fontSize: '0.875rem',
  fontWeight: 600,
  cursor: 'pointer',
};
