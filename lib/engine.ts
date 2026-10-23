import {
  createHash,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from "node:crypto";
import { CHALLENGES } from "./challenges";
import { STATIONS, stationAt, spaceKind, spaceEffect, challengeKinds, JUNCTIONS } from "./stations";
import {
  GameView,
  Arena,
  Challenge,
  Curriculum,
  Room,
  Settings,
  Player,
  ChallengeKind,
  TOPICS,
  Topic,
  ROUTES,
} from "./types";
import { DEFAULT_CURRICULUM, gameStations } from "./curriculum";
import { Locale } from './i18n';
import { questionInLanguage,withKnownTranslations } from './i18n/questions';
import { configureQuestionSelection, selectedQuestions } from './question-subjects';
import { reviseDefaultQuestions } from './question-revisions';
export class GameError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export const token = () => randomBytes(32).toString("hex");
export const hash = (s: string) => createHash("sha256").update(s).digest("hex");
export const sameSecret = (a: string, b: string) =>
  timingSafeEqual(Buffer.from(hash(a)), Buffer.from(hash(b)));
const pick = <T>(a: T[]) => a[randomInt(a.length)];
export function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
export function createRoom(
  name: string,
  settings: Settings,
  hostToken: string,
): Room {
  return {
    code: randomBytes(4).toString("hex").toUpperCase(),
    name,
    hostHash: hash(hostToken),
    settings,
    arenas: [],
    questions: structuredClone(CHALLENGES),
    curriculum: structuredClone(DEFAULT_CURRICULUM),
    phase: "lobby",
    round: 0,
    deadline: 0,
    created: Date.now(),
    expires: Date.now() + 24 * 3600_000,
    players: [],
    messages: [],
    winnerIds: [],
    version: 0,
  };
}
export function system(r: Room, text: string, arenaId?:number) {
  r.messages.push({
    id: randomBytes(6).toString("hex"),
    playerId: "system",
    name: "Central COMETA",
    text,
    at: Date.now(),
    system: true,
    arenaId,
  });
  r.messages = r.messages.slice(-400);
}
export function joinRoom(
  r: Room,
  name: string,
  mascot: number,
  secret: string,
) {
  ensureRoom(r);
  if(r.phase === "finished") throw new GameError("Esta turma já encerrou a missão. Entre em outra sala.");
  if (r.players.filter((p) => !p.kicked).length >= r.settings.capacity)
    throw new GameError("A sala está cheia.");
  if (
    r.players.some(
      (p) => !p.kicked && p.name.toLowerCase() === name.toLowerCase(),
    )
  )
    throw new GameError(
      "Este nome já está na sala. Use outro nome ou seu sobrenome.",
    );
  let arena=r.arenas.find(a=>a.phase==="lobby"&&active(r,a.id).length<5);
  if(!arena){
    if(r.arenas.length>=8)throw new GameError("As oito arenas estão completas ou já começaram. Aguarde uma nova turma.");
    arena={id:r.arenas.length+1,phase:"lobby",round:0,deadline:0,order:[],cursor:0,turnSerial:0,winnerIds:[]};
    r.arenas.push(arena);
  }
  const p: Player = {
    id: randomBytes(8).toString("hex"),
    arenaId:arena.id,
    tokenHash: hash(secret),
    name,
    mascot,
    route: 0,
    position: 0,
    badges: [],
    correct: 0,
    attempts: 0,
    seen: [],
    phase: "wait",
    lastSeen: Date.now(),
    muted: false,
    kicked: false,
    lastChat: 0,
    stats: {},
  };
  r.players.push(p);
  arena.order.push(p.id);
  system(r, `${name} entrou na arena ${arena.id}.`,arena.id);
  syncRoom(r);
  return p;
}
export function identity(r: Room, secret: string, teacherId?:string) {
  if(teacherId&&r.teacherId===teacherId)return {isHost:true,player:undefined};
  const h = hash(secret);
  if (h === r.hostHash) return { isHost: true, player: undefined };
  const player = r.players.find((p) => p.tokenHash === h && !p.kicked);
  if (!player) throw new GameError("Sua sessão não é válida nesta sala.", 403);
  return { isHost: false, player };
}
const active = (r:Room,arenaId?:number)=>r.players.filter(p=>!p.kicked&&(arenaId===undefined||p.arenaId===arenaId));
export function getArena(r:Room,id:number){const a=r.arenas.find(a=>a.id===id);if(!a)throw new GameError("Arena não encontrada.",404);return a;}
function syncRoom(r:Room){
 r.phase=r.arenas.length&&r.arenas.every(a=>a.phase==="finished")?"finished":r.arenas.some(a=>a.phase!=="lobby")?"playing":"lobby";
 r.round=Math.max(0,...r.arenas.map(a=>a.round));
 r.deadline=Math.min(...r.arenas.filter(a=>a.deadline>0).map(a=>a.deadline));if(!Number.isFinite(r.deadline))r.deadline=0;
 r.winnerIds=r.arenas.flatMap(a=>a.winnerIds);if(r.phase==="finished")r.finishReason="Todas as arenas foram encerradas.";
}
function finishArena(r:Room,a:Arena,reason:string,winners:string[]=[]){
 a.phase="finished";a.deadline=0;a.finishReason=reason;a.winnerIds=winners;
 for(const p of active(r,a.id)){p.pendingMove=undefined;p.phase="done";}
 system(r,`Arena ${a.id} encerrada. ${reason}`,a.id);syncRoom(r);
}
function activate(r:Room,a:Arena){
 const p=active(r,a.id).find(p=>p.id===a.order[a.cursor]);
 if(!p){finishArena(r,a,"Não há mais participantes.");return;}
 p.phase="roll";p.assignment=undefined;p.pendingMove=undefined;p.lastRoll=undefined;p.lastEffect=undefined;
 a.turnSerial++;a.deadline=Date.now()+r.settings.roundSeconds*1000;
 system(r,`Arena ${a.id} · turno de ${p.name} (${a.cursor+1}/${a.order.length}).`,a.id);syncRoom(r);
}
function newRound(r:Room,a:Arena){
 a.phase="playing";a.round++;a.cursor=0;
 for(const p of active(r,a.id))p.phase="wait";
 activate(r,a);
}
export function ensureRoom(r:Room){
 r.questions??=structuredClone(CHALLENGES);r.curriculum??=structuredClone(DEFAULT_CURRICULUM);
 r.questions=reviseDefaultQuestions(r.questions);
 if(r.arenas)return;
 r.arenas=[];
 const players=r.players.filter(p=>!p.kicked);
 players.forEach((p,i)=>{p.arenaId=Math.floor(i/5)+1;p.route%=3;if(p.initialRoute!==undefined)p.initialRoute%=3;});
 for(let i=0;i<Math.ceil(players.length/5);i++){
  const members=players.slice(i*5,i*5+5),phase=r.phase==="finished"?"finished":r.phase==="lobby"?"lobby":"playing";
  const a:Arena={id:i+1,phase,round:r.round,deadline:0,order:members.map(p=>p.id),cursor:0,turnSerial:0,winnerIds:r.winnerIds.filter(id=>members.some(p=>p.id===id)),finishReason:r.finishReason};
  r.arenas.push(a);
  for(const p of members){p.phase=phase==="finished"?"done":"wait";p.assignment=undefined;p.pendingMove=undefined;}
  if(phase==="playing")activate(r,a);
 }
 syncRoom(r);
}
export function assertTurn(r:Room,p:Player){
 const a=getArena(r,p.arenaId);
 if(a.phase!=="playing"||a.order[a.cursor]!==p.id)throw new GameError("Aguarde sua vez na fila da arena.",409);
 return a;
}
function readyBank(r:Room){
 const missing=r.settings.topics.filter(t=>!selectedQuestions(r).some(q=>q.topic===t));
 if(missing.length)throw new GameError(`Adicione ou ative uma questão para: ${missing.map(t=>r.curriculum.topics[t].name).join(", ")}.`);
}
export function start(r:Room,arenaId?:number){
 ensureRoom(r);if(r.arenas.every(a=>a.phase==="lobby")){try{configureQuestionSelection(r);}catch(e){throw new GameError((e as Error).message);}}readyBank(r);
 const targets=r.arenas.filter(a=>(arenaId===undefined||a.id===arenaId)&&a.phase==="lobby"&&active(r,a.id).length>0);
 if(!targets.length)throw new GameError("Não há arena aguardando participantes para iniciar.");
 const routes=shuffle([0,1,2]);let routeOffset=0;
 for(const a of targets){
  const members=shuffle(active(r,a.id));members.forEach((p,i)=>{p.route=routes[(routeOffset+i)%3];p.initialRoute=p.route;});routeOffset+=members.length;
  system(r,`Arena ${a.id}: rotas sorteadas. Cada explorador joga em seu próprio turno; a fila segue a ordem de entrada. Conquiste todas as insígnias antes de voltar à base.`,a.id);
  newRound(r,a);
 }
}
export const tile = spaceKind;
function assign(r: Room, p: Player, mini: boolean) {
  const station = gameStations(r).find(s=>s.houses.includes(p.position));
  const reward = station && r.settings.topics.includes(station.topic) ? station.topic : undefined;
  const missing = r.settings.topics.filter((t) => !p.badges.includes(t));
  const topic = reward ?? (missing.length
    ? missing[(getArena(r,p.arenaId).round - 1) % missing.length]
    : r.settings.topics[(getArena(r,p.arenaId).round - 1) % r.settings.topics.length]);
  const kinds: ChallengeKind[] = challengeKinds(p.route,p.position,mini);
  let pool = selectedQuestions(r).filter(
    (q) => q.topic === topic && q.enabled!==false && kinds.includes(q.kind),
  );
  if(!pool.length)pool=selectedQuestions(r).filter(q=>q.topic===topic);
  if(!pool.length)throw new GameError("O professor precisa ativar uma questão para este conteúdo.");
  const fresh = pool.filter((q) => !p.seen.includes(q.id));
  if (fresh.length) pool = fresh;
  const original = withKnownTranslations(pick(pool));
  const indexes = shuffle(original.options.map((_, i) => i));
  const q = {
    ...original,
    options: indexes.map((i) => original.options[i]),
    answer: original.answer.map((i) => indexes.indexOf(i)),
    translations:original.translations?Object.fromEntries(Object.entries(original.translations).map(([locale,value])=>[locale,value?{...value,options:indexes.map(i=>value.options[i])}:undefined])):undefined,
  };
  p.seen.push(q.id);
  p.seen = p.seen.slice(-80);
  p.assignment = { challenge: q, answered: false, reward };
  p.phase = "challenge";
}
function requestMove(r: Room, p: Player, delta: number, reason: string, after: "land" | "done", route = p.route) {
  let position = Math.min(30, Math.max(0, p.position + delta));
  const missing = gameStations(r).find(s => r.settings.topics.includes(s.topic) && !p.badges.includes(s.topic) && position > s.houses[2]);
  const shortcut = !!missing && p.position > missing.houses[2];
  if (missing) {
    position = missing.houses[1];
    reason += ` Passagem bloqueada: conquiste ${missing.badge} no ${missing.name} antes de continuar. ${after === "done" ? "Na próxima rodada, use Voltar por atalho para puxar a carta." : "Puxe a carta desta estação."}`;
    if(after === "done") p.blockedStation = missing.topic;
  }
  p.pendingMove = { position, route, reason, after, shortcut };
  p.lastEffect = reason;
  p.phase = "move";
}
export function roll(r: Room, p: Player) {
  assertTurn(r,p);
  if (p.phase !== "roll")
    throw new GameError("Você já lançou o dado nesta rodada.");
  if(p.blockedStation) throw new GameError("Sua passagem está bloqueada. Use Voltar por atalho na coleção para tentar a insígnia da estação.");
  p.lastRoll = randomInt(1, 7);
  requestMove(r, p, p.lastRoll, `Dado: ${p.lastRoll}. Arraste seu explorador até a casa indicada.`, "land");
}
export function returnToStation(r: Room, p: Player, topic: Topic) {
  const station = gameStations(r).find(s => s.topic === topic);
  assertTurn(r,p);
  if (p.phase !== "roll") throw new GameError("Use o atalho antes de lançar o dado na sua rodada.");
  if (!station || !r.settings.topics.includes(topic) || p.badges.includes(topic) || (p.position < station.houses[0] && p.blockedStation !== topic))
    throw new GameError("O atalho está disponível apenas para uma estação já alcançada cuja insígnia ainda falta.");
  if(p.blockedStation && p.blockedStation!==topic) throw new GameError("Conquiste primeiro a insígnia da estação que bloqueia sua passagem.");
  const reason = `Atalho de retorno: ${station.name}. Este trajeto usa seu movimento da rodada. Pare na casa iluminada e puxe uma carta para tentar a insígnia.`;
  p.lastRoll = undefined;
  p.lastEffect = reason;
  p.pendingMove = { position: station.houses[1], route: p.route, reason, after: "land", shortcut: true };
  p.phase = "move";
}
export function place(r: Room, p: Player, position: number, route: number) {
  assertTurn(r,p);
  const pending = p.pendingMove;
  if (p.phase !== "move" || !pending)
    throw new GameError("Não há movimento pendente.");
  if (position !== pending.position || route !== pending.route)
    throw new GameError(`Casa incorreta. Leve seu explorador à casa ${pending.position} de ${ROUTES[pending.route]}.`);
  p.position = position;
  p.route = route;
  p.pendingMove = undefined;
  if (pending.after === "done") p.phase = "done";
  else if (pending.after === "deck") { assign(r, p, false); p.phase = "deck"; }
  else {
    const kind = tile(p.position,p.route);
    if (kind === "powerup" || kind === "powerdown") {
      const delta = spaceEffect(p.position,p.route)!;
      requestMove(r,p,delta,delta>0?`Impulso solar! Avance ${delta} casas.`:`Campo de meteoros! Recue ${-delta} casas.`,"done");
    } else if (kind === "base" && p.position === 30) {
      p.phase = "done";
      p.lastEffect = "Retornou à base com todas as insígnias!";
    } else {
      assign(r, p, kind === "mini" || kind === "junction" || (kind === "station" && p.position % 3 === 0));
      p.phase = "deck";
      const station = gameStations(r).find(s=>s.houses.includes(p.position));
      p.lastEffect = p.assignment?.reward && station ? `Você chegou ao ${station.name}! Acerte a carta para coletar ${station.badge}.` : kind === "junction" ? `Entroncamento! Acerte para seguir em ${ROUTES[p.route]}. Se errar, será desviado para ${ROUTES[(p.route+1)%3]}: outro tipo de desafio e obstáculos adiante.` : "Você chegou! Puxe uma carta de treino: acertos avançam, mas as insígnias são conquistadas nas estações.";
    }
  }
  settle(r,p);
}
export function draw(r: Room, p: Player) {
  assertTurn(r,p);
  if (p.phase !== "deck" || !p.assignment || p.assignment.answered)
    throw new GameError("Não há carta disponível para puxar.");
  p.phase = "challenge";
}
export function answer(r: Room, p: Player, response: number[]) {
  assertTurn(r,p);
  if (
    p.phase !== "challenge" ||
    !p.assignment ||
    p.assignment.answered
  )
    throw new GameError("Este desafio não está mais disponível.");
  const a = p.assignment,
    q = a.challenge;
  const expected =
    q.kind === "order"
      ? q.options.length
      : q.kind === "match"
        ? q.labels!.length
        : 1;
  if (
    response.length !== expected ||
    response.some(
      (i) => !Number.isInteger(i) || i < 0 || i >= q.options.length,
    ) ||
    ((q.kind === "order" || q.kind === "match") &&
      new Set(response).size !== response.length)
  )
    throw new GameError("Complete o desafio antes de confirmar.");
  a.response = response;
  applyResult(
    r,
    p,
    response.every((v, i) => v === q.answer[i]),
  );
  settle(r,p);
}
function applyResult(r: Room, p: Player, correct: boolean) {
  const a = p.assignment!;
  const from = p.position, fromRoute = p.route;
  a.answered = true;
  a.correct = correct;
  p.attempts++;
  p.stats[a.challenge.topic] ??= { correct: 0, attempts: 0 };
  p.stats[a.challenge.topic]!.attempts++;
  if (correct) {
    p.correct++;
    p.stats[a.challenge.topic]!.correct++;
    if (a.reward && !p.badges.includes(a.reward)) {
      p.badges.push(a.reward);
      a.badgeEarned = a.reward;
      if(p.blockedStation===a.reward)p.blockedStation=undefined;
    }
  }
  const s = r.settings;
  a.delta = correct
    ? randomInt(s.winMin, s.winMax + 1)
    : -randomInt(s.loseMin, s.loseMax + 1);
  const reason = correct
    ? `${a.badgeEarned ? `Insígnia conquistada: ${gameStations(r).find(s=>s.topic===a.badgeEarned)!.badge}! ` : ""}Você acertou a questão. Confirme o avanço destacado no tabuleiro.`
    : `${a.timedOut ? "O tempo terminou sem uma resposta." : "Que pena, você errou a questão."} Confirme o movimento destacado no tabuleiro.`;
  if(!correct && a.reward && !p.badges.includes(a.reward)) {
    const station=gameStations(r).find(s=>s.topic===a.reward)!;
    p.blockedStation=a.reward;
    const message=`${a.timedOut?"O tempo terminou sem uma resposta.":"Que pena, você errou a carta da estação."} Insígnia pendente: ${station.badge}. Recue ao acesso da estação. Na sua próxima vez, use Voltar por atalho na coleção; a passagem fica bloqueada até acertar.`;
    p.pendingMove={position:station.houses[0]-1,route:p.route,reason:message,after:"done",shortcut:true};
    p.phase="move";p.lastEffect=message;
  } else if(!correct && JUNCTIONS.includes(p.position)) {
    const route=(p.route+1)%3;
    const message=`${a.timedOut?"O tempo terminou sem uma resposta.":"Que pena, você errou no entroncamento."} Mude para ${ROUTES[route]} na mesma casa. O próximo trecho tem outros obstáculos e desafios.`;
    p.pendingMove={position:p.position,route,reason:message,after:"done",shortcut:true};
    p.phase="move";p.lastEffect=message;
  } else requestMove(r, p, a.delta, reason, "done");
  const to = p.pendingMove?.position ?? from, toRoute = p.pendingMove?.route ?? fromRoute;
  const kind = toRoute !== fromRoute ? "route-change"
    : p.blockedStation && !p.badges.includes(p.blockedStation) ? "station-return"
    : to > from ? "advance" : to < from ? "retreat" : "stay";
  a.movement = {from,to,fromRoute,toRoute,kind};
}
function settle(r:Room,p:Player){
 const a=getArena(r,p.arenaId);
 if(a.phase!=="playing"||a.order[a.cursor]!==p.id||p.phase!=="done")return;
 if(p.position>=30&&r.settings.topics.every(t=>p.badges.includes(t))){finishArena(r,a,`${p.name} voltou à base com todas as insígnias.`,[p.id]);return;}
 a.cursor++;
 if(a.cursor<a.order.length)activate(r,a);
 else {a.phase="review";a.deadline=Date.now()+5000;system(r,`Arena ${a.id}: rodada ${a.round} concluída. Próxima fila em instantes.`,a.id);syncRoom(r);}
}
function timeoutTurn(r:Room,a:Arena,expired=false){
 const p=active(r,a.id).find(p=>p.id===a.order[a.cursor]);if(!p)return;
 if(expired)system(r,`Tempo esgotado: ${p.name}. A vez passa automaticamente para o próximo jogador.`,a.id);
 // Resolve only this arena's current player. Other arenas and waiting players are untouched.
 for(let i=0;p.pendingMove&&a.order[a.cursor]===p.id&&i<3;i++){const m=p.pendingMove;place(r,p,m.position,m.route);}
 if(a.order[a.cursor]!==p.id||a.phase!=="playing")return;
 if((p.phase==="challenge"||p.phase==="deck")&&p.assignment){p.assignment.timedOut=true;applyResult(r,p,false);const m=p.pendingMove;if(m){p.position=m.position;p.route=m.route;p.pendingMove=undefined;}}
 else if(p.phase==="roll")p.lastEffect="Seu tempo terminou. A posição foi mantida.";
 p.phase="done";settle(r,p);
}
export function tick(r:Room){
 ensureRoom(r);if(r.expires<Date.now())throw new GameError("Esta sala expirou após 24 horas.",410);
 for(const a of r.arenas){if(a.phase==="playing"&&Date.now()>=a.deadline)timeoutTurn(r,a,true);else if(a.phase==="review"&&Date.now()>=a.deadline)nextRound(r,a.id);}
}
export function nextRound(r:Room,arenaId?:number){
 const targets=r.arenas.filter(a=>(arenaId===undefined||a.id===arenaId)&&a.phase==="review");
 if(!targets.length)throw new GameError("A arena ainda está em andamento.");
 for(const a of targets){if(a.round>=r.settings.maxRounds)finishArena(r,a,"Limite de rodadas atingido; confira o relatório de aprendizagem.");else if(!active(r,a.id).length)finishArena(r,a,"Não há mais participantes.");else newRound(r,a);}
}
export function hostAction(r:Room,action:string,playerId?:string,arenaId?:number){
 if(action==="start")start(r,arenaId);
 else if(action==="next")nextRound(r,arenaId);
 else if(action==="finish"){for(const a of r.arenas.filter(a=>arenaId===undefined||a.id===arenaId))if(a.phase!=="finished")finishArena(r,a,"Encerrada pelo professor.");}
 else if(action==="skip"){
  const a=getArena(r,arenaId??0);if(a.phase!=="playing")throw new GameError("Esta arena não tem turno em andamento.");timeoutTurn(r,a);
 }else{
  const p=active(r).find(p=>p.id===playerId);if(!p)throw new GameError("Participante não encontrado.");
  if(arenaId!==undefined&&p.arenaId!==arenaId)throw new GameError("Este participante pertence a outra arena.");
  if(action==="mute"){p.muted=!p.muted;system(r,`${p.name}: chat ${p.muted?"silenciado":"liberado"} pelo professor.`,p.arenaId);}
  if(action==="kick"){
   const a=getArena(r,p.arenaId),index=a.order.indexOf(p.id),wasCurrent=index===a.cursor;
   p.kicked=true;p.pendingMove=undefined;a.order=a.order.filter(id=>id!==p.id);
   system(r,`${p.name} foi removido da arena.`,a.id);
   if(index<a.cursor)a.cursor--;
   if(!a.order.length)finishArena(r,a,"Não há mais participantes.");
   else if(wasCurrent&&a.phase==="playing"){
    if(a.cursor>=a.order.length){a.phase="review";a.deadline=Date.now()+5000;syncRoom(r);}else activate(r,a);
   }
  }
 }
}
export function chat(r: Room, p: Player | undefined, text: string, arenaId?:number) {
  if (p?.muted)
    throw new GameError("Seu chat foi silenciado pelo professor.", 403);
  if (p && Date.now() - p.lastChat < 1800)
    throw new GameError(
      "Aguarde um instante antes de enviar outra mensagem.",
      429,
    );
  if (p) p.lastChat = Date.now();
  r.messages.push({
    id: randomBytes(8).toString("hex"),
    playerId: p?.id ?? "host",
    name: p?.name ?? "Professor(a)",
    text,
    at: Date.now(),
    arenaId:p?.arenaId??arenaId,
  });
  r.messages = r.messages.slice(-400);
}
export function view(r: Room, secret: string, selectedArenaId?:number, includeBank=false,teacherId?:string,locale:Locale="pt"): GameView {
  ensureRoom(r);
  const { isHost, player } = identity(r, secret,teacherId);
  if (player) player.lastSeen = Date.now();
  const arenaId=player?.arenaId??selectedArenaId??r.arenas[0]?.id??0;
  if(player&&selectedArenaId!==undefined&&selectedArenaId!==player.arenaId)throw new GameError("Você só pode acessar sua própria arena.",403);
  const arena=arenaId?getArena(r,arenaId):undefined;
  const allPlayers = active(r).map((p) => ({
    id: p.id,
    arenaId:p.arenaId,
    name: p.name,
    mascot: p.mascot,
    route: p.route,
    initialRoute: p.initialRoute,
    blockedStation: p.blockedStation,
    position: p.position,
    badges: p.badges,
    correct: p.correct,
    attempts: p.attempts,
    phase: p.phase,
    lastRoll: p.lastRoll,
    lastEffect: p.lastEffect,
    muted: p.muted,
    online: Date.now() - p.lastSeen < 20000,
  }));
  const players=allPlayers.filter(p=>p.arenaId===arenaId);
  const a = player?.assignment;
  const q = a?.challenge?questionInLanguage(a.challenge,locale):undefined;
  return {
    code: r.code,
    name: r.name,
    settings: r.settings,
    phase: arena?.phase??"lobby",
    round: arena?.round??0,
    deadline: arena?.deadline??0,
    serverTime: Date.now(),
    expires: r.expires,
    players,
    messages: r.messages.filter(m=>m.arenaId===undefined||m.arenaId===arenaId).slice(-100),
    winnerIds: arena?.winnerIds??[],
    finishReason: arena?.finishReason,
    isHost,
    teacherAccount:!!(isHost&&r.teacherId),
    classroomPhase:r.phase,
    arenaId,arenaCount:r.arenas.length,totalPlayers:allPlayers.length,
    arenas:isHost?r.arenas.map(a=>({...a,players:allPlayers.filter(p=>p.arenaId===a.id)})):undefined,
    turn:{playerId:arena?.phase==="playing"?arena.order[arena.cursor]:undefined,serial:arena?.turnSerial??0,order:arena?.order??[],position:arena?.cursor??0},
    curriculum:r.curriculum,questionCount:selectedQuestions(r).length,
    questions:isHost&&includeBank?r.questions.map(withKnownTranslations):undefined,
    me: player ? { ...players.find((p) => p.id === player.id)!, pendingMove: player.pendingMove } : undefined,
    stationReward: a && !a.answered ? a.reward : undefined,
    challenge:
      q && !a?.answered && player?.phase === "challenge"
        ? {
            id: q.id,
            topic: q.topic,
            kind: q.kind,
            title: q.title,
            prompt: q.prompt,
            options: q.options,
            labels: q.labels,
            code: q.code,
            contentLocale:q.contentLocale,
          }
        : undefined,
    feedback: a?.answered
      ? {
          challengeId: q!.id,
          correct: !!a.correct,
          delta: a.movement ? a.movement.to - a.movement.from : a.delta ?? 0,
          movement: a.movement,
          timedOut: !!a.timedOut,
          explanation: q!.explanation,
          answer: q!.answer.map((i) => q!.options[i]),
          badgeEarned: a.badgeEarned,
        }
      : undefined,
    report: isHost
      ? r.players
          .filter((p) => !p.kicked)
          .map((p) => ({
            name: p.name,
            arenaId:p.arenaId,
            stats: p.stats,
            correct: p.correct,
            attempts: p.attempts,
          }))
      : undefined,
  };
}
