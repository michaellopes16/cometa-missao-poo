import test from "node:test";
import assert from "node:assert/strict";
import { CHALLENGES } from "../lib/challenges";
import { createRoom,joinRoom,start,token,view,place,draw } from "../lib/engine";
import { questionSchema,saveQuestion,deleteQuestion,updateCurriculum,importBank } from "../lib/question-bank";
import { DEFAULT_CURRICULUM } from "../lib/curriculum";
import { Settings } from "../lib/types";
const settings:Settings={topics:["fundamentos","encapsulamento","construtores","relacoes","heranca"],roundSeconds:120,maxRounds:10,winMin:1,winMax:1,loseMin:0,loseMax:0,capacity:5};
const custom={topic:"fundamentos",kind:"quiz",title:"Matemática",prompt:"Quanto é 3 + 4?",options:["6","7","8","9"],answer:[1],explanation:"A soma de três com quatro é sete.",enabled:true};
function setup(){const host=token(),r=createRoom("Banco",structuredClone(settings),host),secret=token(),p=joinRoom(r,"Aluno",0,secret);return {r,p,host,secret};}
test("banco ampliado tem 126 questões válidas e variedade em todos os temas",()=>{
 assert.equal(CHALLENGES.length,126);for(const q of CHALLENGES)questionSchema.parse(q);
 for(const t of settings.topics)for(const k of ["quiz","order","match","debug"])assert(CHALLENGES.filter(q=>q.topic===t&&q.kind===k).length>=3);
});
test("CRUD e ativação são isolados por sala; somente a visão do dono inclui o banco",()=>{
 const {r,host,secret}=setup(),other=setup();saveQuestion(r,custom);const q=r.questions.at(-1)!;assert.match(q.id,/^q_/);assert.equal(other.r.questions.length,126);
 saveQuestion(r,{...q,prompt:"Quanto é quatro mais três?",enabled:false});assert.equal(r.questions.at(-1)!.enabled,false);
 assert.equal(view(r,host,1,true).questions!.length,127);assert.equal(view(r,secret,1,true).questions,undefined);
 deleteQuestion(r,q.id);assert.equal(r.questions.length,126);assert.throws(()=>deleteQuestion(r,q.id),/não encontrada/);
});
test("gabaritos inválidos, duplicados, vazios e identificadores desconhecidos são rejeitados",()=>{
 assert.throws(()=>questionSchema.parse({...custom,answer:[9]}));assert.throws(()=>questionSchema.parse({...custom,options:["igual","igual"]}));
 assert.throws(()=>questionSchema.parse({...custom,kind:"order",answer:[0,0,1]}));assert.throws(()=>questionSchema.parse({...custom,kind:"match",labels:["a","b"],answer:[1]}));
 const {r}=setup();assert.throws(()=>saveQuestion(r,{...custom,id:"inexistente"}),/não encontrada/);
});
test("edição e exclusão preservam cartas já atribuídas e novas cartas usam o banco atualizado",()=>{
 const {r,p}=setup();start(r);p.phase="move";p.pendingMove={position:4,route:0,reason:"Teste",after:"land"};place(r,p,4,0);
 const snapshot=structuredClone(p.assignment!.challenge),id=snapshot.id,original=r.questions.find(q=>q.id===id)!;
 saveQuestion(r,{...original,prompt:"Enunciado atualizado pelo professor"});deleteQuestion(r,id);draw(r,p);assert.deepEqual(p.assignment!.challenge,snapshot);
});
test("última questão ativa não pode ser excluída enquanto há arenas jogando",()=>{
 const {r}=setup();r.questions=settings.topics.map(t=>({...custom,id:t,topic:t})) as typeof r.questions;start(r);
 assert.throws(()=>deleteQuestion(r,"fundamentos"),/ao menos/);assert.throws(()=>saveQuestion(r,{...r.questions[0],enabled:false}),/ao menos/);
});
test("disciplina e cinco conteúdos podem ser adaptados, exportados e importados para outra turma",()=>{
 const {r,p}=setup(),curriculum=structuredClone(DEFAULT_CURRICULUM);curriculum.subject="Matemática";curriculum.topics.fundamentos={name:"Adição",station:"Estação das somas",badge:"Cristal da adição"};
 updateCurriculum(r,curriculum,["fundamentos"]);importBank(r,{curriculum,topics:["fundamentos"],questions:[custom]});assert.equal(r.questions.length,1);start(r);
 p.phase="move";p.pendingMove={position:4,route:0,reason:"Teste",after:"land"};place(r,p,4,0);draw(r,p);assert.equal(p.assignment!.challenge.prompt,custom.prompt);assert.equal(p.assignment!.reward,"fundamentos");
 assert.throws(()=>updateCurriculum(r,curriculum,["fundamentos"]),/antes de iniciar/);assert.throws(()=>importBank(r,{curriculum,topics:["fundamentos"],questions:[]}),/antes de iniciar/);
});
test("não inicia arena sem questão ativa de cada conteúdo selecionado",()=>{
 const {r}=setup();r.questions=[];assert.throws(()=>start(r),/Adicione ou ative/);
});
