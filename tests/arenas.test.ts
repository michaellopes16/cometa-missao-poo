import test from "node:test";
import assert from "node:assert/strict";
import { createRoom,joinRoom,start,roll,place,draw,answer,view,token,hostAction,tick,nextRound,chat,ensureRoom } from "../lib/engine";
import { Settings, PendingMove } from "../lib/types";
const settings:Settings={topics:["fundamentos","encapsulamento","construtores","relacoes","heranca"],roundSeconds:120,maxRounds:20,winMin:1,winMax:1,loseMin:0,loseMax:0,capacity:40};
function setup(count=11){const host=token(),r=createRoom("Turma",structuredClone(settings),host),secrets=Array.from({length:count},()=>token());secrets.forEach((s,i)=>joinRoom(r,`Aluno ${i+1}`,i%5,s));return {r,host,secrets};}
function finishTurn(r:ReturnType<typeof createRoom>,p:ReturnType<typeof joinRoom>){const drain=()=>{while(p.pendingMove){const m:PendingMove=p.pendingMove;place(r,p,m.position,m.route);}};roll(r,p);drain();if(p.phase==="deck"){draw(r,p);answer(r,p,p.assignment!.challenge.answer);drain();}}
test("40 alunos criam automaticamente oito arenas de cinco, no mesmo código",()=>{
 const {r,host,secrets}=setup(40);assert.equal(r.arenas.length,8);assert.deepEqual(r.arenas.map(a=>r.players.filter(p=>p.arenaId===a.id).length),Array(8).fill(5));
 assert.throws(()=>joinRoom(r,"Extra",0,token()),/cheia/);start(r);
 assert.equal(r.players.filter(p=>p.phase==="roll").length,8);assert.equal(r.players.filter(p=>p.phase==="wait").length,32);
 assert.equal(view(r,host).arenas!.length,8);
 secrets.forEach((s,i)=>{const v=view(r,s);assert.equal(v.players.length,5);assert(v.players.every(p=>p.arenaId===r.players[i].arenaId));assert.equal(v.arenas,undefined);});
});
test("fila bloqueia outros jogadores e completar turno ativa apenas o próximo da mesma arena",()=>{
 const {r}=setup(11);start(r);const a=r.arenas[0],other=r.arenas[1],serial=other.turnSerial,deadline=other.deadline;
 assert.throws(()=>roll(r,r.players[1]),/sua vez/);assert.throws(()=>draw(r,r.players[1]),/sua vez/);
 finishTurn(r,r.players[0]);assert.equal(a.cursor,1);assert.equal(r.players[1].phase,"roll");assert.equal(r.players[0].phase,"done");
 assert.equal(other.turnSerial,serial);assert.equal(other.deadline,deadline);roll(r,r.players[5]);assert.equal(r.players[5].phase,"move");
});
test("relógios independentes preservam posição dos jogadores da fila e arenas não vencidas",()=>{
 const {r}=setup(11);start(r);r.arenas[0].deadline=Date.now()-1;const untouched=r.arenas[1].deadline;tick(r);
 assert.equal(r.arenas[0].cursor,1);assert.equal(r.arenas[1].cursor,0);assert.equal(r.arenas[1].deadline,untouched);assert.equal(r.players[2].position,0);assert.equal(r.players[2].attempts,0);
});
test("arena completa o ciclo de cinco turnos e reinicia a fila sem afetar outras",()=>{
 const {r}=setup(10);start(r);for(let i=0;i<5;i++)hostAction(r,"skip",undefined,1);
 assert.equal(r.arenas[0].phase,"review");assert.equal(r.arenas[1].phase,"playing");nextRound(r,1);
 assert.equal(r.arenas[0].round,2);assert.equal(r.arenas[0].cursor,0);assert.equal(r.players[0].phase,"roll");assert.equal(r.arenas[1].round,1);
});
test("professor escolhe arena; aluno não pode observar arena alheia ou acessar gabaritos",()=>{
 const {r,host,secrets}=setup(11);assert.equal(view(r,host,3).players.length,1);assert.equal(view(r,host,2).arenaId,2);
 assert.throws(()=>view(r,secrets[0],2),/própria arena/);assert.equal(view(r,secrets[0],1,true).questions,undefined);assert.equal(view(r,secrets[0]).report,undefined);
 const other=setup(1);assert.throws(()=>view(r,other.host),/sessão/);
});
test("chat e moderação respeitam a arena; remover jogador ativo libera a fila",()=>{
 const {r,host,secrets}=setup(10);start(r);chat(r,r.players[0],"Mensagem da arena 1");
 assert(view(r,secrets[1]).messages.some(m=>m.text==="Mensagem da arena 1"));assert(!view(r,secrets[5]).messages.some(m=>m.text==="Mensagem da arena 1"));
 assert.throws(()=>hostAction(r,"kick",r.players[0].id,2),/outra arena/);hostAction(r,"kick",r.players[0].id,1);
 assert.equal(r.players[1].phase,"roll");assert.equal(r.arenas[0].order[0],r.players[1].id);assert.equal(view(r,host,1).players.length,4);
});
test("entrada tardia abre arena de espera sem adicionar aluno à partida já iniciada",()=>{
 const {r}=setup(5);start(r);const serial=r.arenas[0].turnSerial;const late=joinRoom(r,"Chegou depois",0,token());assert.equal(late.arenaId,2);assert.equal(r.arenas[1].phase,"lobby");assert.equal(r.arenas[0].turnSerial,serial);start(r,2);assert.equal(late.phase,"roll");
});
test("encerrar uma arena conserva outra jogando e turma encerra somente ao terminar todas",()=>{
 const {r}=setup(10);start(r);hostAction(r,"finish",undefined,1);assert.equal(r.arenas[0].phase,"finished");assert.equal(r.arenas[1].phase,"playing");assert.equal(r.phase,"playing");hostAction(r,"finish");assert.equal(r.phase,"finished");
});
test("salas antigas migram para arenas sem perder posições ou insígnias",()=>{
 const {r}=setup(10);start(r);r.players[5].position=16;r.players[5].badges=["fundamentos","encapsulamento"];
 delete (r as Partial<typeof r>).arenas;ensureRoom(r);assert.equal(r.arenas.length,2);assert.equal(r.players[5].position,16);assert.equal(r.players[5].badges.length,2);assert.equal(r.players.filter(p=>p.phase==="roll").length,2);
});
