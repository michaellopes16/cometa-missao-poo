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
  Room,
  Settings,
  Player,
  ChallengeKind,
  TOPICS,
  Topic,
  ROUTES,
} from "./types";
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
export function system(r: Room, text: string) {
  r.messages.push({
    id: randomBytes(6).toString("hex"),
    playerId: "system",
    name: "Central COMETA",
    text,
    at: Date.now(),
    system: true,
  });
  r.messages = r.messages.slice(-100);
}
export function joinRoom(
  r: Room,
  name: string,
  mascot: number,
  secret: string,
) {
  if (r.phase !== "lobby")
    throw new GameError(
      "A partida já começou. Entre em uma sala que ainda esteja no saguão.",
    );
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
  const p: Player = {
    id: randomBytes(8).toString("hex"),
    tokenHash: hash(secret),
    name,
    mascot,
    route: 0,
    position: 0,
    badges: [],
    correct: 0,
    attempts: 0,
    seen: [],
    phase: "roll",
    lastSeen: Date.now(),
    muted: false,
    kicked: false,
    lastChat: 0,
    stats: {},
  };
  r.players.push(p);
  system(r, `${name} entrou na missão.`);
  return p;
}
export function identity(r: Room, secret: string) {
  const h = hash(secret);
  if (h === r.hostHash) return { isHost: true, player: undefined };
  const player = r.players.find((p) => p.tokenHash === h && !p.kicked);
  if (!player) throw new GameError("Sua sessão não é válida nesta sala.", 403);
  return { isHost: false, player };
}
const active = (r: Room) => r.players.filter((p) => !p.kicked);
function compare(a: Player, b: Player) {
  return (
    a.badges.length - b.badges.length ||
    a.position - b.position ||
    a.correct - b.correct
  );
}
function finish(r: Room, reason: string, winners?: string[]) {
  r.phase = "finished";
  r.deadline = 0;
  r.finishReason = reason;
  for (const p of r.players) p.pendingMove = undefined;
  const a = active(r);
  const best = [...a].sort((x, y) => compare(y, x))[0];
  r.winnerIds =
    winners ?? a.filter((p) => p.position >= 30 && r.settings.topics.every(t=>p.badges.includes(t))).map((p) => p.id);
  system(r, `Missão encerrada. ${reason}`);
}
function newRound(r: Room) {
  r.phase = "playing";
  r.round++;
  r.deadline = Date.now() + r.settings.roundSeconds * 1000;
  for (const p of active(r)) {
    p.phase = "roll";
    p.assignment = undefined;
    p.pendingMove = undefined;
    p.lastRoll = undefined;
    p.lastEffect = undefined;
  }
  system(r, `Rodada ${r.round}: todos podem lançar o dado.`);
}
export function start(r: Room) {
  if (r.phase !== "lobby") throw new GameError("A partida já foi iniciada.");
  const a = active(r);
  if (!a.length) throw new GameError("Aguarde ao menos um aluno entrar.");
  const routes = shuffle([0, 1, 2]);
  shuffle(a).forEach((p, i) => {
    p.route = routes[i % 3];
    p.initialRoute = p.route;
  });
  system(
    r,
    "Sorteio concluído: cada explorador começa em uma das três rotas iniciais, com distribuição equilibrada. As três rotas têm vantagens, obstáculos e cartas diferentes. Todas visitam as cinco estações. Acerte a carta da estação para liberar a passagem; um erro exige voltar pelo atalho. Nos entroncamentos, errar desvia para outra rota!",
  );
  newRound(r);
}
export const tile = spaceKind;
function assign(r: Room, p: Player, mini: boolean) {
  const station = stationAt(p.position);
  const reward = station && r.settings.topics.includes(station.topic) ? station.topic : undefined;
  const missing = r.settings.topics.filter((t) => !p.badges.includes(t));
  const topic = reward ?? (missing.length
    ? missing[(r.round - 1) % missing.length]
    : r.settings.topics[(r.round - 1) % r.settings.topics.length]);
  const kinds: ChallengeKind[] = challengeKinds(p.route,p.position,mini);
  let pool = CHALLENGES.filter(
    (q) => q.topic === topic && kinds.includes(q.kind),
  );
  const fresh = pool.filter((q) => !p.seen.includes(q.id));
  if (fresh.length) pool = fresh;
  const original = pick(pool);
  const indexes = shuffle(original.options.map((_, i) => i));
  const q = {
    ...original,
    options: indexes.map((i) => original.options[i]),
    answer: original.answer.map((i) => indexes.indexOf(i)),
  };
  p.seen.push(q.id);
  p.seen = p.seen.slice(-80);
  p.assignment = { challenge: q, answered: false, reward };
  p.phase = "challenge";
}
function requestMove(r: Room, p: Player, delta: number, reason: string, after: "land" | "done", route = p.route) {
  let position = Math.min(30, Math.max(0, p.position + delta));
  const missing = STATIONS.find(s => r.settings.topics.includes(s.topic) && !p.badges.includes(s.topic) && position > s.houses[2]);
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
  if (r.phase !== "playing" || p.phase !== "roll")
    throw new GameError("Você já lançou o dado nesta rodada.");
  if(p.blockedStation) throw new GameError("Sua passagem está bloqueada. Use Voltar por atalho na coleção para tentar a insígnia da estação.");
  p.lastRoll = randomInt(1, 7);
  requestMove(r, p, p.lastRoll, `Dado: ${p.lastRoll}. Arraste seu explorador até a casa indicada.`, "land");
}
export function returnToStation(r: Room, p: Player, topic: Topic) {
  const station = STATIONS.find(s => s.topic === topic);
  if (r.phase !== "playing" || p.phase !== "roll") throw new GameError("Use o atalho antes de lançar o dado na sua rodada.");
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
  const pending = p.pendingMove;
  if (r.phase !== "playing" || p.phase !== "move" || !pending)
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
      const station = stationAt(p.position);
      p.lastEffect = p.assignment?.reward && station ? `Você chegou ao ${station.name}! Acerte a carta para coletar ${station.badge}.` : kind === "junction" ? `Entroncamento! Acerte para seguir em ${ROUTES[p.route]}. Se errar, será desviado para ${ROUTES[(p.route+1)%3]}: outro tipo de desafio e obstáculos adiante.` : "Você chegou! Puxe uma carta de treino: acertos avançam, mas as insígnias são conquistadas nas estações.";
    }
  }
  settle(r);
}
export function draw(r: Room, p: Player) {
  if (r.phase !== "playing" || p.phase !== "deck" || !p.assignment || p.assignment.answered)
    throw new GameError("Não há carta disponível para puxar.");
  p.phase = "challenge";
}
export function answer(r: Room, p: Player, response: number[]) {
  if (
    r.phase !== "playing" ||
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
  settle(r);
}
function applyResult(r: Room, p: Player, correct: boolean) {
  const a = p.assignment!;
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
    ? `${a.badgeEarned ? `Insígnia conquistada: ${STATIONS.find(s=>s.topic===a.badgeEarned)!.badge}! ` : ""}Acertou! Avance ${a.delta} casa(s).`
    : `Revise a explicação. Volte ${-a.delta} casa(s).`;
  if(!correct && a.reward && !p.badges.includes(a.reward)) {
    const station=STATIONS.find(s=>s.topic===a.reward)!;
    p.blockedStation=a.reward;
    const message=`Insígnia pendente: ${station.badge}. Recue ao acesso da estação. Na próxima rodada, use Voltar por atalho na coleção; a passagem fica bloqueada até acertar.`;
    p.pendingMove={position:station.houses[0]-1,route:p.route,reason:message,after:"done",shortcut:true};
    p.phase="move";p.lastEffect=message;
  } else if(!correct && JUNCTIONS.includes(p.position)) {
    const route=(p.route+1)%3;
    const message=`Erro no entroncamento: desvio obrigatório para ${ROUTES[route]}. O próximo trecho tem outros obstáculos e desafios.`;
    p.pendingMove={position:p.position,route,reason:message,after:"done",shortcut:true};
    p.phase="move";p.lastEffect=message;
  } else requestMove(r, p, a.delta, reason, "done");
}
function settle(r: Room) {
  if (r.phase !== "playing" || active(r).some((p) => p.phase !== "done"))
    return;
  r.phase = "review";
  r.deadline = Date.now() + 9000;
  system(r, "Rodada concluída. Confira as explicações e o tabuleiro.");
}
export function tick(r: Room) {
  if (r.expires < Date.now())
    throw new GameError("Esta sala expirou após 24 horas.", 410);
  if (r.phase === "playing" && Date.now() >= r.deadline) {
    for (const p of active(r)) {
      // Timeouts resolve pending moves to keep simultaneous rounds progressing.
      if (p.phase === "move" && p.pendingMove) {
        const pending = p.pendingMove;
        place(r, p, pending.position, pending.route);
        if (p.phase === "move" && p.pendingMove) {
          const next = p.pendingMove;
          place(r, p, next.position, next.route);
        }
      }
      if ((p.phase === "challenge" || p.phase === "deck") && p.assignment) applyResult(r, p, false);
      if (p.pendingMove) {
        p.position = p.pendingMove.position;
        p.route = p.pendingMove.route;
        p.pendingMove = undefined;
      }
      if (p.phase === "roll") p.lastEffect = "Não lançou nesta rodada. Sua posição foi mantida.";
      p.phase = "done";
    }
    settle(r);
  }
  if (r.phase === "review" && Date.now() >= r.deadline) nextRound(r);
}
export function nextRound(r: Room) {
  if (r.phase !== "review")
    throw new GameError("A rodada ainda está em andamento.");
  const winners = active(r)
    .filter(
      (p) => p.position >= 30 && r.settings.topics.every(t=>p.badges.includes(t)),
    )
    .map((p) => p.id);
  if (winners.length)
    finish(r, "Retorno à base com todas as insígnias.", winners);
  else if (r.round >= r.settings.maxRounds)
    finish(
      r,
      "Limite de rodadas atingido. Classificação por insígnias, posição e acertos.",
    );
  else if (!active(r).length) finish(r, "Não há mais participantes.");
  else newRound(r);
}
export function hostAction(r: Room, action: string, playerId?: string) {
  if (action === "start") start(r);
  else if (action === "next") nextRound(r);
  else if (action === "finish") {
    if (r.phase === "finished") return;
    finish(r, "Encerrada pelo professor.");
  } else {
    const p = r.players.find((p) => p.id === playerId && !p.kicked);
    if (!p) throw new GameError("Participante não encontrado.");
    if (action === "mute") {
      p.muted = !p.muted;
      system(
        r,
        `${p.name}: chat ${p.muted ? "silenciado" : "liberado"} pelo professor.`,
      );
    }
    if (action === "kick") {
      p.kicked = true;
      system(r, `${p.name} foi removido da sala.`);
      settle(r);
    }
  }
}
export function chat(r: Room, p: Player | undefined, text: string) {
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
  });
  r.messages = r.messages.slice(-100);
}
export function view(r: Room, secret: string): GameView {
  const { isHost, player } = identity(r, secret);
  if (player) player.lastSeen = Date.now();
  const players = active(r).map((p) => ({
    id: p.id,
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
  const a = player?.assignment;
  const q = a?.challenge;
  return {
    code: r.code,
    name: r.name,
    settings: r.settings,
    phase: r.phase,
    round: r.round,
    deadline: r.deadline,
    serverTime: Date.now(),
    expires: r.expires,
    players,
    messages: r.messages,
    winnerIds: r.winnerIds,
    finishReason: r.finishReason,
    isHost,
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
          }
        : undefined,
    feedback: a?.answered
      ? {
          correct: !!a.correct,
          delta: a.delta ?? 0,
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
            stats: p.stats,
            correct: p.correct,
            attempts: p.attempts,
          }))
      : undefined,
  };
}
