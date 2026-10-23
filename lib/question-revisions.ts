import { createHash } from 'node:crypto';
import { CHALLENGES } from './challenges';
import { WEB_CHALLENGES } from './web-challenges';
import { Challenge, QuestionTranslation } from './types';
import { withKnownTranslations } from './i18n/questions';
import history from './question-history.json';

const defaults = new Map([...CHALLENGES, ...WEB_CHALLENGES].map(q => [q.id, q]));
const previous = history as Record<string, {content: string; translations: Record<string,string>}>;
const digest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const originalContent = (q: Challenge) => [q.language ?? 'pt', q.topic, q.kind, q.title, q.prompt, q.code ?? null, q.options, q.labels ?? null, q.answer, q.explanation];
const translationContent = (q: QuestionTranslation) => [q.title, q.prompt, q.options, q.labels ?? null, q.explanation];

// Upgrade untouched templates only. Authored content, teacher translations, disabled
// questions and deleted questions keep the teacher's decisions. Assigned cards are
// snapshots and are deliberately not passed to this migration.
export function reviseDefaultQuestions(questions: Challenge[]): Challenge[] {
  let changed = false;
  const revised = questions.map(q => {
    const old = previous[q.id], next = defaults.get(q.id);
    if (!old || !next || digest(originalContent(q)) !== old.content) return q;
    for (const [locale, version] of Object.entries(q.translations ?? {})) {
      if (version && digest(translationContent(version)) !== old.translations[locale]) return q;
    }
    changed = true;
    return withKnownTranslations({...structuredClone(next), enabled: q.enabled, subjects:q.subjects ?? next.subjects, language: q.language ?? 'pt'});
  });
  return changed ? revised : questions;
}
