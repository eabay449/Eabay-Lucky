import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from 'react';
import { APP_TITLES, translateToAmharic, type AppLanguage } from '../lib/i18n';

interface LanguageContextValue {
  lang: AppLanguage;
  setLang: (next: AppLanguage) => void;
  toggleLang: () => void;
  t: (text: string) => string;
}

const STORAGE_KEY = 'eabay_lucky_lang';
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE']);
const TRANSLATED_ATTRS = ['placeholder', 'title', 'aria-label'] as const;

const LanguageContext = createContext<LanguageContextValue | null>(null);

interface TextRecord {
  original: string;
  applied: string;
}

const textRecords = new WeakMap<Text, TextRecord>();
const attrRecords = new WeakMap<Element, Partial<Record<(typeof TRANSLATED_ATTRS)[number], TextRecord>>>();

function shouldSkipElement(el: Element | null): boolean {
  let curr = el;
  while (curr) {
    if (SKIP_TAGS.has(curr.tagName)) return true;
    if (curr.getAttribute('data-no-translate') === 'true') return true;
    curr = curr.parentElement;
  }
  return false;
}

function applyTextNode(node: Text, lang: AppLanguage) {
  const parent = node.parentElement;
  if (!parent || shouldSkipElement(parent)) return;

  const currentVal = node.nodeValue ?? '';
  if (!currentVal.trim()) return;

  const rec = textRecords.get(node);

  if (lang === 'am') {
    if (rec && currentVal === rec.applied) return;
    const original = currentVal;
    const translated = translateToAmharic(original);
    if (translated !== original) {
      textRecords.set(node, { original, applied: translated });
      node.nodeValue = translated;
    }
  } else if (rec && currentVal === rec.applied) {
    node.nodeValue = rec.original;
    textRecords.delete(node);
  }
}

function applyElementAttrs(el: Element, lang: AppLanguage) {
  if (shouldSkipElement(el)) return;
  let map = attrRecords.get(el);

  for (const attr of TRANSLATED_ATTRS) {
    const val = el.getAttribute(attr);
    if (val === null || !val.trim()) continue;
    const rec = map?.[attr];

    if (lang === 'am') {
      if (rec && val === rec.applied) continue;
      const translated = translateToAmharic(val);
      if (translated !== val) {
        if (!map) {
          map = {};
          attrRecords.set(el, map);
        }
        map[attr] = { original: val, applied: translated };
        el.setAttribute(attr, translated);
      }
    } else if (rec && val === rec.applied) {
      el.setAttribute(attr, rec.original);
      if (map) delete map[attr];
    }
  }
}

function translateSubtree(root: Node, lang: AppLanguage) {
  if (root.nodeType === Node.TEXT_NODE) {
    applyTextNode(root as Text, lang);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) {
    return;
  }

  if (root.nodeType === Node.ELEMENT_NODE) {
    const el = root as Element;
    if (shouldSkipElement(el)) return;
    applyElementAttrs(el, lang);
  }

  const walker = document.createTreeWalker(
    root,
    NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
  );
  let node: Node | null = walker.nextNode();
  while (node) {
    if (node.nodeType === Node.TEXT_NODE) {
      applyTextNode(node as Text, lang);
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as Element;
      if (!shouldSkipElement(el)) {
        applyElementAttrs(el, lang);
      }
    }
    node = walker.nextNode();
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<AppLanguage>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved === 'am' ? 'am' : 'en';
    } catch {
      return 'en';
    }
  });

  const setLang = useCallback((next: AppLanguage) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage restrictions
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'am' : 'en');
  }, [lang, setLang]);

  const t = useCallback(
    (text: string) => (lang === 'am' ? translateToAmharic(text) : text),
    [lang],
  );

  // Sync <html lang="..."> and document title
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = APP_TITLES[lang];
  }, [lang]);

  // Translate existing & dynamically mounted UI text without breaking React reconciliation
  useLayoutEffect(() => {
    const root = document.getElementById('root');
    if (!root) return;

    translateSubtree(root, lang);

    if (lang !== 'am') return;

    let isApplying = false;
    const observer = new MutationObserver((mutations) => {
      if (isApplying) return;
      isApplying = true;
      try {
        for (const m of mutations) {
          if (m.type === 'characterData') {
            applyTextNode(m.target as Text, 'am');
          } else if (m.type === 'attributes' && m.target.nodeType === Node.ELEMENT_NODE) {
            applyElementAttrs(m.target as Element, 'am');
          } else if (m.type === 'childList') {
            m.addedNodes.forEach((n) => translateSubtree(n, 'am'));
          }
        }
      } finally {
        isApplying = false;
      }
    });

    observer.observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...TRANSLATED_ATTRS],
    });

    return () => observer.disconnect();
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
