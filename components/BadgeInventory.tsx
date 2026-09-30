"use client";
import { useI18n } from './LanguageProvider';
import { Award, Check, MapPin, Undo2, LockKeyhole } from "lucide-react";
import { GameView, TOPICS, Topic } from "@/lib/types";
import { gameStations, topicName } from "@/lib/curriculum";
import { stationAt } from "@/lib/stations";
import { TopicIcon } from "./BoardSymbols";
export default function BadgeInventory({game,busy,onReturn}:{game:GameView;busy:boolean;onReturn:(topic:Topic)=>void}) {
 const { t, locale } = useI18n();

  const me=game.me;
  if(!me)return null;
  const stations=gameStations(game).filter(s=>game.settings.topics.includes(s.topic));
  const complete=stations.every(s=>me.badges.includes(s.topic));
  return <section className="inventory-panel" aria-label={t("Inventário de insígnias")}>
    <div className="inventory-heading"><div><Award size={23}/><h2>{t("Sua coleção")}</h2></div><strong>{me.badges.length}<span> / {stations.length}</span></strong></div>
    <p className="inventory-intro">{complete?t("Coleção completa! Volte à base para concluir sua missão."):t("Colete as insígnias dos conteúdos ativos. A passagem só abre quando você acerta a carta.")}</p>
    <div className="inventory-grid">
      {stations.map(station=>{
        const earned=me.badges.includes(station.topic),here=stationAt(me.position)?.topic===station.topic;
        const reached=me.position>=station.houses[0]||me.blockedStation===station.topic;
        const canReturn=!earned&&reached&&(!me.blockedStation||me.blockedStation===station.topic)&&me.phase==="roll"&&game.phase==="playing";
        return <article key={station.topic} className={`badge-slot ${earned?"collected":""} ${here?"at-station":""}`} style={{"--badge-color":station.color} as React.CSSProperties}>
          <div className="badge-emblem"><TopicIcon topic={station.topic} size={28}/>{earned?<Check className="badge-state" size={16}/>:<LockKeyhole className="badge-state" size={14}/>}</div>
          <div className="badge-description"><h3>{t(station.badge)}</h3><p>{t(topicName(game,station.topic))}</p><small><MapPin size={12}/>{t(station.name)} · {station.houses.join(", ")}</small></div>
          <span className="badge-status">{earned?t("Coletada"):here?t("Nesta estação"):reached?t("Passagem bloqueada"):t("No seu percurso")}</span>
          {canReturn&&<button className="badge-return" disabled={busy} onClick={()=>onReturn(station.topic)}><Undo2 size={15}/>{t("Voltar por atalho")}</button>}
        </article>;
      })}
    </div>
    <details className="collection-rules"><summary>{t("Como coletar e usar os atalhos?")}</summary><p>{t("Todos os caminhos visitam as cinco estações. Cada estação tem três casas com o símbolo da insígnia. Pare, puxe a carta e acerte. O dado e os impulsos param na estação se você ainda não conquistou sua insígnia.")}</p><p>{t("Errou? Recue ao acesso da estação. Na próxima rodada, use ")}<strong>{t("Voltar por atalho")}</strong> {t("para entrar novamente e tentar outra carta, em vez de lançar o dado. A passagem fica bloqueada até o acerto. As insígnias conquistadas ficam com você ao mudar de rota ou recuar.")}</p><p>{t("As linhas tracejadas conectam os entroncamentos: um erro na carta daquele ponto desvia para outra rota, com obstáculos diferentes. A vitória exige a coleção completa e o retorno à base.")}</p></details>
  </section>;
}
