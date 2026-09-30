import en from './en.json';
import es from './es.json';
import it from './it.json';
export const LOCALES = ['pt','en','es','it'] as const;
export type Locale = typeof LOCALES[number];
export const LANGUAGE_NAMES:Record<Locale,string>={pt:'Português',en:'English',es:'Español',it:'Italiano'};
export const LANGUAGE_TAGS:Record<Locale,string>={pt:'pt-BR',en:'en',es:'es',it:'it'};
const catalogs:Record<Exclude<Locale,'pt'>,Record<string,string>>={en,es,it};
const patterns=Object.keys(en).filter(key=>key.includes('{')).map(key=>{
 const names:string[]=[];
 const escaped=key.replace(/[.*+?^$()|[\]\\]/g,'\\$&').replace(/\{(\w+)\}/g,(_,name)=>{names.push(name);return name==='n'||name==='round'||name==='position'||name==='total'?'([+-]?\\d+)':'(.+?)';});
 return {key,names,regex:new RegExp('^'+escaped+'$')};
});
export function isLocale(value:unknown):value is Locale{return typeof value==='string'&&LOCALES.includes(value as Locale);}
export function requestLocale(value:string|null):Locale{
 const first=value?.split(',')[0]?.trim().split(';')[0]?.split('-')[0]?.toLowerCase();
 return isLocale(first)?first:'pt';
}
export function translate(source:string|undefined,locale:Locale='pt',values:Record<string,string|number>={}):string{
 source=source??'';
 const key=source.replace(/\s+/g,' ').trim();
 let copy=locale==='pt'?key:catalogs[locale][key];
 if(copy===undefined){
  for(const pattern of patterns){const match=key.match(pattern.regex);if(!match)continue;
   const dynamic=Object.fromEntries(pattern.names.map((name,i)=>[name,['route','station','badge'].includes(name)?translate(match[i+1],locale):match[i+1]]));
   copy=translate(pattern.key,locale,dynamic);break;
  }
 }
 if(copy===undefined){const segments=key.split(/(?<=[.!?]) (?=[A-ZÀ-ÖØ-Þ])/);copy=segments.length>1?segments.map(segment=>translate(segment,locale)).join(' '):key;}
 const rendered=copy.replace(/\{([\w]+)\}/g,(all,key)=>Object.hasOwn(values,key)?String(values[key]):all);
 return (source.match(/^\s+/)?.[0]??'')+rendered+(source.match(/\s+$/)?.[0]??'');
}
export function localizedDate(value:number,locale:Locale){return new Intl.DateTimeFormat(LANGUAGE_TAGS[locale],{dateStyle:'short',timeStyle:'short'}).format(value);}
