import { memo } from 'react';
import type { WordStatus } from '../types';

interface WordTokenProps {
  word: string;
  status: WordStatus;
  speaking: boolean;
  tokenIndex: number;
  isKey?: boolean;
  sentenceActive?: boolean;
  onSeek: (index: number) => void;
  onHover: (index: number, rect: DOMRect) => void;
  onHoverEnd: () => void;
}

// Memoizado: el rAF del resaltado cambia `activeIndex` muchas veces por segundo;
// sin memo, todas las palabras de la página se re-renderizan en cada cambio.
export const WordToken = memo(function WordToken({
  word,
  status,
  speaking,
  tokenIndex,
  isKey,
  sentenceActive,
  onSeek,
  onHover,
  onHoverEnd,
}: WordTokenProps) {
  // Realce: 'learning' si el usuario lo eligió; 'key' si es palabra importante de la IA y
  // sigue como nueva. Conocida (2) = sin realce. La píldora 'speaking' siempre manda.
  const cls = [
    'word-token',
    speaking ? 'speaking' : '',
    sentenceActive ? 'sentence-active' : '',
    !speaking && status === 1 ? 'learning' : '',
    !speaking && status === 0 && isKey ? 'key' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <span
      className={cls}
      data-token-index={tokenIndex}
      role="button"
      tabIndex={0}
      onClick={() => onSeek(tokenIndex)}
      onMouseEnter={(e) => onHover(tokenIndex, (e.currentTarget as HTMLElement).getBoundingClientRect())}
      onMouseLeave={onHoverEnd}
      onFocus={(e) => onHover(tokenIndex, (e.currentTarget as HTMLElement).getBoundingClientRect())}
      onBlur={onHoverEnd}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onSeek(tokenIndex);
      }}
    >
      {word}
    </span>
  );
});
