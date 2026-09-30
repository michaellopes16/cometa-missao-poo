"use client";
import { Timer, Dices, Users } from "lucide-react";
import { GameView } from "@/lib/types";
export default function TurnQueue({game}:{game:GameView}){
 const current=game.players.find(p=>p.id===game.turn.playerId),me=game.me;
 const mine=current?.id===me?.id;
 const index=me?game.turn.order.indexOf(me.id):-1;
 const before=index<0?0:(index-game.turn.position+game.turn.order.length)%game.turn.order.length;
 const ordered=game.turn.order.slice(game.turn.position).concat(game.turn.order.slice(0,game.turn.position));
 return <section className={`turn-queue ${mine?"your-turn":""}`} aria-label="Fila de turnos da arena" aria-live="polite">
  <div className="turn-queue-heading"><div><Users size={20}/><strong>Arena {game.arenaId}</strong><span>{game.players.length}/5 exploradores</span></div><span>{game.arenaCount} arena{game.arenaCount===1?"":"s"} na turma</span></div>
  <div className="turn-callout">{game.phase==="lobby"?<><Timer size={23}/><div><h2>Aguarde o início da sua arena</h2><p>A fila segue a ordem de entrada. Cada jogador lança, move e responde em seu turno.</p></div></>:game.phase==="finished"?<><Timer size={23}/><div><h2>Arena encerrada</h2><p>Veja o resultado e sua coleção abaixo.</p></div></>:game.phase==="review"?<><Timer size={23}/><div><h2>Rodada concluída</h2><p>A próxima rodada começa em instantes, na mesma ordem.</p></div></>:<><Dices size={25}/><div><h2>{mine?"É sua vez de jogar!":`Agora joga ${current?.name??"a tripulação"}`}</h2><p>{mine?"Lance o dado ou use o atalho. Complete o movimento e a carta para passar a vez.":me?`Você é o ${before+1}º na fila · ${before} ${before===1?"jogador antes":"jogadores antes"} de você.`:"Somente o explorador da vez pode lançar, mover e responder."}</p></div></>}</div>
  <ol className="turn-order">{ordered.map((id,i)=>{const p=game.players.find(p=>p.id===id);if(!p)return null;return <li key={id} className={`${id===current?.id?"playing":""} ${id===me?.id?"self":""}`}><span>{i+1}</span><div><strong>{p.name}{id===me?.id?" · você":""}</strong><small>{game.phase==="playing"&&i===0?"Jogando agora":i===1?"Próximo da fila":"Aguarda a vez"}</small></div></li>;})}</ol>
 </section>;
}
