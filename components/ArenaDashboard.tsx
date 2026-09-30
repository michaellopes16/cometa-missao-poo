"use client";
import { useI18n } from './LanguageProvider';
import { Users, Dices, Rocket, Eye, Download, Flag, Timer } from "lucide-react";
import { GameView } from "@/lib/types";
import Pawn from "./Pawn";
const PHASES={lobby:"Aguardando início",playing:"Em jogo",review:"Entre rodadas",finished:"Encerrada"};
export default function ArenaDashboard({game,busy,onWatch,onAction,onExport}:{game:GameView;busy:boolean;onWatch:(arena:number)=>void;onAction:(action:string,extra?:Record<string,unknown>)=>Promise<unknown>;onExport:()=>void}){
 const { t, locale } = useI18n();

 const arenas=game.arenas??[],waiting=arenas.filter(a=>a.phase==="lobby"&&a.players.length);
 return <section className="arena-dashboard">
  <div className="teacher-section-heading"><div><div className="eyebrow">{t("GESTÃO DA TURMA")}</div><h2>{t("Um código. Até oito arenas.")}</h2><p>{t("Cada grupo de cinco alunos tem uma fila e um relógio próprios. As arenas são criadas automaticamente na entrada da turma.")}</p></div><div className="teacher-actions"><button className="button primary" disabled={busy||!waiting.length} onClick={()=>onAction("start",{allArenas:true})}><Rocket size={18}/>{t("Iniciar arenas em espera")}</button><button className="button ghost" onClick={onExport}><Download size={17}/>{t("Relatório da turma")}</button></div></div>
  <div className="classroom-stats"><div><Users/><strong>{game.totalPlayers}/{game.settings.capacity}</strong><span>{t("alunos na turma")}</span></div><div><Flag/><strong>{arenas.length}/8</strong><span>{t("arenas criadas")}</span></div><div><Dices/><strong>{arenas.filter(a=>a.phase==="playing").length}</strong><span>{t("turnos em andamento")}</span></div></div>
  {!arenas.length?<div className="teacher-empty"><Users size={34}/><h3>{t("Aguardando os alunos")}</h3><p>{t("Compartilhe o código ")}{game.code}{t(". A primeira arena aparece assim que alguém entrar; o sexto aluno abre a arena 2.")}</p></div>:<div className="arena-grid">{arenas.map(a=>{
   const current=a.players.find(p=>p.id===a.order[a.cursor]);
   return <article className={`arena-card arena-${a.phase}`} key={a.id}><header><div><Flag size={18}/><h3>{t("Arena ")}{a.id}</h3></div><span>{t(PHASES[a.phase])}</span></header><div className="arena-turn"><Dices size={20}/><div><strong>{a.phase==="playing"?t(`Vez de ${current?.name??"explorador"}`):a.phase==="finished"?a.finishReason:t("Fila pronta para a missão")}</strong><small>{a.players.length}{t("/5 alunos · rodada ")}{a.round}/{game.settings.maxRounds}</small></div></div><ol className="arena-roster">{a.order.map((id,i)=>{const p=a.players.find(p=>p.id===id);if(!p)return null;return <li key={id}><div className="roster-pawn"><Pawn index={p.mascot}/></div><div><strong>{p.name}</strong><small>{p.badges.length}/{game.settings.topics.length} {t("insígnias · casa ")}{p.position}</small></div><span>{a.phase==="playing"&&i===a.cursor?t("Sua vez"):`${i+1}º`}</span></li>;})}</ol><div className="arena-card-actions"><button className="button ghost" onClick={()=>onWatch(a.id)}><Eye size={17}/>{t("Acompanhar arena")}</button>{a.phase==="lobby"&&<button className="button primary" disabled={busy} onClick={()=>onAction("start",{arenaId:a.id})}><Rocket size={17}/>{t("Iniciar")}</button>}{a.phase==="review"&&<button className="button ghost" disabled={busy} onClick={()=>onAction("next",{arenaId:a.id})}><Timer size={17}/>{t("Próxima rodada")}</button>}</div></article>;
  })}</div>}
 </section>;
}
