import type { Challenge,QuestionTranslation } from '../types';
import type { Locale } from './index';
import content from './question-content.json';
import { selectQuestionTranslation } from './question-translation';
const catalog:Record<string,string[]>=content;
const targets=['en','es','it'] as const;
// Server only. Do not import the content catalog into a student browser bundle.
export function withKnownTranslations(question:Challenge):Challenge{
 if((question.language??'pt')!=='pt')return question;
 const texts=[question.title,question.prompt,question.explanation,...question.options,...(question.labels??[])];
 // A changed or new phrase must never receive a stale starter-bank translation.
 if(texts.some(text=>!Object.hasOwn(catalog,text)))return question;
 const translations={...question.translations};
 targets.forEach((locale,index)=>{
  if(translations[locale])return; // Teacher-written revisions have priority.
  const get=(text:string)=>catalog[text][index];
  const version:QuestionTranslation={title:get(question.title),prompt:get(question.prompt),options:question.options.map(get),explanation:get(question.explanation)};
  if(question.labels)version.labels=question.labels.map(get);
  translations[locale]=version;
 });
 return {...question,translations};
}
export function questionInLanguage(question:Challenge,locale:Locale):Challenge & {contentLocale:Locale}{
 return selectQuestionTranslation(withKnownTranslations(question),locale);
}
