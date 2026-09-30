import test from "node:test";
import assert from "node:assert/strict";
import { createRoom,joinRoom,start,place,draw,answer,returnToStation,roll,view,tick,token,nextRound,hostAction } from "../lib/engine";
import { STATIONS,spaceKind,spaceEffect,JUNCTIONS } from "../lib/stations";
import { SPACES,location,WIDTH,HEIGHT } from "../lib/board";
import { TOPICS,Settings } from "../lib/types";
const settings:Settings={topics:Object.keys(TOPICS) as Settings["topics"],roundSeconds:300,maxRounds:30,winMin:1,winMax:1,loseMin:0,loseMax:0,capacity:3};
function setup(){const r=createRoom("Estações",structuredClone(settings),token()),secret=token(),p=joinRoom(r,"Explorador",2,secret);joinRoom(r,"Companheiro",0,token());start(r);return {r,p,secret};}
function land(position:number,route=0){const s=setup();s.p.badges=STATIONS.filter(x=>x.houses[2]<position).map(x=>x.topic);s.p.pendingMove={position,route,reason:"Teste",after:"land"};s.p.phase="move";place(s.r,s.p,position,route);return s;}
function drain(s:ReturnType<typeof setup>){while(s.p.pendingMove){const m=s.p.pendingMove;place(s.r,s.p,m.position,m.route);}}
function wrong(q:NonNullable<ReturnType<typeof setup>["p"]["assignment"]>["challenge"]){const a=[...q.answer];if(a.length===1)a[0]=(a[0]+1)%q.options.length;else [a[0],a[1]]=[a[1],a[0]];return a;}
test("três rotas independentes mantêm 30 casas e acesso às cinco estações",()=>{
 assert.equal(SPACES.length,3);
 for(let route=0;route<3;route++){
  assert.equal(SPACES[route].length,31);assert.deepEqual(location(route,0),location(route,30));
  assert(SPACES[route].every(p=>p.x>=0&&p.x<=WIDTH&&p.y>=0&&p.y<=HEIGHT));
  for(const station of STATIONS)for(const pos of station.houses)if(route>0)assert.notDeepEqual(location(route,pos),location(0,pos));
 }
});
test("rotas variam obstáculos, impulsos e famílias de cartas",()=>{
 const profiles=[0,1,2].map(route=>Array.from({length:29},(_,n)=>spaceKind(n+1,route)).join());
 assert.equal(new Set(profiles).size,3);assert(spaceEffect(7,0)!>0);assert(spaceEffect(7,2)!<0);
 const kinds=[0,1,2].map(route=>land(6,route).p.assignment!.challenge.kind);assert.deepEqual(kinds,["order","match","debug"]);
});
test("45 casas de estação concedem a própria insígnia somente após puxar e acertar",()=>{
 for(let route=0;route<3;route++)for(const station of STATIONS)for(const pos of station.houses){
  const s=land(pos,route),before=s.p.badges.length;
  assert.equal(view(s.r,s.secret).challenge,undefined);assert.equal(view(s.r,s.secret).stationReward,station.topic);
  draw(s.r,s.p);answer(s.r,s.p,s.p.assignment!.challenge.answer);
  assert.equal(s.p.badges.length,before+1);assert(s.p.badges.includes(station.topic));
  assert.equal(view(s.r,s.secret).feedback!.badgeEarned,station.topic);
 }
});
test("dado e bônus param na primeira estação faltante e não permitem saltar sua barreira",()=>{
 for(let route=0;route<3;route++){
  const s=setup();s.p.route=route;s.p.position=5;roll(s.r,s.p);assert.equal(s.p.pendingMove!.position,4);
 }
 const s=land(7,0);s.p.badges=[];s.p.pendingMove={position:7,route:0,reason:"Impulso",after:"land"};s.p.phase="move";place(s.r,s.p,7,0);
 assert.equal(s.p.pendingMove!.position,4);assert.equal(s.p.blockedStation,"fundamentos");
});
test("erro na estação exige recuo e atalho, bloqueia dado e libera após acerto",()=>{
 const s=land(4,0);draw(s.r,s.p);answer(s.r,s.p,wrong(s.p.assignment!.challenge));
 assert.equal(s.p.blockedStation,"fundamentos");assert.equal(s.p.pendingMove!.position,2);assert(s.p.pendingMove!.shortcut);drain(s);
 hostAction(s.r,"skip",undefined,1);nextRound(s.r,1);assert.throws(()=>roll(s.r,s.p),/bloqueada/);returnToStation(s.r,s.p,"fundamentos");
 assert.equal(s.p.pendingMove!.position,4);assert.throws(()=>place(s.r,s.p,5,0));drain(s);draw(s.r,s.p);answer(s.r,s.p,s.p.assignment!.challenge.answer);
 assert.equal(s.p.blockedStation,undefined);assert.deepEqual(s.p.badges,["fundamentos"]);drain(s);assert.equal(s.p.position,5);
});
test("tempo esgotado na estação mantém bloqueio e nunca premia resposta ausente",()=>{
 const s=land(10,1);s.r.arenas[0].deadline=Date.now()-1;tick(s.r);
 assert.equal(s.p.blockedStation,"encapsulamento");assert(!s.p.badges.includes("encapsulamento"));assert.equal(s.p.position,8);assert.equal(s.r.arenas[0].cursor,1);
 hostAction(s.r,"skip",undefined,1);nextRound(s.r,1);assert.throws(()=>roll(s.r,s.p));returnToStation(s.r,s.p,"encapsulamento");assert.equal(s.p.pendingMove!.position,10);
});
test("erro em cada entroncamento desvia para outra rota e preserva coleção",()=>{
 for(let route=0;route<3;route++)for(const pos of JUNCTIONS){
  const s=land(pos,route),badges=[...s.p.badges];draw(s.r,s.p);answer(s.r,s.p,wrong(s.p.assignment!.challenge));
  assert.equal(s.p.pendingMove!.route,(route+1)%3);assert.equal(s.p.pendingMove!.position,pos);assert(s.p.pendingMove!.shortcut);
  drain(s);assert.equal(s.p.route,(route+1)%3);assert.deepEqual(s.p.badges,badges);
 }
});
test("atalho não antecipa estação, não duplica insígnia e respeita temas desativados",()=>{
 const s=setup();assert.throws(()=>returnToStation(s.r,s.p,"fundamentos"));s.p.position=20;s.p.badges=["fundamentos"];assert.throws(()=>returnToStation(s.r,s.p,"fundamentos"));s.r.settings.topics=s.r.settings.topics.filter(t=>t!=="construtores");assert.throws(()=>returnToStation(s.r,s.p,"construtores"));
 const off=land(28);off.r.settings.topics=off.r.settings.topics.filter(t=>t!=="heranca");off.p.phase="move";off.p.pendingMove={position:28,route:0,reason:"Tema desativado",after:"land"};place(off.r,off.p,28,0);assert(!off.p.assignment!.reward);
});
test("somente coleção completa e retorno à base permitem vencer, inclusive no limite",()=>{
 const s=setup();s.p.position=29;s.p.badges=[...settings.topics];roll(s.r,s.p);drain(s);assert.equal(s.p.position,30);
 assert.deepEqual(s.r.arenas[0].winnerIds,[s.p.id]);
 const limit=setup();limit.r.arenas[0].round=30;limit.r.arenas[0].phase="review";limit.p.position=29;nextRound(limit.r,1);assert.equal(limit.r.arenas[0].phase,"finished");assert.deepEqual(limit.r.arenas[0].winnerIds,[]);
});
