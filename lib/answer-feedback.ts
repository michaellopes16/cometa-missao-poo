import { GameView,ROUTES } from './types';

export function answerFeedback(game:Pick<GameView,'feedback'|'me'|'curriculum'>){
 const f=game.feedback!;
 const headline=f.timedOut?'Tempo esgotado!':f.correct?'Muito bem, você acertou!':'Que pena, você errou!';
 const pending=!!game.me?.pendingMove,m=f.movement;
 let message=pending?'Confirme o movimento destacado no tabuleiro.':'Sua resposta já foi registrada.';
 if(m){
  const count=Math.abs(m.to-m.from),houses=`${count} ${count===1?'casa':'casas'}`;
  if(m.kind==='route-change')message=pending?`Você precisa mudar para ${ROUTES[m.toRoute]} na mesma casa.`:`Você mudou para ${ROUTES[m.toRoute]} na mesma casa.`;
  else if(m.to>m.from)message=pending?`Você vai avançar ${houses}.`:`Você avançou ${houses}.`;
  else if(m.to<m.from){const where=m.kind==='station-return'?(f.correct?' até a estação pendente':' até o acesso da estação'):'';message=pending?`Você vai precisar voltar ${houses}${where}.`:`Você voltou ${houses}${where}.`;}
  else message='Você permanece nesta casa.';
 }
 const blocked=game.me?.blockedStation;
 const note=blocked?`A passagem está bloqueada. Na sua próxima vez, use “Voltar por atalho” na coleção e acerte a carta para conquistar ${game.curriculum.topics[blocked].badge}.`:m?.kind==='route-change'?'O próximo trecho tem outros obstáculos e desafios.':undefined;
 const badge=f.badgeEarned?game.curriculum.topics[f.badgeEarned].badge:undefined;
 return {headline,message,note,badge,pending,destination:m?`Casa ${m.to} · ${ROUTES[m.toRoute]}`:undefined};
}
