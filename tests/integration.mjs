import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
const base=process.env.TEST_BASE_URL||"http://localhost:3000";
const headers=t=>({"Content-Type":"application/json",...(t?{Authorization:"Bearer "+t}:{})});
async function call(body,t){const r=await fetch(base+"/api/game",{method:"POST",headers:headers(t),body:JSON.stringify(body)});return{status:r.status,data:await r.json()};}
async function read(code,t,query=""){const r=await fetch(base+"/api/game?code="+code+query,{headers:headers(t)});return{status:r.status,data:await r.json()};}
const settings={topics:["fundamentos","encapsulamento","construtores","relacoes","heranca"],roundSeconds:300,maxRounds:20,winMin:1,winMax:1,loseMin:0,loseMax:0,capacity:40};
const key=process.env.TEST_TEACHER_KEY||process.env.TEACHER_KEY||"";
const created=await call({action:"create",name:"QA · Turma de 40",settings,teacherKey:key});assert.equal(created.status,201,created.data.error);
const {code,token}=created.data;
const students=await Promise.all(Array.from({length:40},(_,i)=>call({action:"join",code,name:"Explorador "+(i+1),mascot:i%5})));
assert(students.every(s=>s.status===201));
const host=(await read(code,token,"&bank=1")).data;
assert.equal(host.totalPlayers,40);assert.equal(host.arenas.length,8);assert(host.arenas.every(a=>a.players.length===5));assert.equal(host.questions.length,126);
assert.equal((await call({action:"join",code,name:"Aluno extra",mascot:0})).status,400);
const editable={topic:"fundamentos",kind:"quiz",title:"Carta QA",prompt:"Qual palavra cria um objeto em Java?",options:["new","class","void","return"],answer:[0],explanation:"A expressão new instancia a classe.",enabled:true};
assert.equal((await call({action:"question-save",code,question:editable},students[0].data.token)).status,403);
const saved=await call({action:"question-save",code,question:editable,includeBank:true},token);assert.equal(saved.status,200);
const q=saved.data.questions.find(q=>q.title==="Carta QA");assert(q);
assert.equal((await call({action:"question-save",code,question:{...q,title:"Carta QA editada",enabled:false}},token)).status,200);
assert.equal((await call({action:"question-delete",code,questionId:q.id},token)).status,200);
assert.equal((await call({action:"start",code,allArenas:true},students[0].data.token)).status,403);
assert.equal((await call({action:"start",code,allArenas:true},token)).status,200);
const states=await Promise.all(students.map(s=>read(code,s.data.token,"&bank=1")));
assert(states.every(s=>s.status===200&&s.data.players.length===5&&!s.data.questions&&!s.data.report&&!s.data.arenas));
assert.equal(states.filter(s=>s.data.me.phase==="roll").length,8);
const current=students.filter((s,i)=>states[i].data.me.phase==="roll"),waiting=students.filter((s,i)=>states[i].data.me.phase!=="roll");
async function play(s,action,extra={}){const v=(await read(code,s.data.token)).data;return call({action,code,round:v.round,turn:v.turn.serial,arenaId:v.arenaId,...extra},s.data.token);}
assert((await Promise.all(waiting.map(s=>play(s,"roll")))).every(r=>r.status===409));
const first=current[0],fv=(await read(code,first.data.token)).data;
assert.equal((await call({action:"roll",code,round:fv.round,turn:fv.turn.serial-1},first.data.token)).status,409);
assert.equal((await read(code,first.data.token,"&arena="+(fv.arenaId===1?2:1))).status,403);
const rolls=await Promise.all(current.map(s=>play(s,"roll")));assert(rolls.every(r=>r.status===200));
assert(rolls.every(r=>r.data.me.pendingMove));
const afterRoll=(await read(code,token)).data;assert(afterRoll.arenas.every(a=>a.cursor===0));
let challengeCount=0;
for(const s of current){let v=(await read(code,s.data.token)).data;
 while(v.me.pendingMove){const m=v.me.pendingMove;assert.equal((await play(s,"place",{position:m.position,route:(m.route+1)%3})).status,400);const p=await play(s,"place",{position:m.position,route:m.route});assert.equal(p.status,200,p.data.error);v=p.data;}
 if(v.me.phase==="deck"){assert(!v.challenge);const drawn=await play(s,"draw");assert.equal(drawn.status,200);v=drawn.data;const q=v.challenge;assert(q&&!q.answer&&!q.explanation);challengeCount++;
  const answer=q.kind==="order"?q.options.map((_,i)=>i):q.kind==="match"?q.labels.map((_,i)=>i):[0];
  const race=await Promise.all([play(s,"answer",{answer}),play(s,"answer",{answer})]);assert.deepEqual(race.map(r=>r.status).sort(),[200,400]);v=race.find(r=>r.status===200).data;
  assert.equal(typeof v.feedback.correct,"boolean");assert(v.feedback.movement);const movement=v.feedback.movement;
  assert.equal(v.feedback.delta,movement.to-movement.from);assert.equal(v.me.pendingMove.position,movement.to);assert.equal(v.me.pendingMove.route,movement.toRoute);
  while(v.me.pendingMove){const m=v.me.pendingMove;const p=await play(s,"place",{position:m.position,route:m.route});assert.equal(p.status,200);v=p.data;}
 }
 assert.equal(v.me.phase,"done");if(v.feedback){assert(v.feedback.movement);assert.equal(v.me.position,v.feedback.movement.to);}const observed=(await read(code,token,"&arena="+v.arenaId)).data;assert.equal(observed.turn.playerId,observed.turn.order[1]);
}
assert(challengeCount>0);
const msg="Mensagem exclusiva da arena "+fv.arenaId;
assert.equal((await call({action:"chat",code,message:msg},first.data.token)).status,200);
const same=students.find((s,i)=>states[i].data.arenaId===fv.arenaId&&s!==first),other=students.find((s,i)=>states[i].data.arenaId!==fv.arenaId);
assert((await read(code,same.data.token)).data.messages.some(m=>m.text===msg));assert(!(await read(code,other.data.token)).data.messages.some(m=>m.text===msg));
assert.equal((await call({action:"mute",code,arenaId:fv.arenaId,playerId:fv.me.id},token)).status,200);
assert.equal((await call({action:"chat",code,message:"Silenciado"},first.data.token)).status,403);
assert.equal((await read(code,"a".repeat(64))).status,403);
const second=await call({action:"create",name:"QA · Matemática",settings:{...settings,topics:["fundamentos"]},teacherKey:key});assert.equal(second.status,201);
assert.equal((await call({action:"question-save",code,question:editable},second.data.token)).status,403);
const curriculum=structuredClone(host.curriculum);curriculum.subject="Matemática";curriculum.topics.fundamentos={name:"Números",station:"Estação dos números",badge:"Mestre dos números"};
const math={...editable,id:"math-qa",prompt:"Quanto é dois mais dois?",options:["4","5","6","7"],explanation:"Somar dois com dois resulta em quatro."};
const imported=await call({action:"bank-import",code:second.data.code,bank:{curriculum,topics:["fundamentos"],questions:[math]}},second.data.token);assert.equal(imported.status,200);assert.equal(imported.data.curriculum.subject,"Matemática");assert.equal(imported.data.questions.length,1);
assert.equal((await call({action:"finish",code,arenaId:fv.arenaId},token)).status,200);
const partial=(await read(code,token)).data;assert.equal(partial.classroomPhase,"playing");assert.equal(partial.arenas.filter(a=>a.phase==="finished").length,1);
assert.equal((await call({action:"finish",code,allArenas:true},token)).status,200);
const final=(await read(code,token)).data;assert.equal(final.classroomPhase,"finished");assert.equal(final.report.length,40);assert(final.report.every(p=>p.arenaId>=1&&p.arenaId<=8));
if(process.env.TEST_SESSION_FILE)await writeFile(process.env.TEST_SESSION_FILE,JSON.stringify({base,code,token,students:students.map(s=>s.data)}),{mode:0o600});
console.log("PASS: 40 alunos, 8 arenas independentes, fila e turno, rejeição de jogadas fora de hora, concorrência, chat isolado, moderação, banco de 126 questões, CRUD exclusivo do dono, importação de outra disciplina e relatório por arena.");
