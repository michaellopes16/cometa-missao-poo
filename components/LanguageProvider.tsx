'use client';
import { createContext,useContext,useEffect,useMemo,useState } from 'react';
import { isLocale,LANGUAGE_TAGS,Locale,translate } from '@/lib/i18n';
const STORAGE_KEY='cometa-language';
type LanguageContext={locale:Locale;setLocale:(locale:Locale)=>void;t:(source:string|undefined,values?:Record<string,string|number>)=>string};
const Context=createContext<LanguageContext>({locale:'pt',setLocale:()=>{},t:source=>source??''});
export default function LanguageProvider({children}:{children:React.ReactNode}){
 const [locale,setLanguage]=useState<Locale>('pt');
 useEffect(()=>{try{const saved=localStorage.getItem(STORAGE_KEY);if(isLocale(saved))setLanguage(saved);}catch{}
  const update=(event:StorageEvent)=>{if(event.key===STORAGE_KEY&&isLocale(event.newValue))setLanguage(event.newValue);};
  addEventListener('storage',update);return()=>removeEventListener('storage',update);
 },[]);
 useEffect(()=>{document.documentElement.lang=LANGUAGE_TAGS[locale];
  document.title=location.pathname.startsWith('/professor')?translate('Minha conta de professor',locale)+' · Missão COMETA':location.pathname.startsWith('/convite')?translate('Convite da turma',locale)+' · Missão COMETA':'Missão COMETA | '+translate('Jogo de conhecimento',locale);
 },[locale]);
 const value=useMemo<LanguageContext>(()=>({locale,setLocale:next=>{if(!isLocale(next))return;setLanguage(next);try{localStorage.setItem(STORAGE_KEY,next);}catch{}},t:(source,values)=>translate(source,locale,values)}),[locale]);
 return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useI18n(){return useContext(Context);}
