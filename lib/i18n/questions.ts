import { Challenge } from '../types';
import { Locale } from './index';
// The content catalog is imported only by server code, never by the client UI.
export function questionInLanguage(question:Challenge,locale:Locale):Challenge & {contentLocale:Locale}{
 const translated=locale===(question.language??'pt')?undefined:question.translations?.[locale];
 if(translated)return {...question,...translated,contentLocale:locale};
 return {...question,contentLocale:question.language??'pt'};
}
