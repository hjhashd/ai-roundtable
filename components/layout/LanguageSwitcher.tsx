"use client";

import React, { useState, useRef, useEffect } from 'react';
import { useLanguage, Language } from '@/contexts/LanguageContext';
import { Globe, Check, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface LanguageOption {
  code: Language;
  label: string;
  flag: string;
}

export const LanguageSwitcher: React.FC = () => {
  const { language, setLanguage, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const languages: LanguageOption[] = [
    { code: 'en', label: t.english, flag: '🇺🇸' },
    { code: 'zh', label: t.chinese, flag: '🇨🇳' },
  ];

  const currentLang = languages.find(l => l.code === language) || languages[0];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (code: Language) => {
    setLanguage(code);
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`
          flex items-center gap-2 px-3 py-1.5
          border rounded-md
          text-xs font-semibold
          transition-all duration-200 ease-in-out
          ${isOpen
            ? 'bg-[var(--bg-card)] border-[var(--blue-default)] text-[var(--blue-default)] ring-1 ring-[var(--blue-default)]/20'
            : 'bg-[var(--bg-card)] border-[var(--border-default)] text-[var(--text-secondary)] hover:border-[var(--border-light)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] shadow-sm'
          }
        `}
        aria-label={t.language}
        aria-expanded={isOpen}
      >
        <Globe size={14} className={`transition-transform duration-300 ${isOpen ? 'rotate-12' : ''}`} />
        <span className="hidden sm:inline">{currentLang.label}</span>
        <span className="sm:hidden">{currentLang.flag}</span>
        <motion.div
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
        >
          <ChevronDown size={14} className="opacity-60" />
        </motion.div>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.15, ease: [0.23, 1, 0.32, 1] }}
            className="absolute right-0 top-full mt-2 w-44 bg-[var(--bg-card)] rounded-md shadow-[0_8px_24px_rgba(0,0,0,0.12)] border border-[var(--border-default)] overflow-hidden z-50 origin-top-right"
          >
            <div className="px-3 py-2 bg-[var(--bg-primary)] border-b border-[var(--border-default)] flex items-center justify-between">
              <span className="text-[11px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                {t.language}
              </span>
            </div>

            <div className="py-1">
              {languages.map((lang) => (
                <motion.button
                  key={lang.code}
                  whileHover={{ backgroundColor: 'var(--bg-hover)' }}
                  onClick={() => handleSelect(lang.code)}
                  className={`
                    w-full flex items-center justify-between px-3 py-2
                    text-xs transition-colors duration-150
                    ${language === lang.code
                      ? 'text-[var(--blue-default)] font-semibold'
                      : 'text-[var(--text-primary)]'
                    }
                  `}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-base">{lang.flag}</span>
                    <span>{lang.label}</span>
                  </div>

                  {language === lang.code && (
                    <motion.div
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                    >
                      <Check size={14} className="text-[var(--blue-default)]" strokeWidth={2.5} />
                    </motion.div>
                  )}
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
