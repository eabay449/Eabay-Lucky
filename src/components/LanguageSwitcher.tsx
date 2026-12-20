import { Globe } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { lang, setLang } = useLanguage();

  return (
    <div
      data-no-translate="true"
      role="group"
      aria-label="Language switcher"
      className="inline-flex items-center p-0.5 bg-[#ECEFF4] border border-[#E5E8EE] rounded-xl shrink-0"
    >
      {!compact && <Globe className="w-3.5 h-3.5 text-[#647082] ml-1.5 mr-1 shrink-0 hidden sm:block" strokeWidth={1.7} />}
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={`px-2.5 py-1 text-[11px] font-medium rounded-lg transition-colors whitespace-nowrap ${
          lang === 'en'
            ? 'bg-white text-[#17202E] shadow-xs'
            : 'text-[#647082] hover:text-[#17202E]'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('am')}
        aria-pressed={lang === 'am'}
        className={`px-2.5 py-1 text-[11px] font-medium rounded-lg transition-colors whitespace-nowrap ${
          lang === 'am'
            ? 'bg-[#1F4E79] text-white shadow-xs'
            : 'text-[#647082] hover:text-[#17202E]'
        }`}
      >
        አማ
      </button>
    </div>
  );
}
