import assert from "node:assert/strict";
const base = process.env.TEST_BASE_URL || "http://localhost:3000";
async function call(body, token) {
  const r = await fetch(base + "/api/game", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(body),
  });
  return { status: r.status, data: await r.json() };
}
async function read(code, token) {
  const r = await fetch(base + "/api/game?code=" + code, {
    headers: { Authorization: "Bearer " + token },
  });
  return { status: r.status, data: await r.json() };
}
const settings = {
  topics: ["fundamentos", "encapsulamento", "construtores", "relacoes"],
  roundSeconds: 300,
  maxRounds: 20,
  winMin: 1,
  winMax: 4,
  loseMin: 1,
  loseMax: 2,
  capacity: 30,
};
const host = await call({
  action: "create",
  name: "Verificação · POO",
  settings,
  teacherKey: process.env.TEST_TEACHER_KEY || "",
});
assert.equal(host.status, 201);
const { code, token } = host.data;
const students = await Promise.all(
  Array.from({ length: 30 }, (_, i) =>
    call({
      action: "join",
      code,
      name: "Explorador " + (i + 1),
      mascot: i % 5,
    }),
  ),
);
assert(students.every((s) => s.status === 201));
assert.equal((await read(code, token)).data.players.length, 30);
assert.equal(
  (await call({ action: "start", code }, students[0].data.token)).status,
  403,
);
assert.equal((await call({ action: "start", code }, token)).status, 200);
const rolls = await Promise.all(
  students.map((s) => call({ action: "roll", code, round: 1 }, s.data.token)),
);
assert(rolls.every((r) => r.status === 200));
assert.deepEqual(
  [0, 1, 2].map(
    (route) =>
      rolls.at(-1).data.players.filter((p) => p.route === route).length,
  ),
  [10, 10, 10],
);
assert.equal(
  (await call({ action: "roll", code, round: 1 }, students[0].data.token))
    .status,
  400,
);
const idx = rolls.findIndex((r) => r.data.challenge);
assert(idx >= 0);
const q = rolls[idx].data.challenge;
assert(!("answer" in q));
assert(!("explanation" in q));
assert(!("report" in rolls[idx].data));
const answer =
  q.kind === "order"
    ? q.options.map((_, i) => i)
    : q.kind === "match"
      ? q.labels.map((_, i) => i)
      : [0];
const race = await Promise.all(
  [0, 1].map(() =>
    call(
      { action: "answer", code, round: 1, answer },
      students[idx].data.token,
    ),
  ),
);
assert.deepEqual(race.map((r) => r.status).sort(), [200, 400]);
assert.equal(
  (
    await call(
      { action: "chat", code, message: "Vamos explorar POO juntos!" },
      students[0].data.token,
    )
  ).status,
  200,
);
assert(
  (await read(code, students[1].data.token)).data.messages.some(
    (m) => m.text === "Vamos explorar POO juntos!",
  ),
);
const me = (await read(code, students[0].data.token)).data.me;
assert.equal(
  (await call({ action: "mute", code, playerId: me.id }, token)).status,
  200,
);
assert.equal(
  (
    await call(
      { action: "chat", code, message: "Silenciado" },
      students[0].data.token,
    )
  ).status,
  403,
);
assert.equal((await read(code, "a".repeat(64))).status, 403);
assert.equal((await call({ action: "finish", code }, token)).status, 200);
const report = (await read(code, token)).data;
assert.equal(report.phase, "finished");
assert.equal(report.report.length, 30);
assert.equal(report.report[idx].attempts, 1);
console.log(
  "PASS: 30 sessões simultâneas, rotas equilibradas, autorização, concorrência de respostas, sincronização de chat, moderação e relatório.",
);
