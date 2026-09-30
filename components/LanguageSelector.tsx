'use client';
import { Globe2 } from 'lucide-react';
import { LANGUAGE_NAMES,LOCALES,Locale } from '@/lib/i18n';
import { useI18n } from './LanguageProvider';
export default function LanguageSelector(){
 const {locale,setLocale,t}=useI18n();
 return <label className="language-selector"><Globe2 size={18} aria-hidden="true"/><span>{t('Idioma')}</span><select aria-label={t('Idioma do jogo')} value={locale} onChange={event=>setLocale(event.target.value as Locale)}>{LOCALES.map(language=><option key={language} value={language} lang={language==='pt'?'pt-BR':language}>{LANGUAGE_NAMES[language]}</option>)}</select></label>;
}
