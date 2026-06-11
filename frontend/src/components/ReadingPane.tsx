import { useRef, useState, useCallback, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Timings } from '../types';
import { WordToken } from './WordToken';
import { DefinitionPopover } from './DefinitionPopover';
import { useWordStore } from '../store/useWordStore';
import { useReaderPrefsStore, FONT_VALUES, SIZE_VALUES, COLOR_VALUES } from '../store/useReaderPrefsStore';
import { useDictionary } from '../hooks/useDictionary';
import { useTranslation } from '../hooks/useTranslation';
import { useT } from '../i18n/useLang';
import type { Sentence } from '../lib/sentences';
import type { Page } from '../lib/pagination';

interface ReadingPaneProps {
  timings: Timings;
  title: string;
  level: string;
  activeIndex: number;
  highlightMode: 'word' | 'sentence';
  sentences: Sentence[];
  pages: Page[];
  currentPage: number;
  keySet: Set<string>;
  onPageChange: (page: number, manual: boolean) => void;
  onSeek: (index: number) => void;
  // Contenido extra al final de la última página (p.ej. el quiz)
  endSlot?: React.ReactNode;
}

export function ReadingPane({
  timings,
  title,
  level,
  activeIndex,
  highlightMode,
  sentences,
  pages,
  currentPage,
  keySet,
  onPageChange,
  onSeek,
  endSlot,
}: ReadingPaneProps) {
  const t = useT();
  const { text, tokens } = timings;
  const { getStatus } = useWordStore();
  const { font, size, color } = useReaderPrefsStore();

  // Las keyWords vienen en forma base ("trader"); el texto puede traer flexiones
  // simples ("traders"). Match tolerante a plural/-ed/-ing básicos.
  const isKeyWord = useCallback((word: string) => {
    const w = word.toLowerCase();
    if (keySet.has(w)) return true;
    for (const suffix of ['s', 'es', 'd', 'ed', 'ing']) {
      if (w.endsWith(suffix) && keySet.has(w.slice(0, -suffix.length))) return true;
    }
    return false;
  }, [keySet]);

  // ── Hover-card del diccionario ────────────────────────────────
  const [popover, setPopover] = useState<{ word: string; rect: DOMRect } | null>(null);
  const { state: dictState, lookup, reset: resetDict } = useDictionary();
  const { state: translationState, translate, reset: resetTranslation } = useTranslation();
  const openTimer = useRef<number | undefined>(undefined);
  const closeTimer = useRef<number | undefined>(undefined);

  const clearTimers = () => {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
  };

  const handleHover = useCallback((index: number, rect: DOMRect) => {
    window.clearTimeout(closeTimer.current);
    window.clearTimeout(openTimer.current);
    openTimer.current = window.setTimeout(() => {
      const tok = tokens[index];
      setPopover({ word: tok.word, rect });
      lookup(tok.word);
      translate(tok.word);
    }, 130);
  }, [tokens, lookup, translate]);

  const handleHoverEnd = useCallback(() => {
    window.clearTimeout(openTimer.current);
    closeTimer.current = window.setTimeout(() => {
      setPopover(null);
      resetDict();
      resetTranslation();
    }, 220);
  }, [resetDict, resetTranslation]);

  const keepCardOpen = useCallback(() => window.clearTimeout(closeTimer.current), []);
  const closeCard = useCallback(() => {
    clearTimers();
    setPopover(null);
    resetDict();
    resetTranslation();
  }, [resetDict, resetTranslation]);

  useEffect(() => () => clearTimers(), []);

  // ── Página actual ─────────────────────────────────────────────
  const page = pages[currentPage] ?? pages[0];
  const isFirstPage = currentPage === 0;
  const isLastPage = currentPage === pages.length - 1;

  const nextPage = pages[currentPage + 1];
  const pageStartPos = page ? tokens[page.startToken].charStart : 0;
  const pageEndPos = nextPage ? tokens[nextPage.startToken].charStart : text.length;

  // Oración activa (modo 'sentence'), recortada al rango de la página
  const activeSentence = highlightMode === 'sentence'
    ? sentences.find((s) => activeIndex >= s.startToken && activeIndex <= s.endToken) ?? null
    : null;
  const bandStart = activeSentence && page ? Math.max(activeSentence.startToken, page.startToken) : -1;
  const bandEnd = activeSentence && page ? Math.min(activeSentence.endToken, page.endToken) : -2;

  function renderWord(i: number) {
    const token = tokens[i];
    const isSpeaking = token.i === activeIndex;
    const isSentenceActive = activeSentence !== null && i >= bandStart && i <= bandEnd && !isSpeaking;
    return (
      <WordToken
        key={`t-${token.i}`}
        word={token.word}
        status={getStatus(token.word)}
        speaking={isSpeaking}
        sentenceActive={isSentenceActive}
        isKey={isKeyWord(token.word)}
        tokenIndex={token.i}
        onSeek={onSeek}
        onHover={handleHover}
        onHoverEnd={handleHoverEnd}
      />
    );
  }

  // Construye los segmentos. La oración activa se envuelve en UN solo <span class="sentence-band">
  // para que la franja sea continua (no se corta entre palabras).
  const segments: React.ReactNode[] = [];
  if (page) {
    let pos = pageStartPos;
    let band: React.ReactNode[] = [];
    const flushBand = () => {
      if (band.length) {
        segments.push(<span key={`band-${bandStart}`} className="sentence-band">{band}</span>);
        band = [];
      }
    };
    for (let i = page.startToken; i <= page.endToken; i++) {
      const token = tokens[i];
      const inBand = i >= bandStart && i <= bandEnd;
      const gap = pos < token.charStart ? text.slice(pos, token.charStart) : '';
      // El hueco entre dos palabras de la banda va dentro; el de entrada va fuera.
      if (gap) {
        if (inBand && i > bandStart) band.push(<span key={`gap-${pos}`}>{gap}</span>);
        else segments.push(<span key={`gap-${pos}`}>{gap}</span>);
      }
      if (inBand) {
        band.push(renderWord(i));
        if (i === bandEnd) flushBand();
      } else {
        segments.push(renderWord(i));
      }
      pos = token.charEnd;
    }
    flushBand();
    if (pos < pageEndPos) {
      segments.push(<span key="gap-end">{text.slice(pos, pageEndPos)}</span>);
    }
  }

  return (
    <div
      className="reading-pane"
      style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
    >
      <div style={{ flex: 1, overflowY: 'auto', padding: '3rem 1.5rem 1.5rem' }}>
        <article style={{ maxWidth: '680px', margin: '0 auto' }}>
          {isFirstPage && (
            <>
              <div style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span style={levelBadge}>{level}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {tokens.length} {t('common.words')}
                </span>
              </div>
              <h1 style={{
                fontFamily: 'var(--font-read)',
                fontSize: '2rem',
                fontWeight: 700,
                letterSpacing: '-0.02em',
                lineHeight: 1.2,
                color: 'var(--text)',
                marginBottom: '2rem',
              }}>
                {title}
              </h1>
            </>
          )}

          <div
            className="reading-body"
            style={{
              fontFamily: FONT_VALUES[font],
              fontSize: SIZE_VALUES[size],
              lineHeight: 1.9,
              color: COLOR_VALUES[color],
            }}
          >
            {segments}
          </div>

          {isLastPage && endSlot}
        </article>
      </div>

      {pages.length > 1 && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1.25rem',
          padding: '0.625rem',
          borderTop: '1px solid var(--border)',
          flexShrink: 0,
        }}>
          <PageBtn disabled={isFirstPage} onClick={() => onPageChange(currentPage - 1, true)} label={t('reader.prevPage')}>
            <ChevronLeft size={18} strokeWidth={1.5} />
          </PageBtn>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-2)', minWidth: '64px', textAlign: 'center' }}>
            {currentPage + 1} / {pages.length}
          </span>
          <PageBtn disabled={isLastPage} onClick={() => onPageChange(currentPage + 1, true)} label={t('reader.nextPage')}>
            <ChevronRight size={18} strokeWidth={1.5} />
          </PageBtn>
        </div>
      )}

      {popover && (
        <DefinitionPopover
          word={popover.word}
          // Textos antiguos sin keyWords: todas las palabras se pueden marcar.
          isKey={keySet.size === 0 || isKeyWord(popover.word)}
          anchorRect={popover.rect}
          dictionaryState={dictState}
          translationState={translationState}
          onMouseEnter={keepCardOpen}
          onMouseLeave={handleHoverEnd}
          onClose={closeCard}
        />
      )}
    </div>
  );
}

function PageBtn({ children, disabled, onClick, label }: { children: React.ReactNode; disabled: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '36px',
        height: '32px',
        borderRadius: '7px',
        border: '1px solid var(--border)',
        background: 'transparent',
        color: disabled ? 'var(--text-muted)' : 'var(--text-2)',
        cursor: disabled ? 'default' : 'pointer',
        opacity: disabled ? 0.4 : 1,
        transition: 'border-color 120ms, color 120ms',
      }}
      onMouseEnter={(e) => { if (!disabled) { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent)'; } }}
      onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = disabled ? 'var(--text-muted)' : 'var(--text-2)'; }}
    >
      {children}
    </button>
  );
}

const levelBadge: React.CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: '0.75rem',
  fontWeight: 600,
  letterSpacing: '0.04em',
  textTransform: 'uppercase',
  color: 'var(--text-muted)',
  background: 'var(--surface-1)',
  border: '1px solid var(--border)',
  borderRadius: '4px',
  padding: '2px 6px',
};
