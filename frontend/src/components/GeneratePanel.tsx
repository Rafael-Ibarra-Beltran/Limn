import { useState, useEffect, useRef } from 'react';
import type { LibraryEntry, VoiceOption } from '../types';
import { fetchVoices, generateText, generateAudio, getAiConfig } from '../lib/api';
import { useT } from '../i18n/useLang';

type Props = {
  onOpen: (entry: LibraryEntry, text: string) => void;
  onClose: () => void;
  onOpenSettings: () => void;
};

type Phase = 'idle' | 'writing' | 'speaking' | 'error';

const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'] as const;
type Level = (typeof LEVELS)[number];

export function GeneratePanel({ onOpen, onClose, onOpenSettings }: Props) {
  const t = useT();
  const [topic, setTopic] = useState('');
  const [level, setLevel] = useState<Level>('B1');
  const [words, setWords] = useState(350);
  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [voice, setVoice] = useState('en-US-AriaNeural');
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState('');
  const [aiConfigured, setAiConfigured] = useState(true);
  const topicRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    getAiConfig().then((cfg) => setAiConfigured(cfg.configured)).catch((e) => console.warn('getAiConfig:', e));
    fetchVoices().then(setVoices).catch((e) => console.warn('fetchVoices:', e));
    topicRef.current?.focus();
  }, []);

  // Si la voz seleccionada no existe en la lista cargada, elige la primera disponible.
  // (Forma funcional para leer el valor actual y evitar un closure obsoleto.)
  useEffect(() => {
    if (voices.length === 0) return;
    setVoice((cur) => (voices.some((x) => x.id === cur) ? cur : voices[0].id));
  }, [voices]);

  async function handleGenerate() {
    if (!topic.trim()) return;
    setPhase('writing');
    setError('');

    try {
      const { title, text, keyWords } = await generateText(topic.trim(), level, words);
      setPhase('speaking');

      const { audioFile, timingsFile, timings } = await generateAudio(text, voice);
      const entry: LibraryEntry = {
        id: `user-${Date.now()}`,
        title,
        level,
        voice,
        audioFile,
        timingsFile,
        wordCount: timings.tokens.length,
        source: 'user',
        keyWords,
      };
      // Abre el texto directamente, sin previsualización.
      onOpen(entry, text);
      onClose();
    } catch (e) {
      setError(String(e));
      setPhase('error');
    }
  }

  const busy = phase === 'writing' || phase === 'speaking';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'flex-end',
        background: 'rgba(0,0,0,0.55)',
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="side-panel"
        style={{
          width: '480px',
          maxWidth: '100vw',
          height: '100%',
          background: 'var(--surface-1)',
          borderLeft: '1px solid var(--border)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 1.5rem',
            height: '48px',
            borderBottom: '1px solid var(--border)',
            flexShrink: 0,
          }}
        >
          <span style={{ fontFamily: 'var(--font-ui)', fontWeight: 600, fontSize: '0.9375rem' }}>
            {t('gen.title')}
          </span>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: '4px',
              fontSize: '1.1rem',
              lineHeight: 1,
              borderRadius: '4px',
            }}
            aria-label={t('common.close')}
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Aviso si no hay IA configurada */}
          {!aiConfigured && (
            <div style={{
              fontSize: '0.875rem', color: 'var(--text-2)', lineHeight: 1.6,
              background: 'var(--accent-weak)', border: '1px solid var(--accent)',
              borderRadius: '7px', padding: '0.75rem 1rem',
            }}>
              {t('gen.noAi')}{' '}
              <button
                onClick={onOpenSettings}
                style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer', padding: 0, fontSize: '0.875rem', fontWeight: 600, textDecoration: 'underline' }}
              >
                {t('gen.openSettings')}
              </button>
            </div>
          )}

          {/* Topic */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label style={labelStyle}>{t('gen.topic')}</label>
            <textarea
              ref={topicRef}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={t('gen.topicPlaceholder')}
              disabled={busy}
              rows={3}
              style={{
                ...inputStyle,
                resize: 'vertical',
                fontFamily: 'var(--font-ui)',
                fontSize: '0.9375rem',
              }}
            />
          </div>

          {/* Level */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label style={labelStyle}>{t('gen.level')}</label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {LEVELS.map((l) => (
                <button
                  key={l}
                  onClick={() => setLevel(l)}
                  disabled={busy}
                  style={{
                    padding: '0.35rem 0.75rem',
                    borderRadius: '6px',
                    border: `1px solid ${level === l ? 'var(--accent)' : 'var(--border)'}`,
                    background: level === l ? 'var(--accent-weak)' : 'transparent',
                    color: level === l ? 'var(--accent)' : 'var(--text-2)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: busy ? 'default' : 'pointer',
                    letterSpacing: '0.03em',
                  }}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          {/* Words */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label style={labelStyle}>
              {t('gen.length')} —{' '}
              <span style={{ color: 'var(--text)' }}>{words} {t('common.words')}</span>
            </label>
            <input
              type="range"
              min={100}
              max={600}
              step={50}
              value={words}
              disabled={busy}
              onChange={(e) => setWords(Number(e.target.value))}
              style={{ accentColor: 'var(--accent)', width: '100%' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              <span>100</span><span>600</span>
            </div>
          </div>

          {/* Voice */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label style={labelStyle}>{t('gen.voice')}</label>
            <select
              value={voice}
              onChange={(e) => setVoice(e.target.value)}
              disabled={busy}
              style={{ ...inputStyle, cursor: 'pointer' }}
            >
              {voices.map((v) => (
                <option key={v.id} value={v.id}>{v.name}</option>
              ))}
            </select>
          </div>

          {/* Status */}
          {phase === 'writing' && <StatusLine text={t('gen.writing')} />}
          {phase === 'speaking' && <StatusLine text={t('gen.speaking')} />}
          {phase === 'error' && (
            <div style={{ color: '#f87171', fontSize: '0.875rem', background: 'rgba(248,113,113,0.08)', padding: '0.75rem 1rem', borderRadius: '6px', border: '1px solid rgba(248,113,113,0.2)' }}>
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '1rem 1.5rem',
          borderTop: '1px solid var(--border)',
          flexShrink: 0,
          display: 'flex',
          gap: '0.75rem',
        }}>
          <button
            onClick={handleGenerate}
            disabled={busy || !topic.trim()}
            style={{
              flex: 1,
              padding: '0.6rem 1.25rem',
              borderRadius: '7px',
              border: 'none',
              background: busy || !topic.trim() ? 'var(--border-strong)' : 'var(--accent)',
              color: busy || !topic.trim() ? 'var(--text-muted)' : '#fff',
              fontFamily: 'var(--font-ui)',
              fontWeight: 600,
              fontSize: '0.9375rem',
              cursor: busy || !topic.trim() ? 'default' : 'pointer',
              transition: 'background 120ms',
            }}
          >
            {busy ? t('gen.generating') : t('gen.generate')}
          </button>
        </div>
      </div>
    </div>
  );
}

function StatusLine({ text }: { text: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', color: 'var(--text-2)', fontSize: '0.875rem' }}>
      <span style={{ display: 'inline-block', width: '12px', height: '12px', borderRadius: '50%', border: '2px solid var(--accent)', borderTopColor: 'transparent', animation: 'spin 0.7s linear infinite' }} />
      {text}
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: '0.75rem',
  fontWeight: 600,
  letterSpacing: '0.04em',
  textTransform: 'uppercase',
  color: 'var(--text-muted)',
};

const inputStyle: React.CSSProperties = {
  background: 'var(--surface-2)',
  border: '1px solid var(--border)',
  borderRadius: '7px',
  padding: '0.5rem 0.75rem',
  color: 'var(--text)',
  fontFamily: 'var(--font-ui)',
  fontSize: '0.9375rem',
  outline: 'none',
  width: '100%',
};
