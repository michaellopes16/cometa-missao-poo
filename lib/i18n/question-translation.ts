import type { Challenge } from '../types';
import type { Locale } from './index';
// Safe for client use: this selector contains no starter questions or explanations.
export function selectQuestionTranslation(question:Challenge,locale:Locale):Challenge & {contentLocale:Locale}{
 const language=question.language??'pt';
 const translated=locale===language?undefined:question.translations?.[locale];
 return translated?{...question,...translated,contentLocale:locale}:{...question,contentLocale:language};
}
