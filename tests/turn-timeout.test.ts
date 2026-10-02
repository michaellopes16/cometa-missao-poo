import test from 'node:test';
import assert from 'node:assert/strict';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import { NextRequest } from 'next/server';
import { GET, POST } from '../app/api/game/route';
import { createRoom, joinRoom, start, tick, token, answer } from '../lib/engine';
import { create, withRoom } from '../lib/store';
import { CHALLENGES } from '../lib/challenges';
import { nextTurnPollDelay } from '../lib/turn-clock';
import { Settings } from '../lib/types';
const settings:Settings={topics:['fundamentos'],roundSeconds:30,maxRounds:20,winMin:1,winMax:1,loseMin:2,loseMax:2,capacity:40};
function setup(count=8){const host=token(),room=createRoom('QA timeout',settings,host),secrets=Array.from({length:count},()=>token());secrets.forEach((s,i)=>joinRoom(room,`QA ${i+1}`,0,s));start(room);return {room,secrets};}
function expire(room:ReturnType<typeof createRoom>){room.arenas[0].deadline=Date.now()-1;}

test('consulta do próximo jogador passa a vez sem qualquer requisição do jogador ausente',async()=>{
 const {room,secrets}=setup();expire(room);await create(room);
 try {
  const response=await GET(new NextRequest(`http://localhost:3000/api/game?code=${room.code}`,{headers:{Authorization:`Bearer ${secrets[1]}`}}));
  assert.equal(response.status,200);const view=await response.json();
  assert.equal(view.turn.playerId,room.players[1].id);assert.equal(view.me.phase,'roll');
  const saved=await withRoom(room.code,r=>r);assert.equal(saved.arenas[0].cursor,1);assert.equal(saved.players[0].phase,'done');assert.equal(saved.arenas[1].cursor,0);
 } finally {await rm(path.join(process.cwd(),'.data',room.code+'.json'),{force:true});}
});

test('ação tardia recebe 409 e a passagem automática fica gravada, sem depender de consulta posterior',async()=>{
 const {room,secrets}=setup();const original=room.arenas[0].turnSerial;expire(room);await create(room);
 try {
  const response=await POST(new NextRequest('http://localhost:3000/api/game',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${secrets[0]}`},body:JSON.stringify({action:'roll',code:room.code,round:1,turn:original,arenaId:1})}));
  assert.equal(response.status,409);const data=await response.json();assert.equal(data.view.turn.playerId,room.players[1].id);
  const saved=await withRoom(room.code,r=>r);assert.equal(saved.arenas[0].cursor,1);assert.equal(saved.arenas[0].turnSerial,original+1);assert.equal(saved.players[1].phase,'roll');assert(!saved.players[0].lastRoll);
 } finally {await rm(path.join(process.cwd(),'.data',room.code+'.json'),{force:true});}
});

test('timeout libera a fila em lançamento, arraste, deck e pergunta; nunca concede uma insígnia sem resposta',()=>{
 for(const phase of ['roll','move','deck','challenge'] as const){
  const {room}=setup(),p=room.players[0];p.phase=phase;
  if(phase==='move')p.pendingMove={position:4,route:0,reason:'QA',after:'land'};
  if(phase==='deck'||phase==='challenge'){p.position=4;p.assignment={challenge:structuredClone(CHALLENGES.find(q=>q.id==='f1')!),answered:false,reward:'fundamentos'};}
  expire(room);tick(room);assert.equal(room.arenas[0].cursor,1,phase);assert.equal(p.phase,'done');assert(!p.pendingMove);assert.deepEqual(p.badges,[]);assert.equal(room.players[1].phase,'roll');assert.equal(room.arenas[1].cursor,0);
  const serial=room.arenas[0].turnSerial;tick(room);assert.equal(room.arenas[0].turnSerial,serial);
 }
});

test('timeout após uma resposta apenas conclui o movimento, sem reavaliar o acerto',()=>{
 const {room}=setup(),p=room.players[0];p.position=4;p.phase='challenge';p.assignment={challenge:structuredClone(CHALLENGES.find(q=>q.id==='f1')!),answered:false,reward:'fundamentos'};
 answer(room,p,p.assignment.challenge.answer);assert.equal(p.correct,1);expire(room);tick(room);
 assert.equal(room.arenas[0].cursor,1);assert.equal(p.correct,1);assert.equal(p.attempts,1);assert.equal(p.assignment?.correct,true);assert(!p.assignment?.timedOut);assert.deepEqual(p.badges,['fundamentos']);assert(!p.pendingMove);
});

test('último timeout abre a revisão e a próxima rodada automaticamente; oito arenas avançam independentemente',()=>{
 const {room}=setup(40);room.arenas.forEach(a=>{a.cursor=a.order.length-1;a.deadline=Date.now()-1;room.players.find(p=>p.id===a.order[a.cursor])!.phase='roll';});tick(room);
 assert(room.arenas.every(a=>a.phase==='review'));room.arenas.forEach(a=>a.deadline=Date.now()-1);tick(room);
 assert(room.arenas.every(a=>a.round===2&&a.cursor===0&&a.phase==='playing'));assert.equal(room.players.filter(p=>p.phase==='roll').length,8);
});

test('sincronização respeita o relógio do servidor e consulta no vencimento, inclusive em aba oculta',()=>{
 assert.equal(nextTurnPollDelay(31000,30000,false),1050);assert.equal(nextTurnPollDelay(31000,30000,true),1050);
 assert.equal(nextTurnPollDelay(31000,32000,false),100);assert.equal(nextTurnPollDelay(31000,1000,false),2000);assert.equal(nextTurnPollDelay(31000,1000,true),8000);assert.equal(nextTurnPollDelay(0,1000,true),8000);
});
