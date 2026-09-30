import test from "node:test";
import assert from "node:assert/strict";
import {
  createRoom,
  joinRoom,
  start,
  roll,
  place,
  draw,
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
function playRoll(r: Parameters<typeof roll>[0],p: Parameters<typeof roll>[1]) {
  roll(r,p);
  while(p.pendingMove) { const pending=p.pendingMove;place(r,p,pending.position,pending.route); }
  if(p.phase === "deck") draw(r,p);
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
  playRoll(r, r.players[0]);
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
    playRoll(r, p);
    if (p.assignment) {
      const expected = p.assignment.challenge.answer;
      answer(r, p, expected);
      assert(p.assignment.delta! >= 1 && p.assignment.delta! <= 4);
      assert.equal(p.correct, 1);
      assert.equal(p.badges.length, p.assignment.reward ? 1 : 0);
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
    playRoll(r, p);
    if (p.assignment?.challenge.kind === "quiz") {
      const q = p.assignment.challenge;
      answer(r, p, [(q.answer[0] + 1) % q.options.length]);
      assert(p.assignment.delta! >= -2 && p.assignment.delta! <= -1);
      assert(p.position >= 0);
      assert.equal(p.correct, 0);
    }
  }
});
test("prazo passa apenas o turno ativo e não move alunos da fila",()=>{
 const {r}=setup(3),a=r.arenas[0];a.deadline=Date.now()-1;tick(r);
 assert.equal(a.cursor,1);assert.equal(r.players[0].position,0);assert.equal(r.players[0].attempts,0);
 assert.equal(r.players[1].phase,"roll");assert.equal(r.players[2].phase,"wait");assert.equal(a.round,1);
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
test("encerramento manual não declara vencedor sem coleção e chegada", () => {
  const { r } = setup(2);
  r.players[0].position = 20;
  r.players[0].correct = 1;
  r.players[1].position = 19;
  r.players[1].correct = 50;
  hostAction(r, "finish");
  assert.deepEqual(r.winnerIds, []);
});

test("dado aguarda movimento validado e carta só é revelada ao puxar",()=>{
  const {r,tokens}=setup(2),p=r.players[0];
  roll(r,p);
  assert.equal(p.position,0);
  assert.equal(p.phase,"move");
  assert(p.lastRoll!>=1&&p.lastRoll!<=6);
  const pending=p.pendingMove!;
  assert.throws(()=>place(r,p,pending.position,(pending.route+1)%3));
  assert.throws(()=>place(r,p,0,pending.route));
  assert.equal(p.position,0);
  while(p.pendingMove){const m=p.pendingMove;place(r,p,m.position,m.route);}
  if(String(p.phase)==="deck") {
    assert.equal(view(r,tokens[0]).challenge,undefined);
    assert.throws(()=>answer(r,p,p.assignment!.challenge.answer));
    draw(r,p);
    assert(view(r,tokens[0]).challenge);
    assert.throws(()=>draw(r,p));
    answer(r,p,p.assignment!.challenge.answer);
    assert.equal(p.phase,"move");
    const move=p.pendingMove!;place(r,p,move.position,move.route);
    assert.equal(p.phase,"done");
    assert.throws(()=>place(r,p,move.position,move.route));
  }
});
test("tempo esgotado resolve movimento e deck somente do jogador da vez",()=>{
 const {r}=setup(3);roll(r,r.players[0]);r.arenas[0].deadline=Date.now()-1;tick(r);
 assert.equal(r.arenas[0].cursor,1);assert.equal(r.players[0].phase,"done");assert(!r.players[0].pendingMove);
 assert.equal(r.players[1].phase,"roll");assert.equal(r.players[2].phase,"wait");
});
test("retorno à base exige a coleção completa",()=>{
 const {r}=setup(2),p=r.players[0];p.position=29;roll(r,p);
 assert.equal(p.pendingMove!.position,4);assert.match(p.pendingMove!.reason,/Passagem bloqueada/);
 assert.equal(p.position,29);const m=p.pendingMove!;place(r,p,m.position,m.route);assert.equal(p.position,4);
});
