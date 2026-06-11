import { create } from 'zustand';
import { STRINGS, type Lang, type StringKey } from './strings';

const LS_KEY = 'limn.lang';

function initialLang(): Lang {
  const saved = localStorage.getItem(LS_KEY);
  if (saved === 'es' || saved === 'en') return saved;
  return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en';
}

interface LangStore {
  lang: Lang;
  setLang: (l: Lang) => void;
}

export const useLangStore = create<LangStore>((set) => ({
  lang: initialLang(),
  setLang(l: Lang) {
    localStorage.setItem(LS_KEY, l);
    set({ lang: l });
  },
}));

// Hook de traducción: t('clave') según el idioma activo.
export function useT() {
  const lang = useLangStore((s) => s.lang);
  return (key: StringKey) => STRINGS[lang][key] ?? key;
}
