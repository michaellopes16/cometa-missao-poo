import { ADVANCED_CHALLENGES } from './advanced-challenges';
import { Challenge, Curriculum, TOPICS } from './types';
export const POO_EXPANSION_VERSION = 1;
export function expandPooQuestions(questions: Challenge[],curriculum?:Curriculum): Challenge[] {
  if (curriculum && (curriculum.topics.fundamentos.name!==TOPICS.fundamentos || curriculum.topics.heranca.name!==TOPICS.heranca)) return questions;
  // Recognize the shipped POO bank; leave unrelated/imported disciplines alone.
  if (questions.filter(q => /^[fecrh](?:\d+|[omd][23]?)$/.test(q.id)).length < 10) return questions;
  if (questions.some(q => ADVANCED_CHALLENGES.some(a => a.id === q.id))) return questions;
  const ids = new Set(questions.map(q => q.id));
  const additions = ADVANCED_CHALLENGES.filter(q => !ids.has(q.id));
  if (!additions.length || questions.length + additions.length > 250) return questions;
  return [...questions, ...structuredClone(additions)];
}
