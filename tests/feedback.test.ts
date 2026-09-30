import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoom,joinRoom,start,answer,place,view,token,tick } from '../lib/engine';
import { CHALLENGES } from '../lib/challenges';
import { answerFeedback } from '../lib/answer-feedback';
import { Settings } from '../lib/types';
const settings:Settings={topics:['fundamentos','encapsulamento','construtores','relacoes','heranca'],roundSeconds:120,maxRounds:20,winMin:4,winMax:4,loseMin:2,loseMax:2,capacity:40};
function setup(position:number,reward?:'fundamentos'){
 const r=createRoom('QA de resultado',structuredClone(settings),token()),secret=token(),p=joinRoom(r,'Explorador',0,secret);joinRoom(r,'Companheiro',1,token());start(r);p.route=0;p.position=position;
 const q=structuredClone(CHALLENGES.find(q=>q.kind==='quiz'&&q.topic==='fundamentos')!);
 p.assignment={challenge:q,answered:false,reward};p.phase='challenge';return{r,p,secret,q};
}
function respond(s:ReturnType<typeof setup>,correct:boolean){answer(s.r,s.p,correct?s.q.answer:[(s.q.answer[0]+1)%s.q.options.length]);return view(s.r,s.secret);}
test('erro comum informa o recuo real e mantém o resultado após confirmar a casa',()=>{
 const s=setup(8);s.p.badges=['fundamentos'];const g=respond(s,false);assert.equal(g.feedback!.delta,-2);assert.equal(g.feedback!.movement!.to,6);assert.match(answerFeedback(g).headline,/você errou/);assert.equal(answerFeedback(g).message,'Você vai precisar voltar 2 casas.');
 const m=s.p.pendingMove!;place(s.r,s.p,m.position,m.route);const after=view(s.r,s.secret);assert.equal(answerFeedback(after).message,'Você voltou 2 casas.');assert.equal(after.feedback!.correct,false);
});
test('erro de estação informa o retorno obrigatório mesmo quando o recuo configurado é zero',()=>{
 const s=setup(3,'fundamentos');s.r.settings.loseMin=0;s.r.settings.loseMax=0;const g=respond(s,false);
 assert.equal(Math.abs(s.p.assignment!.delta!),0);assert.equal(g.feedback!.delta,-1);assert.equal(g.feedback!.movement!.to,2);assert.match(answerFeedback(g).message,/voltar 1 casa até o acesso/);assert.match(answerFeedback(g).note!,/Voltar por atalho/);
});
test('erro no entroncamento informa mudança de rota na mesma casa, sem inventar um recuo',()=>{
 const s=setup(6);s.p.badges=['fundamentos'];const g=respond(s,false);assert.equal(s.p.assignment!.delta,-2);assert.equal(g.feedback!.delta,0);assert.equal(g.feedback!.movement!.toRoute,1);assert.match(answerFeedback(g).message,/Vale Lunar na mesma casa/);assert(!answerFeedback(g).message.includes('voltar'));
});
test('acerto próximo da chegada informa uma casa real, mesmo com bônus sorteado de quatro',()=>{
 const s=setup(29);s.p.badges=[...settings.topics];const g=respond(s,true);assert.equal(s.p.assignment!.delta,4);assert.equal(g.feedback!.delta,1);assert.equal(answerFeedback(g).message,'Você vai avançar 1 casa.');
 const m=s.p.pendingMove!;place(s.r,s.p,m.position,m.route);const after=view(s.r,s.secret);assert.equal(after.phase,'finished');assert.equal(answerFeedback(after).message,'Você avançou 1 casa.');assert.match(answerFeedback(after).headline,/você acertou/);
});
test('acerto que coleta insígnia mantém explícitos o resultado e a conquista',()=>{
 const s=setup(4,'fundamentos');const g=respond(s,true);assert.match(answerFeedback(g).headline,/você acertou/);assert.equal(g.feedback!.movement!.to,8);assert.equal(answerFeedback(g).badge,s.r.curriculum.topics.fundamentos.badge);
});
test('movimento bloqueado por estação anterior mostra o retorno real após um acerto',()=>{
 const s=setup(20);const g=respond(s,true);assert.equal(g.feedback!.correct,true);assert.equal(g.feedback!.delta,-16);assert.match(answerFeedback(g).message,/voltar 16 casas até a estação pendente/);assert.match(answerFeedback(g).note!,/passagem está bloqueada/);
});
test('erro sem deslocamento não promete avançar ou voltar casas',()=>{
 const s=setup(8);s.p.badges=['fundamentos'];s.r.settings.loseMin=0;s.r.settings.loseMax=0;const g=respond(s,false);assert.equal(g.feedback!.delta,0);assert.equal(answerFeedback(g).message,'Você permanece nesta casa.');
});
test('prazo esgotado é identificado e informa o movimento que já foi aplicado pelo servidor',()=>{
 const s=setup(8);s.p.badges=['fundamentos'];s.r.arenas[0].deadline=Date.now()-1;tick(s.r);const g=view(s.r,s.secret);assert.equal(g.feedback!.timedOut,true);assert.equal(answerFeedback(g).headline,'Tempo esgotado!');assert.equal(answerFeedback(g).message,'Você voltou 2 casas.');assert.equal(s.p.position,6);
});
