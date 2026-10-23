import test from 'node:test';
import assert from 'node:assert/strict';
import { passwordHash,verifyPassword,addSession,validSession } from '../lib/teacher-auth';
import { newSubject,getSubject } from '../lib/teacher-store';
import { subjectGame,Teacher } from '../lib/teacher-types';
import { identity,createRoom,token,hash } from '../lib/engine';
import { questionSchema } from '../lib/question-bank';
const teacher=():Teacher=>({id:'owner',name:'Professor QA',email:'qa@example.invalid',passwordHash:'',recoveryHash:'',sessions:[],subjects:[],createdAt:Date.now()});
test('senhas usam sais diferentes e rejeitam senha incorreta e hashes inválidos',async()=>{
 const first=await passwordHash('uma-senha-privada-123'),second=await passwordHash('uma-senha-privada-123');
 assert.notEqual(first,second);assert(!first.includes('uma-senha'));
 assert(await verifyPassword('uma-senha-privada-123',first));assert(!await verifyPassword('outra-senha',first));assert(!await verifyPassword('uma-senha-privada-123','scrypt:invalid'));
});
test('sessões guardam somente hashes, expiram e podem ser revogadas',()=>{
 const t=teacher(),secret=addSession(t);assert.equal(t.sessions[0].hash,hash(secret));assert.notEqual(t.sessions[0].hash,secret);assert(validSession(t,secret));assert(!validSession(t,'x'.repeat(64)));
 t.sessions[0].expires=Date.now()-1;assert(!validSession(t,secret));const next=addSession(t);assert.equal(t.sessions.length,1);assert(validSession(t,next));t.sessions=[];assert(!validSession(t,next));
});
test('os bancos POO e Web têm cobertura dos cinco conteúdos e cópias independentes',()=>{
 const poo=newSubject('POO','poo'),web=newSubject('Web','web'),other=newSubject('Web','web');assert.equal(poo.questions.length,126);assert.equal(web.questions.length,25);
 for(const s of [poo,web]){for(const q of s.questions)assert(questionSchema.safeParse(q).success,q.id);assert(s.topics.every(t=>s.questions.some(q=>q.topic===t)));assert.equal(subjectGame(s).questions!.length,s.questions.length);}
 web.questions[0].prompt='Alteração de teste';assert.notEqual(other.questions[0].prompt,web.questions[0].prompt);
});
test('a conta só autoriza salas e disciplinas de seu dono',()=>{
 const t=teacher(),s=newSubject('POO','poo');t.subjects=[s];assert.equal(getSubject(t,s.id),s);assert.throws(()=>getSubject(t,'id-de-outro-professor'));
 const r=createRoom('Turma QA',subjectGame(s).settings,token());r.teacherId=t.id;assert(identity(r,'',t.id).isHost);assert.throws(()=>identity(r,'','outro-professor'));assert.throws(()=>identity(r,''));
});
