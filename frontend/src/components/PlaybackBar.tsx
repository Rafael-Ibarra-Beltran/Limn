import { useEffect, useRef, useState, useCallback } from 'react';
import { Play, Pause, Square, ChevronLeft, ChevronRight } from 'lucide-react';
import type { AudioControls } from '../hooks/useAudio';
import type { Sentence } from '../lib/sentences';
import { useT } from '../i18n/useLang';

interface PlaybackBarProps {
  controls: AudioControls;
  onSeek: (time: number) => void;
  onPlayResumeFollow?: () => void;
  highlightMode: 'word' | 'sentence';
  onHighlightModeChange: (mode: 'word' | 'sentence') => void;
  sentences: Sentence[];
  activeIndex: number;
  fallbackDuration?: number;
}

function formatTime(s: number): string {
  if (!isFinite(s)) return '0:00';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

const RATES = [0.75, 1, 1.25] as const;

export function PlaybackBar({
  controls,
  onSeek,
  onPlayResumeFollow,
  highlightMode,
  onHighlightModeChange,
  sentences,
  activeIndex,
  fallbackDuration = 0,
}: PlaybackBarProps) {
  const t = useT();
  const { audioRef, playing, duration, playbackRate, play, pause, stop, setPlaybackRate } = controls;
  const handlePlay = () => { onPlayResumeFollow?.(); play(); };
  const [currentTime, setCurrentTime] = useState(0);
  // edge-tts MP3 suele dar duration=Infinity; usa el total de los timings como respaldo.
  const total = isFinite(duration) && duration > 0 ? duration : fallbackDuration;
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const tick = () => {
      if (audioRef.current) setCurrentTime(audioRef.current.currentTime);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [audioRef]);

  const handleProgressClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!total) return;
      const rect = e.currentTarget.getBoundingClientRect();
      onSeek(((e.clientX - rect.left) / rect.width) * total);
    },
    [total, onSeek]
  );

  // Oración activa
  const activeSentIdx = sentences.findIndex(
    (s) => activeIndex >= s.startToken && activeIndex <= s.endToken
  );

  function seekPrevSentence() {
    if (sentences.length === 0) return;
    const audio = audioRef.current;
    if (!audio) return;
    const t = audio.currentTime;
    const curr = sentences[activeSentIdx];
    // Si estamos en el primer segundo de la oración actual, ir a la anterior
    if (curr && t - curr.startTime > 0.5 && activeSentIdx >= 0) {
      onSeek(curr.startTime);
    } else {
      const prev = sentences[Math.max(0, activeSentIdx - 1)];
      if (prev) onSeek(prev.startTime);
    }
  }

  function seekNextSentence() {
    const next = sentences[activeSentIdx + 1];
    if (next) onSeek(next.startTime);
  }

  const progress = total > 0 ? (currentTime / total) * 100 : 0;

  const btnStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '36px',
    height: '36px',
    background: 'none',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    color: 'var(--text-2)',
    transition: 'background-color 120ms, color 120ms',
  };

  return (
    <div
      className="playback-bar"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.875rem',
        padding: '0 1.5rem',
        height: '56px',
        background: 'var(--surface-2)',
        borderTop: '1px solid var(--border)',
        flexShrink: 0,
      }}
    >
      {/* Transport */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
        <HoverBtn style={btnStyle} aria-label={playing ? t('play.pause') : t('play.play')} onClick={playing ? pause : handlePlay}>
          {playing ? <Pause size={18} strokeWidth={1.5} /> : <Play size={18} strokeWidth={1.5} />}
        </HoverBtn>
        <HoverBtn style={btnStyle} aria-label={t('play.stop')} onClick={stop}>
          <Square size={16} strokeWidth={1.5} />
        </HoverBtn>
      </div>

      {/* Sentence nav (solo en modo oración) */}
      {highlightMode === 'sentence' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
          <HoverBtn style={btnStyle} aria-label={t('play.prevSentence')} onClick={seekPrevSentence}>
            <ChevronLeft size={18} strokeWidth={1.5} />
          </HoverBtn>
          <HoverBtn style={btnStyle} aria-label={t('play.nextSentence')} onClick={seekNextSentence}>
            <ChevronRight size={18} strokeWidth={1.5} />
          </HoverBtn>
        </div>
      )}

      {/* Barra de progreso */}
      <div
        role="progressbar"
        aria-label="Playback progress"
        aria-valuenow={Math.round(progress)}
        aria-valuemin={0}
        aria-valuemax={100}
        onClick={handleProgressClick}
        style={{
          flex: 1,
          height: '4px',
          background: 'var(--border-strong)',
          borderRadius: '2px',
          cursor: 'pointer',
          position: 'relative',
        }}
      >
        <div style={{
          position: 'absolute', left: 0, top: 0,
          height: '100%', width: `${progress}%`,
          background: 'var(--accent)', borderRadius: '2px',
          transition: 'width 60ms linear',
        }} />
      </div>

      {/* Tiempo */}
      <span className="pb-time" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
        {formatTime(currentTime)} / {formatTime(total)}
      </span>

      {/* Velocidad */}
      <div style={{ display: 'flex', gap: '2px' }}>
        {RATES.map((r) => (
          <button
            key={r}
            onClick={() => setPlaybackRate(r)}
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.75rem',
              padding: '3px 7px',
              borderRadius: '4px',
              border: '1px solid',
              borderColor: playbackRate === r ? 'var(--accent)' : 'var(--border)',
              background: playbackRate === r ? 'var(--accent-weak)' : 'none',
              color: playbackRate === r ? 'var(--accent)' : 'var(--text-muted)',
              cursor: 'pointer',
            }}
          >
            {r}x
          </button>
        ))}
      </div>

      {/* Toggle palabra / oración */}
      <div className="pb-mode" style={{ display: 'flex', borderRadius: '6px', border: '1px solid var(--border)', overflow: 'hidden', flexShrink: 0 }}>
        {(['word', 'sentence'] as const).map((mode) => (
          <button
            key={mode}
            onClick={() => onHighlightModeChange(mode)}
            style={{
              padding: '3px 10px',
              border: 'none',
              background: highlightMode === mode ? 'var(--accent-weak)' : 'transparent',
              color: highlightMode === mode ? 'var(--accent)' : 'var(--text-muted)',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.7rem',
              fontWeight: 600,
              cursor: 'pointer',
              letterSpacing: '0.02em',
            }}
          >
            {mode === 'word' ? t('play.word') : t('play.sentence')}
          </button>
        ))}
      </div>
    </div>
  );
}

function HoverBtn({
  children,
  style,
  onClick,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { style: React.CSSProperties }) {
  return (
    <button
      style={style}
      onClick={onClick}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLButtonElement).style.background = 'var(--surface-1)';
        (e.currentTarget as HTMLButtonElement).style.color = 'var(--text)';
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLButtonElement).style.background = 'none';
        (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-2)';
      }}
      {...rest}
    >
      {children}
    </button>
  );
}
