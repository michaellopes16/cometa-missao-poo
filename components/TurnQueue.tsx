"use client";
import { useI18n } from './LanguageProvider';
import { Timer, Dices, Users } from "lucide-react";
import { GameView } from "@/lib/types";
export default function TurnQueue({game}:{game:GameView}){
 const { t, locale } = useI18n();

 const current=game.players.find(p=>p.id===game.turn.playerId),me=game.me;
 const mine=current?.id===me?.id;
 const index=me?game.turn.order.indexOf(me.id):-1;
 const before=index<0?0:(index-game.turn.position+game.turn.order.length)%game.turn.order.length;
 const ordered=game.turn.order.slice(game.turn.position).concat(game.turn.order.slice(0,game.turn.position));
 return <section className={`turn-queue ${mine?"your-turn":""}`} aria-label={t("Fila de turnos da arena")} aria-live="polite">
  <div className="turn-queue-heading"><div><Users size={20}/><strong>{t("Arena ")}{game.arenaId}</strong><span>{game.players.length}{t("/5 exploradores")}</span></div><span>{game.arenaCount} {t("arena")}{game.arenaCount===1?"":"s"} {t("na turma")}</span></div>
  <div className="turn-callout">{game.phase==="lobby"?<><Timer size={23}/><div><h2>{t("Aguarde o início da sua arena")}</h2><p>{t("A fila segue a ordem de entrada. Cada jogador lança, move e responde em seu turno.")}</p></div></>:game.phase==="finished"?<><Timer size={23}/><div><h2>{t("Arena encerrada")}</h2><p>{t("Veja o resultado e sua coleção abaixo.")}</p></div></>:game.phase==="review"?<><Timer size={23}/><div><h2>{t("Rodada concluída")}</h2><p>{t("A próxima rodada começa em instantes, na mesma ordem.")}</p></div></>:<><Dices size={25}/><div><h2>{mine?t("É sua vez de jogar!"):t(`Agora joga ${current?.name??t("a tripulação")}`)}</h2><p>{mine?t("Lance o dado ou use o atalho. Complete o movimento e a carta para passar a vez."):me?t("Sua posição na fila: {n}. Jogadores antes de você: {before}.",{n:before+1,before}):t("Somente o explorador da vez pode lançar, mover e responder.")}</p></div></>}</div>
  {game.phase==="playing"&&<p className="muted">{t("Quando o tempo acaba, a vez passa automaticamente para o próximo jogador.")}</p>}
  <ol className="turn-order">{ordered.map((id,i)=>{const p=game.players.find(p=>p.id===id);if(!p)return null;return <li key={id} className={`${id===current?.id?"playing":""} ${id===me?.id?"self":""}`}><span>{i+1}</span><div><strong>{p.name}{id===me?.id?t(" · você"):""}</strong><small>{game.phase==="playing"&&i===0?t("Jogando agora"):i===1?t("Próximo da fila"):t("Aguarda a vez")}</small></div></li>;})}</ol>
 </section>;
}
