import test from "node:test";
import assert from "node:assert/strict";
import {
  createRoom,
  joinRoom,
  start,
  roll,
  answer,
  token,
  view,
  tick,
  identity,
  chat,
  hostAction,
} from "../lib/engine";
import { CHALLENGES } from "../lib/challenges";
import type { Settings } from "../lib/types";
const settings: Settings = {
  topics: ["fundamentos", "encapsulamento", "construtores"],
  roundSeconds: 120,
  maxRounds: 10,
  winMin: 1,
  winMax: 4,
  loseMin: 1,
  loseMax: 2,
  capacity: 40,
};
function setup(n = 3) {
  const host = token(),
    r = createRoom("Teste", settings, host),
    tokens = Array.from({ length: n }, () => token());
  tokens.forEach((t, i) => joinRoom(r, `Aluno ${i}`, i % 5, t));
  start(r);
  return { r, host, tokens };
}
test("sorteio inicial equilibra 30 alunos nas três rotas", () => {
  const { r } = setup(30);
  assert.deepEqual(
    [0, 1, 2].map((k) => r.players.filter((p) => p.route === k).length),
    [10, 10, 10],
  );
});
test("sessão inválida é rejeitada e gabaritos não saem na resposta pública", () => {
  const { r, tokens } = setup();
  roll(r, r.players[0]);
  const v = view(r, tokens[0]);
  assert(!JSON.stringify(v).includes("tokenHash"));
  assert(!JSON.stringify(v).includes("hostHash"));
  assert(!v.challenge || !("answer" in v.challenge));
  assert(!v.challenge || !("explanation" in v.challenge));
  assert.throws(() => identity(r, token()));
});
test("uma resposta só altera a posição uma vez; intervalo e insígnia corretos", () => {
  for (let i = 0; i < 50; i++) {
    const { r } = setup();
    const p = r.players[0];
    roll(r, p);
    if (p.assignment) {
      const expected = p.assignment.challenge.answer;
      answer(r, p, expected);
      assert(p.assignment.delta! >= 1 && p.assignment.delta! <= 4);
      assert.equal(p.correct, 1);
      assert.equal(p.badges.length, 1);
      const pos = p.position;
      assert.throws(() => answer(r, p, expected));
      assert.equal(p.position, pos);
    }
  }
});
test("punição respeita limites e a posição nunca fica negativa", () => {
  for (let i = 0; i < 40; i++) {
    const { r } = setup();
    const p = r.players[0];
    roll(r, p);
    if (p.assignment?.challenge.kind === "quiz") {
      const q = p.assignment.challenge;
      answer(r, p, [(q.answer[0] + 1) % q.options.length]);
      assert(p.assignment.delta! >= -2 && p.assignment.delta! <= -1);
      assert(p.position >= 0);
      assert.equal(p.correct, 0);
    }
  }
});
test("prazo encerra rodada e ausência de lançamento não recebe penalidade", () => {
  const { r } = setup();
  roll(r, r.players[0]);
  r.deadline = Date.now() - 1;
  tick(r);
  assert.equal(r.phase, "review");
  assert.equal(r.players[1].position, 0);
  assert.equal(r.players[1].attempts, 0);
  r.deadline = Date.now() - 1;
  tick(r);
  assert.equal(r.round, 2);
  assert.equal(r.phase, "playing");
});
test("chat respeita isolamento da sala, limite por participante e moderação", () => {
  const { r } = setup();
  chat(r, r.players[0], "Olá");
  assert.equal(r.messages.at(-1)?.text, "Olá");
  assert.throws(() => chat(r, r.players[0], "Outra"));
  hostAction(r, "mute", r.players[1].id);
  assert.throws(() => chat(r, r.players[1], "Oi"));
  hostAction(r, "kick", r.players[2].id);
  assert.equal(r.players[2].kicked, true);
});
test("todos os desafios têm soluções válidas, e há três tipos de minijogo por tema", () => {
  assert.equal(new Set(CHALLENGES.map((q) => q.id)).size, CHALLENGES.length);
  for (const q of CHALLENGES) {
    assert(q.answer.every((i) => i >= 0 && i < q.options.length));
    if (q.kind === "order") assert.equal(q.answer.length, q.options.length);
    if (q.kind === "match") assert.equal(q.answer.length, q.labels?.length);
  }
  for (const topic of Object.keys({
    fundamentos: 1,
    encapsulamento: 1,
    construtores: 1,
    relacoes: 1,
    heranca: 1,
  }))
    for (const kind of ["quiz", "order", "match", "debug"])
      assert(CHALLENGES.some((q) => q.topic === topic && q.kind === kind));
});
test("classificação prioriza posição antes do total de acertos", () => {
  const { r } = setup(2);
  r.players[0].position = 20;
  r.players[0].correct = 1;
  r.players[1].position = 19;
  r.players[1].correct = 50;
  hostAction(r, "finish");
  assert.deepEqual(r.winnerIds, [r.players[0].id]);
});
