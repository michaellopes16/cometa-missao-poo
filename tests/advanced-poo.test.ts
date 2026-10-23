import test from 'node:test';
import assert from 'node:assert/strict';
import { ADVANCED_CHALLENGES } from '../lib/advanced-challenges';
import { CHALLENGES } from '../lib/challenges';
import { configureQuestionSelection,selectedQuestions,subjectChoices } from '../lib/question-subjects';
import { questionSchema,deleteQuestion,saveQuestion } from '../lib/question-bank';
import { createRoom,token,joinRoom,start,place,draw,view,answer } from '../lib/engine';
import { newSubject,getSubject } from '../lib/teacher-store';
import { questionInLanguage } from '../lib/i18n/questions';
import { DEFAULT_CURRICULUM } from '../lib/curriculum';
import { expandPooQuestions } from '../lib/poo-expansion';
import { Teacher } from '../lib/teacher-types';
function setup(subjects?:string[]){return createRoom('QA assuntos',{topics:['fundamentos','encapsulamento','construtores','relacoes','heranca'],questionSubjects:subjects,roundSeconds:120,maxRounds:20,winMin:1,winMax:1,loseMin:1,loseMax:1,capacity:5},token());}
test('40 novas cartas cobrem quatro assuntos e todos os tipos, com quatro idiomas e gabaritos válidos',()=>{
 assert.equal(CHALLENGES.length,126);assert.equal(ADVANCED_CHALLENGES.length,40);
 for(const subject of ['Classes abstratas','Interfaces','Modificador final','Membros static']){
  const bank=ADVANCED_CHALLENGES.filter(q=>q.subjects?.includes(subject));assert.equal(bank.length,10);
  for(const kind of ['quiz','order','match','debug'])assert(bank.some(q=>q.kind===kind));
  for(const q of bank)for(const locale of ['pt','en','es','it'] as const){const translated=questionInLanguage(q,locale);questionSchema.parse(translated);assert.equal(translated.contentLocale,locale);assert.equal(translated.options.length,q.options.length);assert.deepEqual(translated.answer,q.answer);}
 }
});
test('somente Interfaces ativa apenas a estação de herança e nunca sorteia questão fora do assunto',()=>{
 for(let n=0;n<50;n++){
  const r=setup(['Interfaces']),secret=token(),p=joinRoom(r,'QA',0,secret);configureQuestionSelection(r);assert.deepEqual(r.settings.topics,['heranca']);assert.equal(selectedQuestions(r).length,10);start(r);
  p.phase='move';p.pendingMove={position:28,route:n%3,reason:'QA',after:'land'};place(r,p,28,n%3);draw(r,p);
  assert(p.assignment?.challenge.subjects?.includes('Interfaces'));assert.equal(view(r,secret).questionCount,10);assert.equal(p.assignment!.reward,'heranca');
  for(const locale of ['pt','en','es','it'] as const){const v=view(r,secret,undefined,false,undefined,locale);assert.equal(v.challenge?.contentLocale,locale);assert(!('answer' in v.challenge!));assert(!('translations' in v.challenge!));}
  answer(r,p,p.assignment!.challenge.answer);assert.deepEqual(p.badges,['heranca']);
 }
});
test('final e static compartilham a estação de fundamentos; seleção vazia ou desconhecida é rejeitada',()=>{
 const r=setup(['Modificador final','Membros static']);configureQuestionSelection(r);assert.deepEqual(r.settings.topics,['fundamentos']);assert.equal(selectedQuestions(r).length,20);
 assert.throws(()=>configureQuestionSelection(setup([])),/ao menos/);assert.throws(()=>configureQuestionSelection(setup(['Assunto inexistente'])),/sem questões/);assert.equal(selectedQuestions(setup()).length,126);
});
test('CRUD não remove a última questão elegível de uma partida com seleção de assuntos',()=>{
 const r=setup(['Interfaces']);r.questions=r.questions.filter(q=>!q.subjects?.includes('Interfaces')||q.id==='int_q1');configureQuestionSelection(r);joinRoom(r,'QA',0,token());start(r);
 assert.throws(()=>deleteQuestion(r,'int_q1'),/ao menos/);const q=r.questions.find(q=>q.id==='int_q1')!;assert.throws(()=>saveQuestion(r,{...q,subjects:['Outro assunto']}),/ao menos/);
});
test('questões personalizadas podem receber assuntos e bancos de outras disciplinas mantêm seus próprios nomes',()=>{
 const r=setup();saveQuestion(r,{...ADVANCED_CHALLENGES[0],id:undefined,subjects:['Interfaces','Revisão']});assert(r.questions.at(-1)?.subjects?.includes('Revisão'));
 const curriculum=structuredClone(DEFAULT_CURRICULUM);curriculum.topics.fundamentos.name='Álgebra';const q={...CHALLENGES[0],id:'custom_math',subjects:undefined};assert.equal(subjectChoices([q],curriculum)[0].name,'Álgebra');
});
test('expansão de bancos antigos é única, preserva edições/desativações e não repõe cartas novas excluídas',()=>{
 const legacy=structuredClone(CHALLENGES.filter(q=>!ADVANCED_CHALLENGES.some(a=>a.id===q.id)));legacy[0].prompt='Texto personalizado';legacy[1].enabled=false;
 const s=newSubject('POO','empty');s.questions=legacy;const teacher={id:'qa',subjects:[s]} as Teacher;
 getSubject(teacher,s.id);assert.equal(s.questions.length,126);assert.equal(s.questions[0].prompt,'Texto personalizado');assert.equal(s.questions[1].enabled,false);assert.equal(s.pooExpansionVersion,1);
 s.questions=s.questions.filter(q=>q.id!=='int_q1');const revision=s.revision;getSubject(teacher,s.id);assert.equal(s.questions.length,125);assert.equal(s.revision,revision);
 const renamed=structuredClone(DEFAULT_CURRICULUM);renamed.topics.fundamentos.name='Química';assert.equal(expandPooQuestions(legacy,renamed),legacy);
});
