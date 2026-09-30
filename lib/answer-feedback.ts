import { GameView,ROUTES } from './types';
import { Locale,translate } from './i18n';

export function answerFeedback(game:Pick<GameView,'feedback'|'me'|'curriculum'>,locale:Locale='pt'){
 const t=(source:string,values?:Record<string,string|number>)=>translate(source,locale,values);
 const f=game.feedback!;
 const headline=t(f.timedOut?'Tempo esgotado!':f.correct?'Muito bem, você acertou!':'Que pena, você errou!');
 const pending=!!game.me?.pendingMove,m=f.movement;
 let message=t(pending?'Confirme o movimento destacado no tabuleiro.':'Sua resposta já foi registrada.');
 if(m){
  const count=Math.abs(m.to-m.from),values={n:count,spaces:t(count===1?'casa':'casas')};
  if(m.kind==='route-change')message=t(pending?'Você precisa mudar para {route} na mesma casa.':'Você mudou para {route} na mesma casa.',{route:t(ROUTES[m.toRoute])});
  else if(m.to>m.from)message=t(pending?'Você vai avançar {n} {spaces}.':'Você avançou {n} {spaces}.',values);
  else if(m.to<m.from){const where=m.kind==='station-return'?t(f.correct?' até a estação pendente':' até o acesso da estação'):'';message=t(pending?'Você vai precisar voltar {n} {spaces}{where}.':'Você voltou {n} {spaces}{where}.',{...values,where});}
  else message=t('Você permanece nesta casa.');
 }
 const blocked=game.me?.blockedStation;
 const note=blocked?t('A passagem está bloqueada. Na sua próxima vez, use “Voltar por atalho” na coleção e acerte a carta para conquistar {badge}.',{badge:t(game.curriculum.topics[blocked].badge)}):m?.kind==='route-change'?t('O próximo trecho tem outros obstáculos e desafios.'):undefined;
 const badge=f.badgeEarned?t(game.curriculum.topics[f.badgeEarned].badge):undefined;
 return {headline,message,note,badge,pending,destination:m?t('Casa {n} · {route}',{n:m.to,route:t(ROUTES[m.toRoute])}):undefined};
}
