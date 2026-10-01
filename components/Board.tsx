"use client";
import { useI18n } from './LanguageProvider';
import { useEffect, useRef, useState } from "react";
import { ZoomIn, ZoomOut, LocateFixed, Map as MapIcon, Move, Check } from "lucide-react";
import { GameView, MASCOTS, ROUTES } from "@/lib/types";
import { gameStations } from "@/lib/curriculum";
import { stationAt, JUNCTIONS, ROUTE_PROFILES, spaceEffect } from "@/lib/stations";
import { COLORS, HEIGHT, WIDTH, BASE, STATION_POINTS, STATION_SPACES, PATH_STRINGS, SPACES, location, travelPoint, kind, Point } from "@/lib/board";
import Pawn from "./Pawn";
import { mapCameraSize, mapCameraOrigin } from "@/lib/map-camera";
import { SpaceIcon, TopicIcon } from "./BoardSymbols";
export { location } from "@/lib/board";
export default function Board({game,busy,onPlace,expanded=false}:{game:GameView;busy:boolean;onPlace:(position:number,route:number)=>void;expanded?:boolean}) {
 const { t, locale } = useI18n();

  const STATIONS=gameStations(game);
  const [animated,setAnimated]=useState<Record<string,Point>>({});
  const previous=useRef<Record<string,{route:number;position:number}>>({});
  const positionsKey=JSON.stringify(game.players.map(p=>[p.id,p.route,p.position]));
  useEffect(()=>{
    const before=previous.current;
    previous.current=Object.fromEntries(game.players.map(p=>[p.id,{route:p.route,position:p.position}]));
    const start=performance.now();let frame:number;
    const duration=Math.min(1500,Math.max(500,...game.players.map(p=>Math.abs(p.position-(before[p.id]?.position??p.position))*110)));
    function animate(now:number){
      const t=Math.min(1,(now-start)/duration),out:Record<string,Point>={};
      for(const p of game.players){
        const old=before[p.id],from=old?location(old.route,old.position):location(p.route,p.position),to=location(p.route,p.position);
        out[p.id]=old&&old.route===p.route&&p.position>=old.position?travelPoint(p.route,old.position+(p.position-old.position)*t):{x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t};
      }
      setAnimated(out);
      if(t<1)frame=requestAnimationFrame(animate);
    }
    if(matchMedia("(prefers-reduced-motion: reduce)").matches)setAnimated(Object.fromEntries(game.players.map(p=>[p.id,location(p.route,p.position)])));
    else frame=requestAnimationFrame(animate);
    return ()=>cancelAnimationFrame(frame);
  },[positionsKey]);
  const svg=useRef<SVGSVGElement>(null), surface=useRef<HTMLDivElement>(null);
  const [zoom,setZoom]=useState(1), [center,setCenter]=useState<Point>({x:WIDTH/2,y:HEIGHT/2});
  useEffect(()=>{
    const el=surface.current;
    const wheel=(event:WheelEvent)=>{event.preventDefault();setZoom(z=>Math.max(1,Math.min(4,z-event.deltaY*.002)));};
    el?.addEventListener("wheel",wheel,{passive:false});
    return ()=>el?.removeEventListener("wheel",wheel);
  },[]);
  const [aspect,setAspect]=useState(WIDTH/HEIGHT),[overview,setOverview]=useState(false);
  useEffect(()=>{
    const el=surface.current;if(!el)return;
    const observer=new ResizeObserver(([entry])=>{const {width,height}=entry.contentRect;if(width>0&&height>0)setAspect(width/height);});
    observer.observe(el);return()=>observer.disconnect();
  },[]);
  const [drag,setDrag]=useState<Point|null>(null), [notice,setNotice]=useState("");
  const pointers=useRef(new Map<number,Point>());
  const gesture=useRef<{mode:"pan"|"piece";point:Point}|null>(null), pinch=useRef<number|null>(null);
  const pending=game.me?.pendingMove, canMove=!!pending&&game.phase==="playing"&&!busy;
  const {width:viewWidth,height:viewHeight}=mapCameraSize(aspect,zoom,expanded,overview);
  const {x,y}=mapCameraOrigin(center,viewWidth,viewHeight);
  const toPoint=(clientX:number,clientY:number)=>{
    const matrix=svg.current?.getScreenCTM();
    return matrix?new DOMPoint(clientX,clientY).matrixTransform(matrix.inverse()):{x:0,y:0};
  };
  function focus() {
    const p=game.me,from=p?location(p.route,p.position):BASE,to=pending?location(pending.route,pending.position):from;
    let frame=mapCameraSize(aspect,1,expanded,false);
    const fit=!!pending&&(frame.width<Math.abs(from.x-to.x)+650||frame.height<Math.abs(from.y-to.y)+500);
    if(fit)frame=mapCameraSize(aspect,1,expanded,true);
    setOverview(fit);
    setCenter({x:(from.x+to.x)/2,y:(from.y+to.y)/2});
    setZoom(pending?Math.max(1,Math.min(3,frame.width/(Math.abs(from.x-to.x)+650),frame.height/(Math.abs(from.y-to.y)+500))):3);
  }
  useEffect(()=>{if(expanded)focus();},[expanded,aspect,pending?.position,pending?.route]);
  useEffect(()=>{if(zoom>1&&game.me)setCenter(location(game.me.route,game.me.position));},[game.me?.route,game.me?.position]);
  useEffect(()=>{setDrag(null);setNotice("");gesture.current=null;},[game.round,game.me?.phase,game.me?.position,pending?.position,pending?.route,expanded]);
  const activeRoute=game.me?.route;
  function renderSpace(point:Point,position:number,route:number,shared=false) {
    const k=kind(position,route),station=gameStations(game).find(s=>s.houses.includes(position)),target=!!pending&&pending.position===position&&pending.route===route;
    const collected=station&&game.me?.badges.includes(station.topic),enabled=!station||game.settings.topics.includes(station.topic);
    const color=station?station.color:COLORS[route];
    const label=station?`${t(station.name)}: ${t(station.badge)}`:k==="mini"?t("Minijogo"):k==="powerup"?t(`Impulso +${spaceEffect(position,route)}`):k==="powerdown"?t(`Meteoro ${spaceEffect(position,route)}`):k==="junction"?t("Entroncamento: erro muda a rota"):t("Carta de treino");
    return <g key={`${route}-${position}`} className={`map-space ${target?"target-space":""}`} opacity={enabled?1:.45}>
      <title>{shared?t("Todas as rotas"):ROUTES[route]} {t("· casa ")}{position} · {t(label)}{collected?t(" · insígnia coletada"):""}</title>
      {target&&<circle cx={point.x} cy={point.y} r="42" fill="none" stroke="white" strokeWidth="6" className="target-halo"/>}
      <circle cx={point.x} cy={point.y} r={station?32:27} fill={target?color:"#132544"} stroke={color} strokeWidth={station?5:3}/>
      {station?<TopicIcon topic={station.topic} x={point.x-18} y={point.y-18} width={36} height={36} color={target?"#10213b":color} strokeWidth={2}/>:<SpaceIcon kind={k as "card"|"mini"|"powerup"|"powerdown"|"junction"} x={point.x-16} y={point.y-16} width={32} height={32} color={target?"#10213b":"#f4fbff"} strokeWidth={2}/>}
      {collected&&<><circle cx={point.x+25} cy={point.y-25} r="13" fill="#69f5de"/><Check x={point.x+15} y={point.y-35} width="20" height="20" color="#10213b" strokeWidth={3}/></>}
      {target&&<g><rect x={point.x-60} y={point.y+43} width="120" height="34" rx="12" fill="#10213b" stroke="white" strokeWidth="2"/><text x={point.x} y={point.y+67} fill="white" fontSize="23" fontWeight="700" textAnchor="middle">{t("CASA ")}{position}</text></g>}
    </g>;
  }
  return <div className="scene-board">
    <div className="map-tools"><span><Move size={16}/> {t("Arraste o mapa · amplie para explorar")}</span><div>
      <button aria-label={t("Diminuir zoom")} disabled={zoom<=1} onClick={()=>setZoom(z=>Math.max(1,z-.5))}><ZoomOut size={18}/></button><output aria-label={t("Zoom do mapa")}>{Math.round(zoom*100)}%</output>
      <button aria-label={t("Aumentar zoom")} disabled={zoom>=4} onClick={()=>setZoom(z=>Math.min(4,z+.5))}><ZoomIn size={18}/></button>
      <button onClick={focus}><LocateFixed size={16}/> {t("Minha região")}</button><button onClick={()=>{setOverview(true);setZoom(1);setCenter({x:WIDTH/2,y:HEIGHT/2});}}><MapIcon size={16}/> {t("Mapa todo")}</button>
    </div></div>
    <div className="board" ref={surface}>
      <svg ref={svg} viewBox={`${x} ${y} ${viewWidth} ${viewHeight}`} aria-label={t("Mapa com três rotas independentes de 30 casas, conectadas nos entroncamentos, e cinco estações obrigatórias. Cada estação tem três casas com seu símbolo. Arraste seu personagem até a casa iluminada.")}
        onPointerDown={e=>{if(e.button!==0)return;pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});svg.current?.setPointerCapture(e.pointerId);if(!gesture.current)gesture.current={mode:"pan",point:toPoint(e.clientX,e.clientY)};}}
        onPointerMove={e=>{
          if(!pointers.current.has(e.pointerId))return;pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});const a=[...pointers.current.values()];
          if(a.length===2&&gesture.current?.mode!=="piece"){const distance=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(pinch.current)setZoom(z=>Math.max(1,Math.min(4,z*distance/pinch.current!)));pinch.current=distance;return;}
          const g=gesture.current;if(!g)return;const pt=toPoint(e.clientX,e.clientY);
          if(g.mode==="piece")setDrag(pt);else setCenter(c=>({x:Math.max(0,Math.min(WIDTH,c.x+g.point.x-pt.x)),y:Math.max(0,Math.min(HEIGHT,c.y+g.point.y-pt.y))}));
        }}
        onPointerUp={e=>{
          if(gesture.current?.mode==="piece"&&canMove&&pending){const pt=toPoint(e.clientX,e.clientY),target=location(pending.route,pending.position);if(Math.hypot(pt.x-target.x,pt.y-target.y)<62)onPlace(pending.position,pending.route);else setNotice(t(`Casa incorreta. Solte na casa ${pending.position} iluminada de ${ROUTES[pending.route]}.`));}
          pointers.current.delete(e.pointerId);pinch.current=null;gesture.current=null;setDrag(null);
        }} onPointerCancel={e=>{pointers.current.delete(e.pointerId);pinch.current=null;gesture.current=null;setDrag(null);}}>
        <image href="/board-world-v2.png" width={WIDTH} height={HEIGHT}/>
        {PATH_STRINGS.map((path,route)=><g key={route} opacity={activeRoute===undefined||activeRoute===route?1:.48}>
          <polyline points={path} fill="none" stroke="#0a163d" strokeWidth="19" opacity=".75"/>
          <polyline points={path} fill="none" stroke={COLORS[route]} strokeWidth={activeRoute===route?7:5}/>
        </g>)}
        {JUNCTIONS.map(position=><g key={`junction-${position}`} opacity=".65">{COLORS.map((_,route)=>{const a=location(route,position),b=location((route+1)%3,position);return <path key={route} d={`M ${a.x} ${a.y} Q ${(a.x+b.x)/2} ${(a.y+b.y)/2-75} ${b.x} ${b.y}`} fill="none" stroke="#e2e9ff" strokeWidth="4" strokeDasharray="12 12"><title>{t("Entroncamento: erro na carta desvia para a próxima rota")}</title></path>;})}</g>)}
        {SPACES.map((spaces,route)=><g key={route} opacity={activeRoute===undefined||activeRoute===route?1:.72}>{spaces.slice(1,30).map((point,n)=>stationAt(n+1)?null:renderSpace(point,n+1,route))}</g>)}
        {STATIONS.map((station,i)=>{
          const at=STATION_POINTS[i],enabled=game.settings.topics.includes(station.topic);
          return <g key={station.topic} opacity={enabled?1:.5}>
            <rect x={at.x-208} y={at.y-185} width="416" height="66" rx="19" fill="#101d36" stroke={station.color} strokeWidth="3"/>
            <TopicIcon topic={station.topic} x={at.x-184} y={at.y-171} width={36} height={36} color={station.color}/>
            <text x={at.x+12} y={at.y-144} textAnchor="middle" fill="white" fontSize="25" fontWeight="700">{t(station.name)}</text>
            <text x={at.x} y={at.y-88} textAnchor="middle" fill="white" stroke="#10213b" strokeWidth="6" paintOrder="stroke" fontSize="23">{enabled?t("3 casas para conquistar a insígnia"):t("Conteúdo fora desta partida")}</text>
          </g>;
        })}
        {STATION_SPACES.map(s=>renderSpace(s.point,s.position,s.route))}
        {pending?.shortcut&&game.me&&(()=>{const from=location(game.me.route,game.me.position),to=location(pending.route,pending.position);return <path d={`M ${from.x} ${from.y} Q ${(from.x+to.x)/2-80} ${(from.y+to.y)/2-80} ${to.x} ${to.y}`} stroke="white" strokeWidth="6" strokeDasharray="18 15" fill="none" opacity=".85"/>;})()}
        <g><rect x={BASE.x-174} y={BASE.y+32} width="348" height="68" rx="24" fill="#152440" stroke="#ffdb84" strokeWidth="4"/><text x={BASE.x} y={BASE.y+76} fill="white" fontWeight="800" fontSize="28" textAnchor="middle">{t("BASE · INÍCIO / CHEGADA")}</text></g>
        {game.players.map((p,i)=>{
          const me=p.id===game.me?.id,pt=me&&drag?drag:(animated[p.id]??location(p.route,p.position));
          const same=game.players.filter(a=>a.position===p.position&&(a.route===p.route||p.position===0||p.position===30));
          const offset=same.findIndex(a=>a.id===p.id),dx=same.length===1?0:(offset%5-2)*47,dy=Math.floor(offset/5)*40;
          return <g key={p.id} transform={`translate(${pt.x+(drag&&me?0:dx)},${pt.y-dy})`} className={`avatar-piece ${me?"is-mine":""} ${me&&canMove?"can-drag":""}`}
            onPointerDown={e=>{if(e.button===0&&me&&canMove){e.stopPropagation();pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});svg.current?.setPointerCapture(e.pointerId);gesture.current={mode:"piece",point:pt};setDrag(pt);setNotice("");}}}>
            <title>{p.name} · {MASCOTS[p.mascot]} · {t(ROUTES[p.route])} {t("· casa ")}{p.position}</title>
            <ellipse cy="1" rx="39" ry="12" fill="#071528" opacity=".7"/>
            {me&&<ellipse cy="-3" rx="43" ry="16" fill="none" stroke={canMove?"white":COLORS[p.route]} strokeWidth="5"/>}
            <rect x="-49" y="-132" width="98" height="133" fill="transparent" pointerEvents="all"/>
            <foreignObject x="-49" y="-132" width="98" height="133" className="pawn-wrapper"><Pawn index={p.mascot}/></foreignObject>
            <rect x="-43" y="12" width="86" height="26" rx="10" fill={me?COLORS[p.route]:"#14243e"}/><text x="0" y="31" textAnchor="middle" fill={me?"#10213b":"white"} fontSize="18" fontWeight="800">{i+1}{me?t(" · você"):""}</text>
          </g>;
        })}
      </svg>
    </div>
    <div className="route-key">{ROUTES.map((r,i)=><span key={r} className={activeRoute===i?"current-route":""}><i style={{background:COLORS[i]}}/>{r}<small>{ROUTE_PROFILES[i]}</small></span>)}</div>
    {notice&&<p role="alert" className="map-notice">{t(notice)}</p>}
  </div>;
}
