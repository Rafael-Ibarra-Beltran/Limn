import { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { ArrowLeft, Languages } from 'lucide-react';
import type { Timings } from '../types';
import { useAudio } from '../hooks/useAudio';
import { useSyncedHighlight } from '../hooks/useSyncedHighlight';
import { ReadingPane } from '../components/ReadingPane';
import { ReaderSettingsButton } from '../components/ReaderSettingsPopover';
import { PlaybackBar } from '../components/PlaybackBar';
import { TranslationPanel } from '../components/TranslationPanel';
import { QuizPanel } from '../components/QuizPanel';
import { useReaderPrefsStore } from '../store/useReaderPrefsStore';
import { fetchTimings, audioUrl } from '../lib/api';
import { buildSentences } from '../lib/sentences';
import { buildPages, pageOfToken } from '../lib/pagination';
import { useWordStore } from '../store/useWordStore';
import { useGameStore } from '../store/useGameStore';
import { useT } from '../i18n/useLang';
import { db } from '../db';

interface ReaderPageProps {
  entryId: string;
  title: string;
  level: string;
  audioFile: string;
  timingsFile: string;
  keyWords?: string[];
  onBack: () => void;
}

export function ReaderPage({ entryId, title, level, audioFile, timingsFile, keyWords, onBack }: ReaderPageProps) {
  const [timings, setTimings] = useState<Timings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [highlightMode, setHighlightMode] = useState<'word' | 'sentence'>('word');
  const [currentPage, setCurrentPage] = useState(0);
  const followAudio = useRef(true);

  const t = useT();
  const { showTranslation, setShowTranslation } = useReaderPrefsStore();
  const { load, loaded } = useWordStore();
  const { load: loadGame, loaded: gameLoaded, touch } = useGameStore();
  const keySet = useMemo(() => new Set((keyWords ?? []).map((w) => w.toLowerCase())), [keyWords]);

  useEffect(() => {
    if (!loaded) load();
    if (!gameLoaded) loadGame();
    // Abrir un texto cuenta como actividad del día (racha).
    touch();
    // Recuerda el último texto abierto para "continuar leyendo"
    db.stats.put({ key: 'lastTextId', value: entryId }).catch(() => {});
  }, [loaded, load, gameLoaded, loadGame, touch, entryId]);

  useEffect(() => {
    fetchTimings(timingsFile)
      .then(setTimings)
      .catch((e: unknown) => setError(String(e)));
  }, [timingsFile]);

  const src = audioUrl(audioFile);
  const controls = useAudio(src);

  const activeIndex = useSyncedHighlight(controls.audioRef, timings?.tokens ?? []);

  const sentences = useMemo(
    () => (timings ? buildSentences(timings.text, timings.tokens) : []),
    [timings]
  );
  const pages = useMemo(
    () => (timings ? buildPages(timings.tokens, sentences) : []),
    [timings, sentences]
  );
  // El total real: máximo `end` de los tokens (los MP3 de edge-tts reportan duration=Infinity,
  // y el último token puede quedar en 0 si hubo desajuste de boundaries → usar el máximo).
  const totalDuration = timings ? timings.tokens.reduce((m, tk) => Math.max(m, tk.end), 0) : 0;

  // Auto-pasar página siguiendo el audio (salvo navegación manual)
  useEffect(() => {
    if (activeIndex < 0 || !followAudio.current || pages.length === 0) return;
    const target = pageOfToken(pages, activeIndex);
    setCurrentPage((cur) => (cur !== target ? target : cur));
  }, [activeIndex, pages]);

  const handlePageChange = (page: number, manual: boolean) => {
    if (page < 0 || page >= pages.length) return;
    if (manual) followAudio.current = false; // navegación manual: deja de seguir
    setCurrentPage(page);
  };

  // Oración que la voz está leyendo (para el panel de traducción)
  const activeSentenceIndex = useMemo(() => {
    if (activeIndex < 0) return -1;
    const s = sentences.find((s) => activeIndex >= s.startToken && activeIndex <= s.endToken);
    return s ? s.index : -1;
  }, [sentences, activeIndex]);

  const handleSeek = useCallback((index: number) => {
    if (!timings) return;
    followAudio.current = true; // clic en palabra reactiva el seguimiento
    controls.seek(timings.tokens[index].start);
  }, [timings, controls.seek]);

  if (error) {
    return (
      <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
        {t('reader.loadError')}: {error}
      </div>
    );
  }

  if (!timings) {
    return (
      <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
        {t('reader.loading')}
      </div>
    );
  }

  return (
    <>
      {/* Barra con botón de regreso */}
      <div style={{ display: 'flex', alignItems: 'center', padding: '0.5rem 1rem', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        <button
          onClick={onBack}
          style={{
            display: 'flex', alignItems: 'center', gap: '0.4rem',
            padding: '0.35rem 0.7rem', borderRadius: '7px',
            border: '1px solid var(--border)', background: 'transparent',
            color: 'var(--text-2)', fontFamily: 'var(--font-ui)', fontSize: '0.8125rem',
            fontWeight: 500, cursor: 'pointer', transition: 'border-color 120ms, color 120ms',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-2)'; }}
        >
          <ArrowLeft size={15} strokeWidth={1.75} /> {t('reader.back')}
        </button>
        <ReaderSettingsButton />
        <button
          onClick={() => setShowTranslation(!showTranslation)}
          aria-pressed={showTranslation}
          title={showTranslation ? t('trans.hide') : t('trans.show')}
          style={{
            display: 'flex', alignItems: 'center', gap: '0.4rem',
            marginLeft: '0.5rem', padding: '0.35rem 0.7rem', borderRadius: '7px',
            border: `1px solid ${showTranslation ? 'var(--accent)' : 'var(--border)'}`,
            background: 'transparent',
            color: showTranslation ? 'var(--accent)' : 'var(--text-2)',
            fontFamily: 'var(--font-ui)', fontSize: '0.8125rem',
            fontWeight: 500, cursor: 'pointer', transition: 'border-color 120ms, color 120ms',
          }}
        >
          <Languages size={15} strokeWidth={1.75} /> ES
        </button>
      </div>

      <ReadingPane
        timings={timings}
        title={title}
        level={level}
        activeIndex={activeIndex}
        highlightMode={highlightMode}
        sentences={sentences}
        pages={pages}
        currentPage={currentPage}
        keySet={keySet}
        onPageChange={handlePageChange}
        onSeek={handleSeek}
        endSlot={<QuizPanel timingsFile={timingsFile} level={level} />}
      />
      {showTranslation && (
        <TranslationPanel timingsFile={timingsFile} activeSentenceIndex={activeSentenceIndex} />
      )}
      <PlaybackBar
        controls={controls}
        onSeek={controls.seek}
        onPlayResumeFollow={() => { followAudio.current = true; }}
        highlightMode={highlightMode}
        onHighlightModeChange={setHighlightMode}
        sentences={sentences}
        activeIndex={activeIndex}
        fallbackDuration={totalDuration}
      />
    </>
  );
}
