'use client';
// Website language: the picker in the top bar sets it, every component reads its text
// with useT(). The choice is remembered on this device.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { en, type Dict } from './en';
import { fr } from './fr';
import { es } from './es';
import { zh } from './zh';

export const LANGS = [['ENG', 'English'], ['FRA', 'Français'], ['SPA', 'Español'], ['CHI', '中文']] as const;
export type Lang = (typeof LANGS)[number][0];

const DICTS: Record<Lang, Dict> = { ENG: en, FRA: fr, SPA: es, CHI: zh };
const HTML_LANG: Record<Lang, string> = { ENG: 'en', FRA: 'fr', SPA: 'es', CHI: 'zh-Hans' };
const KEY = 'swipas-lang';

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: 'ENG', setLang: () => {} });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, set] = useState<Lang>('ENG');
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY) as Lang | null;
      if (saved && saved in DICTS) set(saved);
    } catch { /* storage unavailable */ }
  }, []);
  useEffect(() => { document.documentElement.lang = HTML_LANG[lang]; }, [lang]);
  const setLang = useCallback((l: Lang) => {
    set(l);
    try { localStorage.setItem(KEY, l); } catch { /* storage unavailable */ }
  }, []);
  return <Ctx.Provider value={{ lang, setLang }}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);
export const useT = (): Dict => DICTS[useContext(Ctx).lang];
export type { Dict };
