"use client";
import { useI18n } from './LanguageProvider';
import Brand from "./Brand";
import SubjectPicker from "./SubjectPicker";
import {POO_SUBJECT_NAMES,POO_SUBJECT_TOPICS} from "@/lib/question-subjects";
import LanguageSelector from './LanguageSelector';
import { LANGUAGE_TAGS } from '@/lib/i18n';
import { nextTurnPollDelay } from '@/lib/turn-clock';
import { useEffect, useRef, useState } from "react";
import {
  Rocket,
  Users,
  ArrowLeft,
  Send,
  Copy,
  Check,
  LogOut,
  Dices,
  Flag,
  VolumeX,
  Volume2,
  UserX,
  Download,
  BookOpen,
  Timer,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Trophy,
  Settings2,
  ChevronDown,
  QrCode,
} from "lucide-react";
import {
  GameView,
  MASCOTS,
  ROUTES,
  Settings,
  TOPICS,
  Topic,
} from "@/lib/types";
import ArenaDashboard from "./ArenaDashboard";
import RoomInvite from "./RoomInvite";
import GameFullscreen from "./GameFullscreen";
import GameMusic from "./GameMusic";
import { roomCode, roomInviteUrl, roomProjectionPath, shouldResumeRoom } from '@/lib/room-invite';
import QuestionManager from "./QuestionManager";
import TurnQueue from "./TurnQueue";
import { gameStations, topicName } from "@/lib/curriculum";
import Board from "./Board";
import Challenge from "./Challenge";
import AnswerFeedback from "./AnswerFeedback";
import BadgeInventory from "./BadgeInventory";
import { SpaceIcon, TopicIcon } from "./BoardSymbols";
import { STATIONS, stationAt } from "@/lib/stations";
import { COLORS } from "@/lib/board";
type Session = { code: string; token?: string; account?:boolean };
const defaults: Settings = {
  topics: ["fundamentos", "encapsulamento", "construtores", "relacoes", "heranca"],
  roundSeconds: 120,
  maxRounds: 20,
  winMin: 1,
  winMax: 4,
  loseMin: 1,
  loseMax: 2,
  capacity: 40,
};
function Mascot({
  index,
  className = "",
}: {
  index: number;
  className?: string;
}) {
  return (
    <div
      role="img"
      aria-label={MASCOTS[index]}
      className={`mascot mascot-${index} ${className}`}
    />
  );
}
export default function Game() {
 const { t, locale } = useI18n();

  const [session, setSession] = useState<Session | null>(null),
    [game, setGame] = useState<GameView | null>(null),
    [screen, setScreen] = useState<"join" | "create">("join"),
    [name, setName] = useState(""),
    [code, setCode] = useState(""),
    [invitedCode, setInvitedCode] = useState<string | null>(null),
    [mascot, setMascot] = useState(0),
    [teacherKey, setTeacherKey] = useState(""),
    [settings, setSettings] = useState(defaults),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [clock, setClock] = useState(Date.now()),
    [connected, setConnected] = useState(true),
    [copied, setCopied] = useState(false),
    [tab, setTab] = useState<"mission" | "chat" | "crew">("mission");
  const [arenaId,setArenaId]=useState<number|undefined>(undefined),[hostTab,setHostTab]=useState<"arenas"|"board"|"questions">("arenas");
  const mapRoot = useRef<HTMLDivElement>(null);
  const missionActions = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(true);
  useEffect(() => {
    if (!fullscreen) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const background:HTMLElement[]=[];
    let node:HTMLElement|null=mapRoot.current;
    while(node&&node!==document.body) {
      const parent:HTMLElement|null=node.parentElement;
      for(const sibling of Array.from(parent?.children??[])) {
        if(sibling!==node&&sibling instanceof HTMLElement&&!sibling.inert) { sibling.inert=true; background.push(sibling); }
      }
      node=parent;
    }
    return () => { document.body.style.overflow = before; background.forEach(el=>{el.inert=false;}); };
  }, [fullscreen]);
  useEffect(() => { setControlsOpen(true); }, [game?.me?.phase, game?.challenge?.id, game?.feedback?.challengeId, game?.phase]);
  useEffect(() => {
    if (!fullscreen && tab === "mission" && game?.me && matchMedia("(max-width: 760px)").matches) {
      const frame = requestAnimationFrame(() => missionActions.current?.scrollIntoView({ block: "start", behavior: "instant" }));
      return () => cancelAnimationFrame(frame);
    }
  }, [game?.me?.phase, game?.round, game?.challenge?.id, tab, fullscreen]);
  const stations=game?gameStations(game):STATIONS;
  const chatEnd = useRef<HTMLDivElement>(null);
  const offset = useRef(0),
    sequence = useRef(0);
  const serverDeadline = useRef(0);
  function accept(g: GameView) {
    offset.current = g.serverTime - Date.now();
    serverDeadline.current = g.deadline;
    setClock(g.serverTime);
    setGame(g);
    setConnected(true);
  }
  useEffect(() => {
    const invited = roomCode(new URLSearchParams(location.search).get("sala"));
    if (invited) { setCode(invited); setInvitedCode(invited); }
    try {
      const saved = localStorage.getItem("cometa-session");
      if (saved) {
        const previous = JSON.parse(saved);
        if (shouldResumeRoom(previous?.code, invited)) setSession(previous);
      }
    } catch {}
  }, []);
  useEffect(() => {
    const timer = setInterval(
      () => setClock(Date.now() + offset.current),
      1000,
    );
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!session) return;
    let cancelled = false,
      timer: ReturnType<typeof setTimeout>;
    let inFlight = false;
    const controller = new AbortController();
    async function poll() {
      if (cancelled || inFlight) return;
      clearTimeout(timer);
      inFlight = true;
      const seq = ++sequence.current;
      try {
        const r = await fetch(`/api/game?code=${session!.code}${arenaId?`&arena=${arenaId}`:""}${hostTab==="questions"?"&bank=1":""}`, {
          headers: { "Accept-Language":locale,...(session!.token?{ Authorization: `Bearer ${session!.token}` }:{}) },
          cache: "no-store",
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
        });
        const data = await r.json();
        if (cancelled || seq !== sequence.current) return;
        if (!r.ok) {
          if ([401, 403, 404, 410].includes(r.status)) {
            setSession(null);
            setGame(null);
            localStorage.removeItem("cometa-session");
            setError(data.error);
          } else setConnected(false);
        } else accept(data);
      } catch {
        if (!cancelled) setConnected(false);
      } finally {
        inFlight = false;
        if (!cancelled) timer = setTimeout(poll, nextTurnPollDelay(serverDeadline.current, Date.now() + offset.current, document.hidden));
      }
    }
    function resume() { if (!document.hidden) void poll(); }
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("focus", resume);
    poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("focus", resume);
    };
  }, [session,arenaId,hostTab,locale]);
  useEffect(() => {
    const log=chatEnd.current?.parentElement;
    if(log)log.scrollTo({top:log.scrollHeight,behavior:"smooth"});
  }, [game?.messages.length]);
  async function action(action: string, extra: Record<string, unknown> = {}) {
    if (busy) return false;
    setBusy(true);
    setError("");
    ++sequence.current;
    try {
      const r = await fetch("/api/game", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept-Language":locale,
          ...(session?.token ? { Authorization: `Bearer ${session.token}` } : {}),
        },
        body: JSON.stringify({
          action,
          ...(session ? { code: session.code, round: game?.round,turn:game?.turn.serial,arenaId:game?.isHost?(arenaId??(game.arenaId||undefined)):game?.arenaId,includeBank:hostTab==="questions" } : {}),
          ...extra,
        }),
      });
      const result = await r.json();
      if (result.view && r.status === 409) accept(result.view);
      if (!r.ok) throw Error(result.error || t("Não foi possível concluir."));
      if (result.token) {
        const s = { token: result.token, code: result.code };
        localStorage.setItem("cometa-session", JSON.stringify(s));
        setSession(s);
        accept(result.view);
      } else accept(result);
      if (action === "chat") setMessage("");
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : t("Falha de conexão."));
      return false;
    } finally {
      setBusy(false);
    }
  }
  function exit() {
    if (
      game &&
      !confirm(
        t("Sair apagará sua sessão neste navegador. Para continuar depois, cancele e apenas feche a aba. Deseja sair?"),
      )
    )
      return;
    setGame(null);
    setSession(null);
    localStorage.removeItem("cometa-session");
    setError("");
    setArenaId(undefined);
    setHostTab("arenas");
  }
  async function share() {
    if (!game) return;
    try {
      await navigator.clipboard.writeText(
        roomInviteUrl(location.origin, game.code),
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Copie o código da sala mostrado no topo.");
    }
  }
  function exportReport() {
    if (!game?.report) return;
    const rows = [
      [
        "Aluno",
        t("Arena"),
        "Acertos",
        "Tentativas",
        ...game.settings.topics.flatMap((topic) => [
          `${topicName(game,topic)} - acertos`,
          `${topicName(game,topic)} - tentativas`,
        ]),
      ],
      ...game.report.map((p) => [
        p.name,
        p.arenaId,
        p.correct,
        p.attempts,
        ...game.settings.topics.flatMap((topic) => [
          p.stats[topic]?.correct ?? 0,
          p.stats[topic]?.attempts ?? 0,
        ]),
      ]),
    ];
    const csv =
      "\ufeff" +
      rows
        .map((a) =>
          a
            .map(
              (v) =>
                '"' +
                String(v)
                  .replace(/^[=+@-]/, "'")
                  .replaceAll('"', '""') +
                '"',
            )
            .join(";"),
        )
        .join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    a.download = `cometa-${game.code}-aprendizagem.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  const time = game
    ? Math.max(0, Math.ceil((game.deadline - clock) / 1000))
    : 0;
  const rank = game
    ? [...game.players].sort(
        (a, b) =>
          b.badges.length - a.badges.length ||
          b.position - a.position ||
          b.correct - a.correct,
      )
    : [];
  return (
    <div className="app">
      <header className="topbar">
        <Brand/>
        <div className="topbar-right">
          <LanguageSelector/>
          {game ? (
            <>
              <span className="room-code">
                {t("SALA ")}<b>{game.code}</b>
              </span>
              {game.isHost && <a className="icon-btn" href={roomProjectionPath(game.code)} aria-label={t('Exibir código e QR Code')} title={t('Exibir código e QR Code')}><QrCode/></a>}
              <button
                className="icon-btn"
                onClick={share}
                aria-label={t("Copiar convite")}
              >
                {copied ? <Check /> : <Copy />}
              </button>
              <button
                className="icon-btn"
                onClick={exit}
                aria-label={t("Sair da sala")}
              >
                <LogOut />
              </button>
            </>
          ) : (
            <span className="top-caption">{t("Aprender. Explorar. Conectar.")}</span>
          )}
        </div>
      </header>
      {error && (
        <div role="alert" className="alert">
          <span>{t(error)}</span>
          <button onClick={() => setError("")} aria-label={t("Fechar aviso")}>
            ×
          </button>
        </div>
      )}
      {!session ? (
        <main className="start-layout">
          <section className="intro">
            <div className="eyebrow">
              <Sparkles size={17} /> {t("EXPEDIÇÃO DE CONHECIMENTO ")}</div>
            <h1>
              {t("Uma galáxia. ")}<br />
              {t("Muitas ")}<span>{t("possibilidades.")}</span>
            </h1>
            <p>
              {t("Escolha seu explorador, embarque com a turma e desvende os desafios da sua disciplina. ")}</p>
            <div className="mission-art">
              <div className="art-photo" />
              <div className="art-caption">
                <span>
                  <Flag size={18} /> {t("MISSÃO ESPACIAL ")}</span>
                <strong>
                  {t("Aprenda jogando. ")}<br />
                  {t("Encontre o caminho de volta. ")}</strong>
              </div>
            </div>
            <div className="intro-stats">
              <span>
                <Users size={19} /> {t("Até 40 exploradores ")}</span>
              <span>
                <BookOpen size={19} /> {t("Conteúdos da sua turma ")}</span>
              <span>
                <MessageCircle size={19} /> {t("Chat da tripulação ")}</span>
            </div>
          </section>
          <section className="entry-panel">
            <div className="mode-switch">
              <button
                className={screen === "join" ? "active" : ""}
                onClick={() => setScreen("join")}
              >
                {t("Sou explorador ")}</button>
              <button
                className={screen === "create" ? "active" : ""}
                onClick={() => location.assign("/professor")}
              >
                {t("Sou professor ")}</button>
            </div>
            <h2>
              {screen === "join"
                ? t("Pronto para a missão?")
                : t("Organize sua expedição")}
            </h2>
            <p className="muted">
              {screen === "join"
                ? t("Entre com o código compartilhado pelo professor.")
                : t("Crie uma sala e convide a turma para jogar.")}
            </p>
            {screen === 'join' && invitedCode === code && invitedCode && <p className="invite-received" role="status">{t('Convite recebido. O código da sala já está preenchido.')}</p>}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                action(
                  screen === "join" ? "join" : "create",
                  screen === "join"
                    ? { name, code: code.trim().toUpperCase(), mascot }
                    : { name, teacherKey, settings },
                );
              }}
            >
              <label>
                {screen === "join" ? t("Seu nome") : t("Nome da turma ou partida")}
                <input
                  required
                  minLength={2}
                  maxLength={32}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={
                    screen === "join"
                      ? t("Como devemos chamar você?")
                      : t("Ex.: Conhecimento · Informática S4")
                  }
                />
              </label>
              {screen === "join" ? (
                <>
                  <label>
                    {t("Código da sala ")}<input
                      required
                      pattern="[A-Fa-f0-9]{8}"
                      maxLength={8}
                      className="code-input"
                      value={code}
                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                      placeholder={t("EX.: A4B8C2D6")}
                    />
                  </label>
                  <fieldset className="mascot-select">
                    <legend>{t("Escolha seu explorador")}</legend>
                    <div>
                      {MASCOTS.map((m, i) => (
                        <button
                          key={m}
                          type="button"
                          aria-pressed={mascot === i}
                          className={mascot === i ? "chosen" : ""}
                          onClick={() => setMascot(i)}
                        >
                          <Mascot index={i} />
                          <span>{m}</span>
                        </button>
                      ))}
                    </div>
                  </fieldset>
                </>
              ) : (
                <>
                  <label>
                    {t("Chave do professor ")}<input
                      type="password"
                      value={teacherKey}
                      onChange={(e) => setTeacherKey(e.target.value)}
                      placeholder={t("Chave de acesso da instituição")}
                    />
                  </label>
                  <fieldset className="topic-select">
                    <legend>{t("Conteúdos da missão")}</legend>
                    {Object.entries(TOPICS).map(([key, title]) => (
                      <label key={key}>
                        <input
                          type="checkbox"
                          checked={settings.topics.includes(key as Topic)}
                          onChange={(e) =>
                            setSettings((s) => ({
                              ...s,
                              questionSubjects:undefined,
                              topics: e.target.checked
                                ? [...s.topics, key as Topic]
                                : s.topics.filter((topic) => topic !== key),
                            }))
                          }
                        />
                        {title}
                      </label>
                    ))}
                  </fieldset>
                  <SubjectPicker choices={POO_SUBJECT_NAMES.filter(name=>settings.topics.includes(POO_SUBJECT_TOPICS[name])).map(name=>({name}))} selected={settings.questionSubjects} onChange={questionSubjects=>setSettings(s=>({...s,questionSubjects}))}/>
                  <details className="advanced">
                    <summary>
                      <Settings2 size={16} /> {t("Configurar a partida")}{" "}
                      <ChevronDown size={16} />
                    </summary>
                    <div className="setting-grid">
                      {(
                        [
                          ["roundSeconds", t("Segundos por turno"), 30, 300],
                          ["maxRounds", t("Máximo de rodadas"), 5, 50],
                          ["capacity", t("Vagas na sala"), 1, 40],
                          ["winMin", t("Avanço mínimo"), 1, 6],
                          ["winMax", t("Avanço máximo"), 1, 6],
                          ["loseMin", t("Recuo mínimo"), 0, 4],
                          ["loseMax", t("Recuo máximo"), 0, 4],
                        ] as const
                      ).map(([key, label, min, max]) => (
                        <label key={key}>
                          {t(label)}
                          <input
                            type="number"
                            min={min}
                            max={max}
                            required
                            value={settings[key]}
                            onChange={(e) =>
                              setSettings((s) => ({
                                ...s,
                                [key]: Number(e.target.value),
                              }))
                            }
                          />
                        </label>
                      ))}
                    </div>
                  </details>
                </>
              )}
              <button
                className="button primary full"
                disabled={
                  busy || (screen === "create" && (!settings.topics.length || settings.questionSubjects?.length===0))
                }
                type="submit"
              >
                <Rocket size={18} />
                {busy
                  ? t("Conectando...")
                  : screen === "join"
                    ? t("Entrar na missão")
                    : t("Criar sala")}
              </button>
            </form>
            <div className="entry-note">
              <ShieldCheck size={17} />
              {screen === "join"
                ? t("Sem cadastro. Use seu nome e o código da sala.")
                : t("A chave do professor é definida pelo responsável na configuração do jogo.")}
            </div>
          </section>
        </main>
      ) : !game ? (
        <div className="loading">
          <Rocket className="float" />
          <h2>{t("Conectando à expedição...")}</h2>
          <button className="button ghost" onClick={exit}>
            {t("Voltar ao início ")}</button>
        </div>
      ) : (
        <main className={`game-layout ${game.isHost&&hostTab!=="board"?"teacher-layout":""}`}>
          <div className="game-heading">
            <div>
              <div className="eyebrow">
                {game.isHost ? t("CENTRAL DO PROFESSOR") : t("PAINEL DO EXPLORADOR")}
              </div>
              <h1>{game.name}</h1>
              {game.settings.questionSubjects&&<p className="mission-subjects">{t("Assuntos desta partida")}: {game.settings.questionSubjects.map(name=>t(name)).join(" · ")}</p>}
            </div>
            <div className="round-label">
              {game.phase === "lobby" || (game.isHost && hostTab !== "board") ? (
                <>
                  <Users size={20} />
                  {game.totalPlayers}/{game.settings.capacity} {t("na turma ")}</>
              ) : game.phase === "finished" ? (
                <>
                  <Trophy size={20} />
                  {t("Missão concluída ")}</>
              ) : (
                <>
                  <Timer size={20} />
                  <span>
                    {t("Rodada ")}{game.round}/{game.settings.maxRounds}
                  </span>
                  <b>
                    {Math.floor(time / 60)}:{String(time % 60).padStart(2, "0")}
                  </b>
                </>
              )}
            </div>
          </div>
          {!connected && (
            <div className="alert" role="status">
              {t("Reconectando... Suas ações confirmadas estão salvas. ")}</div>
          )}
          {game.isHost&&<div className="account-room-link"><a className="button ghost" href="/professor"><BookOpen size={17}/>{game.teacherAccount?t("Minha conta e disciplinas"):t("Guardar questões na minha conta")}</a></div>}
          {game.isHost&&<nav className="teacher-nav" aria-label={t("Painel do professor")}>{([["arenas",t("Arenas da turma")],["board",t("Acompanhar arena")],["questions",t("Banco de questões")]] as const).map(([key,label])=><button key={key} className={hostTab===key?"active":""} onClick={()=>setHostTab(key)}>{t(label)}</button>)}{hostTab==="board"&&<select aria-label={t("Arena acompanhada")} value={arenaId??game.arenaId} onChange={e=>setArenaId(Number(e.target.value))}>{game.arenas?.map(a=><option key={a.id} value={a.id}>{t("Arena ")}{a.id} · {a.players.length} {t("alunos")}</option>)}</select>}</nav>}
          {game.isHost&&hostTab==="arenas"&&<RoomInvite code={game.code}/>}
          {game.isHost&&hostTab==="arenas"&&<ArenaDashboard game={game} busy={busy||!connected} onWatch={id=>{setArenaId(id);setHostTab("board");}} onAction={action} onExport={exportReport}/>}
          {game.isHost&&hostTab==="questions"&&<QuestionManager game={game} busy={busy||!connected} onAction={action}/>}
          {(!game.isHost||hostTab==="board")&&<><div className="mobile-tabs">
            {(
              [
                ["mission", t("Missão")],
                ["crew", t("Tripulação")],
                ["chat", "Chat"],
              ] as const
            ).map(([key, title]) => (
              <button
                key={key}
                className={tab === key ? "active" : ""}
                onClick={() => setTab(key)}
              >
                {title}
              </button>
            ))}
          </div>
          <section className={`main-play tab-${tab}`}>
            {game.arenaId>0&&<TurnQueue game={game}/>}
            {game.phase === "lobby" ? (
              <div className="lobby-card">
                <div className="eyebrow">{t("PREPARAÇÃO PARA O LANÇAMENTO")}</div>
                <h2>{t("A tripulação está chegando.")}</h2>
                <p>
                  {t("Você está na arena ")}{game.arenaId}{t(". As rotas serão sorteadas quando o professor iniciar este grupo. ")}</p>
                <button className="code-banner" onClick={share}>
                  {game.code}
                  <Copy size={22} />
                </button>
                <div className="lobby-crew">
                  {game.players.length ? (
                    game.players.map((p) => (
                      <div key={p.id}>
                        <Mascot index={p.mascot} />
                        <strong>{p.name}</strong>
                        <small>{MASCOTS[p.mascot]}</small>
                      </div>
                    ))
                  ) : (
                    <p className="muted">{t("Aguardando o primeiro explorador...")}</p>
                  )}
                </div>
                <div className="rules-box">
                  <h3>{t("Plano de voo")}</h3>
                  <ol>
                    <li>{t("Sua rota inicial é sorteada entre três caminhos, equilibrando a turma. Os três caminhos têm casas e desafios diferentes e visitam as mesmas estações.")}</li>
                    <li>{t("Na sua vez, lance o dado, mova o personagem e puxe uma carta. Os colegas aguardam a fila da arena; outras arenas jogam independentemente.")}</li>
                    <li>
                      {t("Casas de carta e minijogo testam seus conhecimentos. ")}</li>
                    <li>
                      {t("Acertos avançam ")}{game.settings.winMin} {"a"}{" "}
                      {game.settings.winMax} {t("casas; erros recuam")}{" "}
                      {game.settings.loseMin} {t("a ")}{game.settings.loseMax}.
                    </li>
                    <li>
                      {t("Pare na estação e acerte a carta para conquistar a insígnia. O dado e os impulsos não ultrapassam uma estação cuja insígnia falta. ")}</li>
                    <li>{t("Se errar na estação, recue ao acesso e use Voltar por atalho na próxima rodada. Sem essa insígnia, você não pode passar. Nos entroncamentos, errar desvia para outra rota.")}</li>
                  </ol>
                  <p>
                    {game.settings.roundSeconds}{t("s por turno ·")}{" "}
                    {game.settings.maxRounds} {t("rodadas · Quem não lançar mantém a posição. Desafios sem resposta contam como erro. ")}</p>
                </div>
                {game.isHost ? (
                  <button
                    className="button primary full"
                    disabled={!game.players.length || busy}
                    onClick={() => action("start")}
                  >
                    <Rocket size={19} />
                    {t("Iniciar esta arena ")}</button>
                ) : (
                  <div className="waiting">
                    <Timer size={18} />
                    {t("Aguarde o professor iniciar sua arena. ")}</div>
                )}
              </div>
            ) : (
              <>
                {game.me && <section className="route-assignment" style={{"--route-color":COLORS[game.me.initialRoute??game.me.route]} as React.CSSProperties}>
                  <div className="route-token"><Dices size={24}/></div><div><span>{t("SUA ROTA INICIAL FOI SORTEADA")}</span><h2>{t(ROUTES[game.me.initialRoute??game.me.route])}</h2><p>{t("O sorteio equilibra a turma entre três rotas. Todas visitam as cinco estações. Impulsos, meteoros e cartas variam por rota; errar no entroncamento muda seu caminho.")}</p>{game.me.route!==(game.me.initialRoute??game.me.route)&&<small>{t("Agora você está em ")}{t(ROUTES[game.me.route])}.</small>}</div>
                  <a className="collection-counter" href="#sua-colecao"><ShieldCheck size={22}/><strong>{game.me.badges.length}/{game.settings.topics.length}</strong><span>{t("insígnias")}</span></a>
                </section>}
                <div ref={mapRoot} className={`map-stage ${fullscreen ? 'map-stage-active' : ''} ${!controlsOpen ? 'map-controls-collapsed' : ''}`} role={fullscreen ? 'dialog' : undefined} aria-modal={fullscreen || undefined} aria-label={t('Mapa e controles da missão')}>
                <div className="board-panel">
                  <div className="board-title">
                    <span>
                      <Flag size={17} /> {t("MAPA DA EXPEDIÇÃO ")}</span>
                    <span className="map-route-label">
                      {game.me ? t(ROUTES[game.me.route]) : t("3 rotas · 30 casas em cada")}
                    </span>
                    <div className="map-display-controls"><GameFullscreen target={mapRoot} onChange={setFullscreen}/><GameMusic/></div>
                  </div>
                  <Board expanded={fullscreen} game={game} busy={busy || !connected} onPlace={(position, route) => action("place", { position, route })} />
                  <div className="legend">
                    <span><SpaceIcon kind="card" size={17}/>{t("Carta de treino")}</span>
                    <span><SpaceIcon kind="mini" size={17}/>{t("Minijogo")}</span>
                    <span><SpaceIcon kind="powerup" size={17}/>{t("Impulso: avança")}</span>
                    <span><SpaceIcon kind="powerdown" size={17}/>{t("Meteoro: recua")}</span>
                    <span><SpaceIcon kind="junction" size={17}/>{t("Entroncamento: erro desvia")}</span>
                    <span><ShieldCheck size={17}/>{t("Símbolo do conteúdo: estação")}</span>
                  </div>
                </div>

                {fullscreen && <>
                  <div className="map-hud" role="status">
                    <strong>{game.phase==='finished'?t('Arena encerrada'):game.phase==='review'?t('Rodada concluída'):game.turn.playerId===game.me?.id?t('É sua vez de jogar!'):t('Agora joga {name}',{name:game.players.find(p=>p.id===game.turn.playerId)?.name??t('a tripulação')})}</strong>
                    <span>{t('Arena ')}{game.arenaId} · {t('Rodada ')}{game.round} · {Math.floor(time/60)}:{String(time%60).padStart(2,'0')}</span>
                    {game.me && <span>{t(ROUTES[game.me.route])} · {game.me.badges.length}/{game.settings.topics.length} {t('insígnias')}{game.turn.playerId!==game.me.id&&game.phase==='playing'?` · ${t('Fila: {n}',{n:(game.turn.order.indexOf(game.me.id)-game.turn.position+game.turn.order.length)%game.turn.order.length+1})}`:''}</span>}
                  </div>
                  <button className="button ghost map-actions-toggle" aria-expanded={controlsOpen} aria-controls="map-turn-actions" onClick={()=>setControlsOpen(open=>!open)}>{t(controlsOpen?'Recolher controles':'Abrir controles')}</button>
                  {(!connected||error)&&<div className="map-connection-notice" role="alert">{error?t(error):t('Reconectando... Suas ações confirmadas estão salvas. ')}{error&&<button onClick={()=>setError('')} aria-label={t('Fechar aviso')}>×</button>}</div>}
                </>}
                <div ref={missionActions} id="map-turn-actions" className="mission-actions" tabIndex={-1}>
                {game.me?.lastRoll !== undefined && (
                  <div className="dice-result" role="status" aria-live="polite">
                    <div className={`physical-die die-${game.me.lastRoll}`} aria-label={`Dado: ${game.me.lastRoll}`}>
                      {Array.from({length:9}, (_, i)=><i key={i} className={({1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]} as Record<number,number[]>)[game.me!.lastRoll!].includes(i)?"pip":""}/>) }
                    </div>
                    <div><span>{t("RESULTADO DO DADO")}</span><strong>{t("Você tirou ")}{game.me.lastRoll}</strong><p>{game.me.pendingMove ? `${game.feedback ? t("Movimento da resposta") : t("Destino do dado")}: ${t("Casa {n} · {route}",{n:game.me.pendingMove.position,route:t(ROUTES[game.me.pendingMove.route])})}` : t(`Casa atual: ${game.me.position} · ${ROUTES[game.me.route]}`)}</p></div>
                  </div>
                )}
                {game.feedback&&<AnswerFeedback key={`${game.round}-${game.feedback.challengeId??"legacy"}`} game={game}/>}
                {game.phase === "finished" ? (
                  <section className="final-card">
                    <Trophy size={40} />
                    <div className="eyebrow">{t("MISSÃO CUMPRIDA")}</div>
                    <h2>
                      {game.winnerIds.length
                        ? game.players
                            .filter((p) => game.winnerIds.includes(p.id))
                            .map((p) => p.name)
                            .join(" e ")
                        : t("Expedição encerrada")}
                    </h2>
                    <p>{t(game.finishReason)}</p>
                    <p className="muted">
                      {t("O ranking do jogo e o desempenho nos conteúdos são acompanhados separadamente. ")}</p>
                    {game.isHost && (
                      <button className="button primary" onClick={exportReport}>
                        <Download size={18} />
                        {t("Baixar relatório de aprendizagem ")}</button>
                    )}
                  </section>
                ) : game.isHost ? (
                  <section className="host-controls">
                    <div>
                      <h2>{t("Arena ")}{game.arenaId} {t("· acompanhe o turno")}</h2>
                      <p>
                        {t("Agora joga ")}{game.players.find(p=>p.id===game.turn.playerId)?.name??t("a tripulação")}{t(". Cada participante tem até ")}{game.settings.roundSeconds}{t("s. ")}</p>
                    </div>
                    {game.phase === "playing"&&<button className="button ghost" disabled={busy} onClick={()=>action("skip")}>{t("Encerrar turno atual")}</button>}
                    {game.phase === "review" && (
                      <button
                        className="button primary"
                        onClick={() => action("next")}
                        disabled={busy}
                      >
                        {t("Continuar ")}</button>
                    )}
                    <button
                      className="button ghost"
                      disabled={busy}
                      onClick={() => {
                        if (
                          confirm(t("Encerrar a partida e mostrar o resultado?"))
                        )
                          action("finish");
                      }}
                    >
                      {t("Encerrar esta arena ")}</button>
                  </section>
                ) : game.me?.phase === "move" && game.me.pendingMove ? (
                  <section className="turn-card movement-card">
                    <div>
                      <div className="eyebrow">{t("MOVIMENTE SEU EXPLORADOR")}</div>
                      <h2>{t("Casa ")}{game.me.pendingMove.position} · {t(ROUTES[game.me.pendingMove.route])}</h2>
                      <p>{t(game.me.pendingMove.reason)}</p>
                      <p className="muted">{t("Arraste seu personagem até a casa iluminada. Você também pode confirmar pelo botão.")}</p>

                    </div>
                    <button className="button primary" disabled={busy || !connected || game.phase !== "playing"} onClick={()=>action("place",{position:game.me!.pendingMove!.position,route:game.me!.pendingMove!.route})}>{t("Confirmar casa ")}{game.me.pendingMove.position}</button>
                  </section>
                ) : game.me?.phase === "deck" ? (
                  <section className="deck-panel">
                    <button className="card-deck" aria-label={t("Puxar uma carta do deck")} disabled={busy || !connected || game.phase !== "playing"} onClick={()=>action("draw")}>
                      <div className="card-back"><Rocket size={38}/><strong>Missão COMETA</strong><span>{game.curriculum.subject}</span><Sparkles size={24}/></div>
                    </button>
                    <div><div className="eyebrow">{game.stationReward?t("CARTA DA ESTAÇÃO"):t("CARTA DE TREINO")}</div><h2>{game.stationReward?stations.find(s=>s.houses.includes(game.me!.position))?.name:t("O que a missão reserva?")}</h2><p>{game.stationReward?t(`Você parou na casa ${game.me.position} da estação. Acerte a carta para conquistar ${stations.find(s=>s.topic===game.stationReward)!.badge}.`):t(`Você chegou à casa ${game.me.position}. Esta carta treina seus conhecimentos e altera seu avanço. As insígnias são coletadas nas estações.`)}</p><button className="button primary" disabled={busy || !connected} onClick={()=>action("draw")}>{busy ? t("Puxando carta...") : t("Puxar uma carta")}</button></div>
                  </section>
                ) : game.challenge ? (
                  <div>
                    {game.stationReward&&<div className="station-challenge-note"><TopicIcon topic={game.stationReward} size={24}/><span>{t("Vale a insígnia ")}{stations.find(s=>s.topic===game.stationReward)!.badge}{t(". Acerte esta carta para adicioná-la à coleção.")}</span></div>}
                  <Challenge
                    key={`${game.round}-${game.challenge.id}`}
                    q={game.challenge}
                    topicLabel={t(topicName(game,game.challenge.topic))}
                    busy={busy}
                    onAnswer={(answer) => action("answer", { answer })}
                  />
                  </div>
                ) : (
                  <section className="turn-card">
                    <div>
                      <h2>
                        {game.me?.blockedStation ? t("Conquiste a insígnia para liberar a passagem.") : game.me?.phase === "roll"
                          ? t("Sua próxima descoberta começa aqui.")
                          : t("Aguarde sua vez na fila.")}
                      </h2>
                      <p>
                        {game.me?.lastEffect ??
                          (game.me?.phase === "wait" || game.me?.phase === "done" ? t("Aguarde sua vez na fila. O dado será liberado no seu turno.") : game.me?.blockedStation ? t("Use o atalho abaixo para voltar à estação e tentar outra carta.") : t("Lance o dado para descobrir sua próxima casa."))}
                      </p>
                    </div>
                    {game.me?.phase === "roll" ? (
                      <button
                        className="button primary"
                        disabled={
                          busy || game.phase !== "playing" || !connected
                        }
                        onClick={() => game.me?.blockedStation ? action("return",{topic:game.me.blockedStation}) : action("roll")}
                      >
                        <Dices size={22} />
                        {game.me?.blockedStation ? t("Voltar por atalho") : busy ? t("Lançando...") : t("Lançar dado")}
                      </button>
                    ) : (
                      <span className="waiting">
                        <Timer size={18} />
                        {t("Aguarde seu próximo turno ")}</span>
                    )}
                  </section>
                )}
                </div>
                </div>
              </>
            )}
          </section>
          <aside className={`sidebar tab-${tab}`}>
            <section className="crew-panel">
              <div className="panel-title">
                <h2>
                  <Users size={18} />
                  {t("Tripulação ")}</h2>
                <span>{game.players.length}</span>
              </div>
              <p className="ranking-note">{t("Insígnias · casa · acertos")}</p>
              <div className="crew-list">
                {rank.map((p, i) => (
                  <div
                    className={`crew-row ${p.id === game.me?.id ? "you" : ""}`}
                    key={p.id}
                  >
                    <span className="rank">{i + 1}</span>
                    <Mascot index={p.mascot} className="tiny" />
                    <div className="crew-info">
                      <strong>
                        {p.name}
                        {p.id === game.me?.id ? t(" (você)") : ""}
                      </strong>
                      <small>
                        {t("Peão ")}{game.players.findIndex((a) => a.id === p.id) + 1}{" "}
                        ·{" "}
                        {game.phase === "lobby"
                          ? t("Pronto para embarcar")
                          : t(`${p.badges.length} insígnias · casa ${p.position} · ${p.correct} acertos`)}
                      </small>
                      <small className={p.online ? "online" : ""}>
                        {p.online ? t("Online") : "Ausente"}
                        {game.phase === "playing"
                          ? ` · ${p.phase === "done" ? t("Concluiu") : p.phase === "challenge" ? t("Em desafio") : p.phase === "move" ? t("Movendo avatar") : p.phase === "deck" ? t("Puxando carta") : p.phase==="wait" ? t("Na fila") : t("Vai lançar")}`
                          : ""}
                      </small>
                    </div>
                    {game.isHost && (
                      <div className="moderation">
                        <button
                          onClick={() => action("mute", { playerId: p.id })}
                          aria-label={`${p.muted ? "Liberar" : "Silenciar"} ${p.name}`}
                          disabled={busy}
                        >
                          {p.muted ? (
                            <Volume2 size={15} />
                          ) : (
                            <VolumeX size={15} />
                          )}
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(t(`Remover ${p.name} da sala?`)))
                              action("kick", { playerId: p.id });
                          }}
                          aria-label={t(`Remover ${p.name}`)}
                          disabled={busy}
                        >
                          <UserX size={15} />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              {game.isHost && game.report && game.phase !== "lobby" && (
                <button className="button ghost full" onClick={exportReport}>
                  <Download size={16} />
                  {t("Relatório de aprendizagem ")}</button>
              )}
            </section>
            <section className="chat-panel">
              <div className="panel-title">
                <h2>
                  <MessageCircle size={18} />
                  {t("Chat da missão ")}</h2>
                <span className="live-dot" />
              </div>
              <div
                className="chat-messages"
                role="log"
                aria-label={t("Mensagens da sala")}
              >
                {game.messages.map((m) =>
                  m.system ? (
                    <div className="system-msg" key={m.id}>
                      {t(m.text)}
                    </div>
                  ) : (
                    <div
                      key={m.id}
                      className={`chat-message ${m.playerId === game.me?.id ? "own" : ""}`}
                    >
                      <div>
                        <strong>{m.name}</strong>
                        <time>
                          {new Date(m.at).toLocaleTimeString(LANGUAGE_TAGS[locale], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </time>
                      </div>
                      <p>{m.text}</p>
                    </div>
                  ),
                )}
                <div ref={chatEnd} />
              </div>
              <form
                className="chat-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (message.trim())
                    action("chat", { message: message.trim() });
                }}
              >
                <input
                  aria-label={t("Mensagem para a sala")}
                  maxLength={300}
                  placeholder={
                    game.me?.muted
                      ? t("Chat silenciado")
                      : t("Converse com a tripulação...")
                  }
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  disabled={game.me?.muted}
                />
                <button
                  className="icon-btn"
                  type="submit"
                  aria-label={t("Enviar mensagem")}
                  disabled={!message.trim() || busy || game.me?.muted}
                >
                  <Send size={18} />
                </button>
              </form>
              <small className="chat-hint">
                {t("Respeite os colegas. Compartilhe ideias, sem antecipar respostas. ")}</small>
            </section>
                {game.me && <div id="sua-colecao"><BadgeInventory game={game} busy={busy||!connected} onReturn={topic=>action("return",{topic})}/></div>}
          </aside></>}
        </main>
      )}
      <footer>
        Missão COMETA <span>•</span> {t("Oficina de jogos e aprendizagem ")}<span>•</span>{" "}
        IFCE Campus Cedro
      </footer>
    </div>
  );
}
