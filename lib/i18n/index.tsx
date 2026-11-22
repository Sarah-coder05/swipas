'use client';
// Website language: the picker in the top bar sets it, every component reads its text
// with useT(). The choice is remembered on this device.
// English is built in; French, Spanish and Chinese are downloaded only when someone picks them
// (each is ~25 KB), so English visitors don't pay for them.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { en, type Dict } from './en';

export const LANGS = [['ENG', 'English'], ['FRA', 'Français'], ['SPA', 'Español'], ['CHI', '中文']] as const;
type Lang = (typeof LANGS)[number][0];

const LOAD: Record<Lang, () => Promise<Dict>> = {
  ENG: async () => en,
  FRA: () => import('./fr').then((m) => m.fr),
  SPA: () => import('./es').then((m) => m.es),
  CHI: () => import('./zh').then((m) => m.zh),
};
const HTML_LANG: Record<Lang, string> = { ENG: 'en', FRA: 'fr', SPA: 'es', CHI: 'zh-Hans' };
const KEY = 'swipas-lang';

const Ctx = createContext<{ lang: Lang; dict: Dict; setLang: (l: Lang) => void }>({ lang: 'ENG', dict: en, setLang: () => {} });

export function LangProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ lang: Lang; dict: Dict }>({ lang: 'ENG', dict: en });
  // Switch once the language's text has arrived (the page stays in the old language until then).
  const show = useCallback((l: Lang) => {
    LOAD[l]().then((dict) => setState({ lang: l, dict })).catch(() => { /* offline: keep the current language */ });
  }, []);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY) as Lang | null;
      if (saved && saved in LOAD && saved !== 'ENG') show(saved);
    } catch { /* storage unavailable */ }
  }, [show]);
  useEffect(() => { document.documentElement.lang = HTML_LANG[state.lang]; }, [state.lang]);
  const setLang = useCallback((l: Lang) => {
    show(l);
    try { localStorage.setItem(KEY, l); } catch { /* storage unavailable */ }
  }, [show]);
  return <Ctx.Provider value={{ lang: state.lang, dict: state.dict, setLang }}>{children}</Ctx.Provider>;
}

export const useLang = () => {
  const { lang, setLang } = useContext(Ctx);
  return { lang, setLang };
};
export const useT = (): Dict => useContext(Ctx).dict;
export type { Dict };
