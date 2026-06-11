import { create } from 'zustand';

// Preferencias de lectura (fuente, tamaño, color). Persisten en localStorage
// con lectura síncrona al crear el store para evitar el "flash" de estilos.

export type ReaderFont = 'serif' | 'sans' | 'mono';
export type ReaderSize = 'sm' | 'md' | 'lg';
export type ReaderColor = 'default' | 'sepia' | 'contrast';

export const FONT_VALUES: Record<ReaderFont, string> = {
  serif: 'var(--font-read)',
  sans: 'var(--font-ui)',
  mono: 'var(--font-mono)',
};

export const SIZE_VALUES: Record<ReaderSize, string> = {
  sm: '1.1rem',
  md: '1.25rem',
  lg: '1.45rem',
};

export const COLOR_VALUES: Record<ReaderColor, string> = {
  default: 'var(--text)',
  sepia: '#E6D9BE',
  contrast: '#FFFFFF',
};

export interface ReaderPrefs {
  font: ReaderFont;
  size: ReaderSize;
  color: ReaderColor;
  showTranslation: boolean;
}

interface ReaderPrefsStore extends ReaderPrefs {
  setFont: (font: ReaderFont) => void;
  setSize: (size: ReaderSize) => void;
  setColor: (color: ReaderColor) => void;
  setShowTranslation: (show: boolean) => void;
}

const STORAGE_KEY = 'limn-reader-prefs';

const DEFAULTS: ReaderPrefs = { font: 'serif', size: 'md', color: 'default', showTranslation: false };

function loadPrefs(): ReaderPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<ReaderPrefs>;
    return {
      font: parsed.font && parsed.font in FONT_VALUES ? parsed.font : DEFAULTS.font,
      size: parsed.size && parsed.size in SIZE_VALUES ? parsed.size : DEFAULTS.size,
      color: parsed.color && parsed.color in COLOR_VALUES ? parsed.color : DEFAULTS.color,
      showTranslation: parsed.showTranslation ?? DEFAULTS.showTranslation,
    };
  } catch {
    return DEFAULTS;
  }
}

function savePrefs(prefs: ReaderPrefs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // localStorage no disponible: las prefs viven solo en la sesión.
  }
}

export const useReaderPrefsStore = create<ReaderPrefsStore>((set, get) => ({
  ...loadPrefs(),

  setFont(font) {
    set({ font });
    const { size, color, showTranslation } = get();
    savePrefs({ font, size, color, showTranslation });
  },
  setSize(size) {
    set({ size });
    const { font, color, showTranslation } = get();
    savePrefs({ font, size, color, showTranslation });
  },
  setColor(color) {
    set({ color });
    const { font, size, showTranslation } = get();
    savePrefs({ font, size, color, showTranslation });
  },
  setShowTranslation(showTranslation) {
    set({ showTranslation });
    const { font, size, color } = get();
    savePrefs({ font, size, color, showTranslation });
  },
}));
