'use client';
import { useEffect,useRef } from 'react';
import { CheckCircle2,XCircle,Timer,Medal } from 'lucide-react';
import { GameView } from '@/lib/types';
import { answerFeedback } from '@/lib/answer-feedback';

export default function AnswerFeedback({game}:{game:GameView}){
 const panel=useRef<HTMLElement>(null),f=game.feedback!;
 const copy=answerFeedback(game),Icon=f.timedOut?Timer:f.correct?CheckCircle2:XCircle;
 useEffect(()=>{
  panel.current?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'});
  panel.current?.focus({preventScroll:true});
 },[f.challengeId,game.round]);
 return <section ref={panel} tabIndex={-1} role="status" aria-live="polite" aria-atomic="true" className={`answer-result ${f.correct?'correct':'incorrect'}`}>
  <div className="answer-result-heading"><Icon size={38} aria-hidden="true"/><div><div className="eyebrow">RESULTADO DA SUA RESPOSTA</div><h2>{copy.headline}</h2></div></div>
  {f.timedOut&&<p>O desafio ficou sem resposta dentro do prazo.</p>}
  <p className="answer-movement">{copy.message}</p>
  {copy.destination&&<p className="answer-destination">{copy.pending?'Destino':'Movimento concluído'}: {copy.destination}</p>}
  {copy.note&&<p className="answer-rule">{copy.note}</p>}
  {copy.badge&&<p className="answer-badge"><Medal size={22}/>Insígnia conquistada: {copy.badge}</p>}
  <div className="answer-explanation"><strong>Entenda a resposta</strong><p>{f.explanation}</p><details><summary>Ver resposta correta</summary><pre>{f.answer.join('\n')}</pre></details></div>
  {!copy.pending&&<p className="answer-next">{game.phase==='finished'?'Confira o resultado da arena e sua coleção.':game.phase==='review'?'A próxima rodada começa em instantes.':'Seu turno terminou. Acompanhe na fila quem está jogando.'}</p>}
 </section>;
}
