import test from 'node:test';
import assert from 'node:assert/strict';
import fixtures from './fixtures/questions-before-1.7.5.json';
import { CHALLENGES } from '../lib/challenges';
import { WEB_CHALLENGES } from '../lib/web-challenges';
import { reviseDefaultQuestions } from '../lib/question-revisions';
import { withKnownTranslations } from '../lib/i18n/questions';
import { questionSchema } from '../lib/question-bank';
import { createRoom,ensureRoom,token,joinRoom } from '../lib/engine';
import { getSubject,newSubject } from '../lib/teacher-store';
import { Challenge } from '../lib/types';
import { Teacher } from '../lib/teacher-types';
const legacy=()=>structuredClone(fixtures) as Challenge[];

test('escolha única tem quatro opções distintas e o mesmo gabarito em todos os idiomas; minijogos mantêm seus itens',()=>{
 for(const original of [...CHALLENGES,...WEB_CHALLENGES]){
  const q=withKnownTranslations(original);questionSchema.parse(q);
  if(q.kind==='quiz'||q.kind==='debug'){assert.equal(q.options.length,4,q.id);assert.equal(q.answer.length,1);for(const version of Object.values(q.translations!))assert.equal(version!.options.length,4,q.id);}
 }
 const q=CHALLENGES.find(q=>q.id==='fo')!;assert.equal(q.options.length,3);
 for(const kind of ['quiz','debug'])for(const count of [2,3,5])assert(!questionSchema.safeParse({...CHALLENGES.find(q=>q.id==='f1')!,kind,options:Array.from({length:count},(_,i)=>`Alternativa ${i+1}`)}).success);
});

test('modelos antigos não editados recebem enunciados, opções e traduções novos, preservando desativação e exclusão',()=>{
 const bank=legacy().map(withKnownTranslations);bank[1].enabled=false;const upgraded=reviseDefaultQuestions(bank);
 assert.notEqual(upgraded,bank);assert.equal(upgraded.length,bank.length);assert.equal(upgraded[1].enabled,false);
 for(let i=0;i<bank.length;i++){assert.notEqual(upgraded[i].prompt+JSON.stringify(upgraded[i].labels),bank[i].prompt+JSON.stringify(bank[i].labels));questionSchema.parse(upgraded[i]);assert(upgraded[i].translations?.en);}
 assert.equal(reviseDefaultQuestions(upgraded),upgraded);
});

test('edições do original, do gabarito e das traduções feitas pelo professor nunca são sobrescritas',()=>{
 for(const change of ['prompt','answer','translation']){
  const bank=legacy().map(withKnownTranslations);if(change==='prompt')bank[0].prompt='Texto próprio do professor';if(change==='answer')bank[0].answer=[1];if(change==='translation')bank[0].translations!.en!.prompt='Teacher-approved wording';
  const snapshot=structuredClone(bank[0]),upgraded=reviseDefaultQuestions(bank);assert.deepEqual(upgraded[0],snapshot);
 }
});

test('bancos de salas e disciplinas migram sem alterar cartas já atribuídas nem repetir revisão',()=>{
 const room=createRoom('QA revisão',{topics:['fundamentos'],roundSeconds:30,maxRounds:5,winMin:1,winMax:1,loseMin:0,loseMax:0,capacity:5},token());room.questions=legacy();
 const assigned=structuredClone(room.questions[0]),p=joinRoom(room,'QA cartão',0,token());p.assignment={challenge:structuredClone(assigned),answered:false};const snapshot=structuredClone(p.assignment);ensureRoom(room);assert.notEqual(room.questions[0].prompt,assigned.prompt);assert.deepEqual(p.assignment,snapshot);
 const subject=newSubject('POO','empty');subject.questions=legacy();const teacher={id:'qa',subjects:[subject]} as Teacher;
 getSubject(teacher,subject.id);assert.equal(subject.revision,2);getSubject(teacher,subject.id);assert.equal(subject.revision,2);assert.equal(subject.questions.length,fixtures.length);
});
