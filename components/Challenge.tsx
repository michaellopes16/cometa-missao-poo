"use client";
import { useI18n } from './LanguageProvider';
import { useState } from "react";
import { PublicChallenge, TOPICS } from "@/lib/types";
import {
  ArrowUp,
  ArrowDown,
  Check,
  Code2,
  Link2,
  Layers,
  Search,
} from "lucide-react";
export default function Challenge({
  q,
  busy,
  onAnswer,
  topicLabel,
}: {
  q: PublicChallenge;
  topicLabel?:string;
  busy: boolean;
  onAnswer: (a: number[]) => void;
}) {
 const { t, locale } = useI18n();

  const [selected, setSelected] = useState<number[]>(
    q.kind === "order" ? q.options.map((_, i) => i) : [],
  );
  const Icon =
    q.kind === "order"
      ? Layers
      : q.kind === "match"
        ? Link2
        : q.kind === "debug"
          ? Search
          : Code2;
  function swap(i: number, j: number) {
    setSelected((a) => {
      const b = [...a];
      [b[i], b[j]] = [b[j], b[i]];
      return b;
    });
  }
  const complete =
    q.kind === "order" ||
    (q.kind === "match"
      ? selected.filter((n) => n !== undefined && n >= 0).length ===
        q.labels?.length
      : new Set(selected).size === 1);
  return (
    <section className="challenge-card">
      <div className="eyebrow">
        <Icon size={17} />
        {q.kind === "quiz" ? t("CARTA DE DESAFIO") : t("MINIJOGO")} ·{" "}
        {topicLabel??TOPICS[q.topic]}
      </div>
      <h2>{q.title}</h2>
      {(q.contentLocale??"pt")!==locale&&<p className="content-language-notice">{t("Conteúdo no idioma original. O professor pode adicionar uma tradução desta questão.")}</p>}
      <p className="question">{q.prompt}</p>
      {q.code && <pre>{q.code}</pre>}
      {q.kind === "order" ? (
        <>
          <p className="hint">
            {t("Use as setas para colocar as linhas na ordem correta. ")}</p>
          <ol className="code-order">
            {selected.map((n, i) => (
              <li key={n}>
                <span>{i + 1}</span>
                <code>{q.options[n]}</code>
                <button
                  aria-label={t(`Subir linha ${i + 1}`)}
                  disabled={i === 0 || busy}
                  onClick={() => swap(i, i - 1)}
                >
                  <ArrowUp size={16} />
                </button>
                <button
                  aria-label={t(`Descer linha ${i + 1}`)}
                  disabled={i === selected.length - 1 || busy}
                  onClick={() => swap(i, i + 1)}
                >
                  <ArrowDown size={16} />
                </button>
              </li>
            ))}
          </ol>
        </>
      ) : q.kind === "match" ? (
        <div className="match-list">
          {q.labels?.map((label, i) => (
            <label key={t(label)}>
              <strong>{t(label)}</strong>
              <select
                aria-label={t(`Relacionar ${label}`)}
                value={selected[i] ?? -1}
                onChange={(e) =>
                  setSelected((a) => {
                    const b = [...a];
                    b[i] = Number(e.target.value);
                    return b;
                  })
                }
              >
                <option value={-1}>{t("Selecione...")}</option>
                {q.options.map((s, j) => (
                  <option value={j} key={j}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      ) : (
        <div className="answer-options">
          {q.options.map((o, i) => (
            <button
              disabled={busy}
              key={i}
              aria-pressed={selected[0] === i}
              className={selected[0] === i ? "selected" : ""}
              onClick={() => setSelected([i])}
            >
              <span>{String.fromCharCode(65 + i)}</span>
              {q.kind === "debug" ? <code>{o}</code> : o}
            </button>
          ))}
        </div>
      )}
      <button
        className="button primary full confirm-answer"
        disabled={!complete || busy}
        onClick={() => onAnswer(selected)}
      >
        <Check size={18} />
        {busy ? t("Conferindo...") : t("Confirmar resposta")}
      </button>
    </section>
  );
}
