"use client";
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
} from "lucide-react";
import {
  GameView,
  MASCOTS,
  ROUTES,
  Settings,
  TOPICS,
  Topic,
} from "@/lib/types";
import Board from "./Board";
import Challenge from "./Challenge";
type Session = { code: string; token: string };
const defaults: Settings = {
  topics: ["fundamentos", "encapsulamento", "construtores", "relacoes"],
  roundSeconds: 120,
  maxRounds: 20,
  winMin: 1,
  winMax: 4,
  loseMin: 1,
  loseMax: 2,
  capacity: 30,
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
  const [session, setSession] = useState<Session | null>(null),
    [game, setGame] = useState<GameView | null>(null),
    [screen, setScreen] = useState<"join" | "create">("join"),
    [name, setName] = useState(""),
    [code, setCode] = useState(""),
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
  const chatEnd = useRef<HTMLDivElement>(null);
  const offset = useRef(0),
    sequence = useRef(0);
  function accept(g: GameView) {
    offset.current = g.serverTime - Date.now();
    setGame(g);
    setConnected(true);
  }
  useEffect(() => {
    try {
      const saved = localStorage.getItem("cometa-session");
      if (saved) setSession(JSON.parse(saved));
      const invited = new URLSearchParams(location.search).get("sala");
      if (invited) setCode(invited.toUpperCase());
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
    async function poll() {
      const seq = ++sequence.current;
      try {
        const r = await fetch(`/api/game?code=${session!.code}`, {
          headers: { Authorization: `Bearer ${session!.token}` },
          cache: "no-store",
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
        if (!cancelled) timer = setTimeout(poll, document.hidden ? 8000 : 2000);
      }
    }
    poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [session]);
  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [game?.messages.length]);
  async function action(action: string, extra: Record<string, unknown> = {}) {
    if (busy) return;
    setBusy(true);
    setError("");
    ++sequence.current;
    try {
      const r = await fetch("/api/game", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(session ? { Authorization: `Bearer ${session.token}` } : {}),
        },
        body: JSON.stringify({
          action,
          ...(session ? { code: session.code, round: game?.round } : {}),
          ...extra,
        }),
      });
      const result = await r.json();
      if (!r.ok) throw Error(result.error || "Não foi possível concluir.");
      if (result.token) {
        const s = { token: result.token, code: result.code };
        localStorage.setItem("cometa-session", JSON.stringify(s));
        setSession(s);
        accept(result.view);
      } else accept(result);
      if (action === "chat") setMessage("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha de conexão.");
    } finally {
      setBusy(false);
    }
  }
  function exit() {
    if (
      game &&
      !confirm(
        "Sair apagará sua sessão neste navegador. Para continuar depois, cancele e apenas feche a aba. Deseja sair?",
      )
    )
      return;
    setGame(null);
    setSession(null);
    localStorage.removeItem("cometa-session");
    setError("");
  }
  async function share() {
    if (!game) return;
    try {
      await navigator.clipboard.writeText(
        `${location.origin}?sala=${game.code}`,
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
        "Acertos",
        "Tentativas",
        ...game.settings.topics.flatMap((t) => [
          `${TOPICS[t]} - acertos`,
          `${TOPICS[t]} - tentativas`,
        ]),
      ],
      ...game.report.map((p) => [
        p.name,
        p.correct,
        p.attempts,
        ...game.settings.topics.flatMap((t) => [
          p.stats[t]?.correct ?? 0,
          p.stats[t]?.attempts ?? 0,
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
        <a className="brand" href="/" aria-label="COMETA início">
          <Rocket />
          <span>
            COMETA<small>MISSÃO POO</small>
          </span>
        </a>
        <div className="topbar-right">
          {game ? (
            <>
              <span className="room-code">
                SALA <b>{game.code}</b>
              </span>
              <button
                className="icon-btn"
                onClick={share}
                aria-label="Copiar convite"
              >
                {copied ? <Check /> : <Copy />}
              </button>
              <button
                className="icon-btn"
                onClick={exit}
                aria-label="Sair da sala"
              >
                <LogOut />
              </button>
            </>
          ) : (
            <span className="top-caption">Aprender. Explorar. Conectar.</span>
          )}
        </div>
      </header>
      {error && (
        <div role="alert" className="alert">
          <span>{error}</span>
          <button onClick={() => setError("")} aria-label="Fechar aviso">
            ×
          </button>
        </div>
      )}
      {!session ? (
        <main className="start-layout">
          <section className="intro">
            <div className="eyebrow">
              <Sparkles size={17} /> EXPEDIÇÃO DE CONHECIMENTO
            </div>
            <h1>
              Uma galáxia.
              <br />
              Muitas <span>possibilidades.</span>
            </h1>
            <p>
              Escolha seu explorador, embarque com a turma e desvende os
              desafios da orientação a objetos.
            </p>
            <div className="mission-art">
              <div className="art-photo" />
              <div className="art-caption">
                <span>
                  <Flag size={18} /> MISSÃO ESPACIAL
                </span>
                <strong>
                  Aprenda POO.
                  <br />
                  Encontre o caminho de volta.
                </strong>
              </div>
            </div>
            <div className="intro-stats">
              <span>
                <Users size={19} /> Até 40 exploradores
              </span>
              <span>
                <BookOpen size={19} /> POO com Java
              </span>
              <span>
                <MessageCircle size={19} /> Chat da tripulação
              </span>
            </div>
          </section>
          <section className="entry-panel">
            <div className="mode-switch">
              <button
                className={screen === "join" ? "active" : ""}
                onClick={() => setScreen("join")}
              >
                Sou explorador
              </button>
              <button
                className={screen === "create" ? "active" : ""}
                onClick={() => setScreen("create")}
              >
                Sou professor
              </button>
            </div>
            <h2>
              {screen === "join"
                ? "Pronto para a missão?"
                : "Organize sua expedição"}
            </h2>
            <p className="muted">
              {screen === "join"
                ? "Entre com o código compartilhado pelo professor."
                : "Crie uma sala e convide a turma para jogar."}
            </p>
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
                {screen === "join" ? "Seu nome" : "Nome da turma ou partida"}
                <input
                  required
                  minLength={2}
                  maxLength={32}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={
                    screen === "join"
                      ? "Como devemos chamar você?"
                      : "Ex.: POO · Informática S4"
                  }
                />
              </label>
              {screen === "join" ? (
                <>
                  <label>
                    Código da sala
                    <input
                      required
                      pattern="[A-Fa-f0-9]{8}"
                      maxLength={8}
                      className="code-input"
                      value={code}
                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                      placeholder="EX.: A4B8C2D6"
                    />
                  </label>
                  <fieldset className="mascot-select">
                    <legend>Escolha seu explorador</legend>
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
                    Chave do professor
                    <input
                      type="password"
                      value={teacherKey}
                      onChange={(e) => setTeacherKey(e.target.value)}
                      placeholder="Chave de acesso da instituição"
                    />
                  </label>
                  <fieldset className="topic-select">
                    <legend>Conteúdos da missão</legend>
                    {Object.entries(TOPICS).map(([key, title]) => (
                      <label key={key}>
                        <input
                          type="checkbox"
                          checked={settings.topics.includes(key as Topic)}
                          onChange={(e) =>
                            setSettings((s) => ({
                              ...s,
                              topics: e.target.checked
                                ? [...s.topics, key as Topic]
                                : s.topics.filter((t) => t !== key),
                            }))
                          }
                        />
                        {title}
                      </label>
                    ))}
                  </fieldset>
                  <details className="advanced">
                    <summary>
                      <Settings2 size={16} /> Configurar a partida{" "}
                      <ChevronDown size={16} />
                    </summary>
                    <div className="setting-grid">
                      {(
                        [
                          ["roundSeconds", "Segundos por rodada", 30, 300],
                          ["maxRounds", "Máximo de rodadas", 5, 50],
                          ["capacity", "Vagas na sala", 1, 40],
                          ["winMin", "Avanço mínimo", 1, 6],
                          ["winMax", "Avanço máximo", 1, 6],
                          ["loseMin", "Recuo mínimo", 0, 4],
                          ["loseMax", "Recuo máximo", 0, 4],
                        ] as const
                      ).map(([key, label, min, max]) => (
                        <label key={key}>
                          {label}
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
                  busy || (screen === "create" && !settings.topics.length)
                }
                type="submit"
              >
                <Rocket size={18} />
                {busy
                  ? "Conectando..."
                  : screen === "join"
                    ? "Entrar na missão"
                    : "Criar sala"}
              </button>
            </form>
            <div className="entry-note">
              <ShieldCheck size={17} />
              {screen === "join"
                ? "Sem cadastro. Use seu nome e o código da sala."
                : "A chave do professor é definida pelo responsável na configuração do jogo."}
            </div>
          </section>
        </main>
      ) : !game ? (
        <div className="loading">
          <Rocket className="float" />
          <h2>Conectando à expedição...</h2>
          <button className="button ghost" onClick={exit}>
            Voltar ao início
          </button>
        </div>
      ) : (
        <main className="game-layout">
          <div className="game-heading">
            <div>
              <div className="eyebrow">
                {game.isHost ? "CENTRAL DO PROFESSOR" : "PAINEL DO EXPLORADOR"}
              </div>
              <h1>{game.name}</h1>
            </div>
            <div className="round-label">
              {game.phase === "lobby" ? (
                <>
                  <Users size={20} />
                  {game.players.length}/{game.settings.capacity} na sala
                </>
              ) : game.phase === "finished" ? (
                <>
                  <Trophy size={20} />
                  Missão concluída
                </>
              ) : (
                <>
                  <Timer size={20} />
                  <span>
                    Rodada {game.round}/{game.settings.maxRounds}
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
              Reconectando... Suas ações confirmadas estão salvas.
            </div>
          )}
          <div className="mobile-tabs">
            {(
              [
                ["mission", "Missão"],
                ["crew", "Tripulação"],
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
            {game.phase === "lobby" ? (
              <div className="lobby-card">
                <div className="eyebrow">PREPARAÇÃO PARA O LANÇAMENTO</div>
                <h2>A tripulação está chegando.</h2>
                <p>
                  Compartilhe o código. As rotas serão sorteadas quando o
                  professor iniciar a partida.
                </p>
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
                    <p className="muted">Aguardando o primeiro explorador...</p>
                  )}
                </div>
                <div className="rules-box">
                  <h3>Plano de voo</h3>
                  <ol>
                    <li>Lance o dado a cada rodada e explore sua rota.</li>
                    <li>
                      Casas de carta e minijogo testam seus conhecimentos.
                    </li>
                    <li>
                      Acertos avançam {game.settings.winMin} a{" "}
                      {game.settings.winMax} casas; erros recuam{" "}
                      {game.settings.loseMin} a {game.settings.loseMax}.
                    </li>
                    <li>
                      Conquiste uma insígnia de cada conteúdo e volte à base.
                    </li>
                  </ol>
                  <p>
                    {game.settings.roundSeconds}s por rodada ·{" "}
                    {game.settings.maxRounds} rodadas · Quem não lançar mantém a
                    posição. Desafios sem resposta contam como erro.
                  </p>
                </div>
                {game.isHost ? (
                  <button
                    className="button primary full"
                    disabled={!game.players.length || busy}
                    onClick={() => action("start")}
                  >
                    <Rocket size={19} />
                    Iniciar missão
                  </button>
                ) : (
                  <div className="waiting">
                    <Timer size={18} />
                    Aguarde o professor iniciar a missão.
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="board-panel">
                  <div className="board-title">
                    <span>
                      <Flag size={17} /> MAPA DA EXPEDIÇÃO
                    </span>
                    <span>
                      {game.me ? ROUTES[game.me.route] : "3 rotas · 30 casas"}
                    </span>
                  </div>
                  <Board game={game} />
                  <div className="legend">
                    <span>
                      <i className="dot" />
                      Carta
                    </span>
                    <span>✦ Minijogo</span>
                    <span>! Evento</span>
                    <span>↔ Portal</span>
                    <span>● Tripulação</span>
                  </div>
                </div>
                {game.phase === "finished" ? (
                  <section className="final-card">
                    <Trophy size={40} />
                    <div className="eyebrow">MISSÃO CUMPRIDA</div>
                    <h2>
                      {game.winnerIds.length
                        ? game.players
                            .filter((p) => game.winnerIds.includes(p.id))
                            .map((p) => p.name)
                            .join(" e ")
                        : "Expedição encerrada"}
                    </h2>
                    <p>{game.finishReason}</p>
                    <p className="muted">
                      O ranking do jogo e o desempenho nos conteúdos são
                      acompanhados separadamente.
                    </p>
                    {game.isHost && (
                      <button className="button primary" onClick={exportReport}>
                        <Download size={18} />
                        Baixar relatório de aprendizagem
                      </button>
                    )}
                  </section>
                ) : game.isHost ? (
                  <section className="host-controls">
                    <div>
                      <h2>Acompanhe a rodada</h2>
                      <p>
                        {game.players.filter((p) => p.phase === "done").length}{" "}
                        de {game.players.length} exploradores concluíram.
                      </p>
                    </div>
                    {game.phase === "review" && (
                      <button
                        className="button primary"
                        onClick={() => action("next")}
                        disabled={busy}
                      >
                        Continuar
                      </button>
                    )}
                    <button
                      className="button ghost"
                      disabled={busy}
                      onClick={() => {
                        if (
                          confirm("Encerrar a partida e mostrar o resultado?")
                        )
                          action("finish");
                      }}
                    >
                      Encerrar partida
                    </button>
                  </section>
                ) : game.challenge ? (
                  <Challenge
                    key={`${game.round}-${game.challenge.id}`}
                    q={game.challenge}
                    busy={busy}
                    onAnswer={(answer) => action("answer", { answer })}
                  />
                ) : game.feedback ? (
                  <section
                    className={`feedback ${game.feedback.correct ? "correct" : "incorrect"}`}
                  >
                    <h2>
                      {game.feedback.correct
                        ? "Boa, explorador!"
                        : "Vamos aprender com essa tentativa."}
                    </h2>
                    <strong>
                      {game.feedback.delta >= 0
                        ? `+${game.feedback.delta}`
                        : game.feedback.delta}{" "}
                      casas
                    </strong>
                    <p>{game.feedback.explanation}</p>
                    <details>
                      <summary>Ver resposta correta</summary>
                      <pre>{game.feedback.answer.join("\n")}</pre>
                    </details>
                    <p className="muted">
                      {game.phase === "review"
                        ? "A próxima rodada começa em instantes."
                        : "Aguardando os outros exploradores."}
                    </p>
                  </section>
                ) : (
                  <section className="turn-card">
                    <div>
                      <h2>
                        {game.me?.phase === "roll"
                          ? "Sua próxima descoberta começa aqui."
                          : "Movimento registrado!"}
                      </h2>
                      <p>
                        {game.me?.lastEffect ??
                          "Lance o dado para descobrir sua próxima casa."}
                      </p>
                    </div>
                    {game.me?.phase === "roll" ? (
                      <button
                        className="button primary"
                        disabled={
                          busy || game.phase !== "playing" || !connected
                        }
                        onClick={() => action("roll")}
                      >
                        <Dices size={22} />
                        {busy ? "Lançando..." : "Lançar dado"}
                      </button>
                    ) : (
                      <span className="waiting">
                        <Timer size={18} />
                        Aguarde a próxima rodada
                      </span>
                    )}
                  </section>
                )}
                {game.me && (
                  <div className="badge-strip">
                    <span>Suas insígnias</span>
                    {game.settings.topics.map((t) => (
                      <span
                        key={t}
                        className={game.me!.badges.includes(t) ? "earned" : ""}
                        title={TOPICS[t]}
                      >
                        <ShieldCheck size={15} />
                        {TOPICS[t]}
                      </span>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
          <aside className={`sidebar tab-${tab}`}>
            <section className="crew-panel">
              <div className="panel-title">
                <h2>
                  <Users size={18} />
                  Tripulação
                </h2>
                <span>{game.players.length}</span>
              </div>
              <p className="ranking-note">Insígnias · casa · acertos</p>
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
                        {p.id === game.me?.id ? " (você)" : ""}
                      </strong>
                      <small>
                        Peão {game.players.findIndex((a) => a.id === p.id) + 1}{" "}
                        ·{" "}
                        {game.phase === "lobby"
                          ? "Pronto para embarcar"
                          : `${p.badges.length} insígnias · casa ${p.position} · ${p.correct} acertos`}
                      </small>
                      <small className={p.online ? "online" : ""}>
                        {p.online ? "Online" : "Ausente"}
                        {game.phase === "playing"
                          ? ` · ${p.phase === "done" ? "Concluiu" : p.phase === "challenge" ? "Em desafio" : "Vai lançar"}`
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
                            if (confirm(`Remover ${p.name} da sala?`))
                              action("kick", { playerId: p.id });
                          }}
                          aria-label={`Remover ${p.name}`}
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
                  Relatório de aprendizagem
                </button>
              )}
            </section>
            <section className="chat-panel">
              <div className="panel-title">
                <h2>
                  <MessageCircle size={18} />
                  Chat da missão
                </h2>
                <span className="live-dot" />
              </div>
              <div
                className="chat-messages"
                role="log"
                aria-label="Mensagens da sala"
              >
                {game.messages.map((m) =>
                  m.system ? (
                    <div className="system-msg" key={m.id}>
                      {m.text}
                    </div>
                  ) : (
                    <div
                      key={m.id}
                      className={`chat-message ${m.playerId === game.me?.id ? "own" : ""}`}
                    >
                      <div>
                        <strong>{m.name}</strong>
                        <time>
                          {new Date(m.at).toLocaleTimeString("pt-BR", {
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
                  aria-label="Mensagem para a sala"
                  maxLength={300}
                  placeholder={
                    game.me?.muted
                      ? "Chat silenciado"
                      : "Converse com a tripulação..."
                  }
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  disabled={game.me?.muted}
                />
                <button
                  className="icon-btn"
                  type="submit"
                  aria-label="Enviar mensagem"
                  disabled={!message.trim() || busy || game.me?.muted}
                >
                  <Send size={18} />
                </button>
              </form>
              <small className="chat-hint">
                Respeite os colegas. Compartilhe ideias, sem antecipar
                respostas.
              </small>
            </section>
          </aside>
        </main>
      )}
      <footer>
        COMETA <span>•</span> Oficina de jogos e aprendizagem <span>•</span>{" "}
        IFCE Campus Cedro
      </footer>
    </div>
  );
}
