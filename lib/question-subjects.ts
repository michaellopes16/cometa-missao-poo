import { Challenge, Curriculum, Room, TOPICS } from './types';
export const POO_SUBJECT_TOPICS:Record<string,keyof typeof TOPICS>={...Object.fromEntries(Object.entries(TOPICS).map(([key,name])=>[name,key])),'Classes abstratas':'heranca','Interfaces':'heranca','Modificador final':'fundamentos','Membros static':'fundamentos'};
export const POO_SUBJECT_NAMES = [...Object.values(TOPICS), 'Classes abstratas', 'Interfaces', 'Modificador final', 'Membros static'];
export function questionSubjects(q: Challenge, curriculum: Curriculum): string[] {
  return q.subjects?.length ? q.subjects : [curriculum.topics[q.topic].name];
}
export function subjectChoices(questions: Challenge[], curriculum: Curriculum) {
  const counts = new Map<string, number>();
  for (const q of questions) if (q.enabled !== false) for (const name of new Set(questionSubjects(q, curriculum))) counts.set(name, (counts.get(name) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({name, count}));
}
export function selectedQuestions(room: Pick<Room, 'questions'|'settings'|'curriculum'>): Challenge[] {
  const selection = room.settings.questionSubjects;
  return room.questions.filter(q => q.enabled !== false && room.settings.topics.includes(q.topic) && (!selection || questionSubjects(q, room.curriculum).some(s => selection.includes(s))));
}
// Called before a room is saved/started. The five physical stations remain stable;
// only stations with selected content are mandatory in this particular mission.
export function configureQuestionSelection(room: Room) {
  if (!room.settings.questionSubjects) return;
  const selected = room.settings.questionSubjects;
  if (!selected.length) throw Error('Selecione ao menos um assunto para a partida.');
  const pool = selectedQuestions(room);
  if (selected.some(name => !pool.some(q => questionSubjects(q, room.curriculum).includes(name)))) throw Error('Há um assunto selecionado sem questões ativas neste banco.');
  const topics = room.settings.topics.filter(topic => pool.some(q => q.topic === topic));
  if (!topics.length) throw Error('Selecione ao menos um assunto com questões ativas.');
  room.settings.topics = topics;
}
