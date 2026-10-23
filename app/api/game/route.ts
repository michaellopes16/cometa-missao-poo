import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { configureQuestionSelection } from "@/lib/question-subjects";
import * as engine from "@/lib/engine";
import * as store from "@/lib/store";
import { saveQuestion, deleteQuestion, updateCurriculum, importBank, questionSchema, curriculumSchema, topicSchema } from "@/lib/question-bank";
import { validateOrigin, validateTeacherKey } from "@/lib/config";
export const runtime = "nodejs";
export const maxDuration = 30;
export const dynamic = "force-dynamic";
import { settingsSchema as settings } from "@/lib/game-settings";
import { teacherBySession,persistRoomBank } from "@/lib/teacher-store";
import { requestLocale } from "@/lib/i18n";
import { TEACHER_COOKIE } from "@/lib/teacher-auth";
const input = z.object({
  action: z.enum([
    "create",
    "join",
    "roll",
    "return",
    "place",
    "draw",
    "answer",
    "chat",
    "start",
    "next",
    "finish",
    "mute",
    "kick",
    "skip",
    "question-save",
    "question-delete",
    "curriculum-save",
    "bank-import",
  ]),
  code: z.string().max(8).optional(),
  name: z.string().trim().min(2).max(32).optional(),
  mascot: z.number().int().min(0).max(4).optional(),
  teacherKey: z.string().max(200).optional(),
  settings: settings.optional(),
  answer: z.array(z.number().int()).max(12).optional(),
  message: z.string().trim().min(1).max(300).optional(),
  playerId: z.string().max(40).optional(),
  round: z.number().int().optional(),
  turn: z.number().int().optional(),
  arenaId:z.number().int().min(1).max(8).optional(),
  allArenas:z.boolean().optional(),
  includeBank:z.boolean().optional(),
  question:questionSchema.optional(),
  questionId:z.string().max(60).optional(),
  curriculum:curriculumSchema.optional(),
  topics:z.array(topicSchema).min(1).max(5).optional(),
  bank:z.unknown().optional(),
  position: z.number().int().min(0).max(30).optional(),
  route: z.number().int().min(0).max(2).optional(),
  topic: z.enum(["fundamentos", "encapsulamento", "construtores", "relacoes", "heranca"]).optional(),
});
function response(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
function secret(req: NextRequest, hasAccount=false) {
  const t = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if(!t&&hasAccount)return "";
  if (!t || !/^[a-f0-9]{64}$/.test(t))
    throw new engine.GameError("Entre na sala para continuar.", 401);
  return t;
}
function fail(e: unknown) {
  if (e instanceof engine.GameError)
    return response({ error: e.message }, e.status);
  if (e instanceof z.ZodError)
    return response(
      { error: e.issues[0]?.message || "Confira os campos." },
      400,
    );
  console.error("game_request_failed", e instanceof Error ? e.name : "unknown");
  return response(
    { error: "Não foi possível completar a ação. Tente novamente." },
    500,
  );
}
export async function GET(req: NextRequest) {
  try {
    const teacher=await teacherBySession(req.cookies.get(TEACHER_COOKIE)?.value);
    const code = req.nextUrl.searchParams.get("code") ?? "",
      t = secret(req,!!teacher);
    return response(
      await store.withRoom(code, (r) => {
        engine.identity(r, t,teacher?.id);
        engine.tick(r);
        return engine.view(r,t,req.nextUrl.searchParams.has("arena")?Number(req.nextUrl.searchParams.get("arena")):undefined,req.nextUrl.searchParams.get("bank")==="1",teacher?.id,requestLocale(req.headers.get("accept-language")));
      }),
    );
  } catch (e) {
    return fail(e);
  }
}
export async function POST(req: NextRequest) {
  try {
    validateOrigin(req.headers.get("origin"), req.url, req.headers.get("host"));
    const raw = await req.text();
    if (raw.length > 1_000_000)
      throw new engine.GameError("Requisição muito grande.", 413);
    let json;
    try {
      json = JSON.parse(raw);
    } catch {
      throw new engine.GameError("JSON inválido.");
    }
    const b = input.parse(json);
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
    if (b.action === "create") {
      await store.rateLimit("create:" + engine.hash(ip), 20, 3600_000);
      validateTeacherKey(b.teacherKey ?? "");
      if (!b.name || !b.settings)
        throw new engine.GameError("Informe nome e configurações.");
      const t = engine.token(),
        r = engine.createRoom(b.name, b.settings, t);
      try { configureQuestionSelection(r); } catch (e) { throw new engine.GameError((e as Error).message); }
      await store.create(r);
      return response({ token: t, code: r.code, view: engine.view(r, t,undefined,false,undefined,requestLocale(req.headers.get("accept-language"))) }, 201);
    }
    if (b.action === "join") {
      await store.rateLimit("join:" + engine.hash(ip), 80, 60000);
      if (!b.name || b.mascot === undefined || !b.code)
        throw new engine.GameError("Informe seu nome, personagem e código.");
      const t = engine.token();
      const v = await store.withRoom(b.code, (r) => {
        engine.tick(r);
        engine.joinRoom(r, b.name!, b.mascot!, t);
        return engine.view(r,t,undefined,false,undefined,requestLocale(req.headers.get("accept-language")));
      });
      return response({ token: t, code: b.code, view: v }, 201);
    }
    const teacher=await teacherBySession(req.cookies.get(TEACHER_COOKIE)?.value);
    const t = secret(req,!!teacher);
    await store.rateLimit("action:" + engine.hash(t || "teacher:"+teacher!.id), 100, 60000);
    if (!b.code) throw new engine.GameError("Código obrigatório.");
    const v = await store.withRoom(b.code, async (r,client) => {
      const id = engine.identity(r, t,teacher?.id);
      engine.tick(r);
      if (["roll","return","place","draw","answer"].includes(b.action)){
        // A late request must not roll back the timeout it just processed.
        // No player action has mutated the room at this point.
        try {
          if(!id.player)throw new engine.GameError("Entre como explorador para jogar.",403);
          const arena=engine.assertTurn(r,id.player);
          if(b.round!==arena.round||b.turn!==arena.turnSerial)throw new engine.GameError("O turno mudou. Atualize sua tela.",409);
          if(b.arenaId!==undefined&&b.arenaId!==id.player.arenaId)throw new engine.GameError("Esta ação pertence a outra arena.",403);
        } catch (e) {
          if (!(e instanceof engine.GameError)) throw e;
          return {error:e.message,status:e.status,view:engine.view(r,t,undefined,false,teacher?.id,requestLocale(req.headers.get("accept-language")))};
        }
      }
      if (b.action === "chat") {
        if (!b.message) throw new engine.GameError("Digite uma mensagem.");
        engine.chat(r,id.player,b.message,id.isHost?b.arenaId:undefined);
      } else if (
        ["start", "next", "finish", "mute", "kick", "skip", "question-save", "question-delete", "curriculum-save", "bank-import"].includes(b.action)
      ) {
        if (!id.isHost)
          throw new engine.GameError(
            "Somente o professor pode fazer isso.",
            403,
          );
        if(b.action==="question-save"){
          if(!b.question)throw new engine.GameError("Informe a questão.");saveQuestion(r,b.question);
        }else if(b.action==="question-delete"){
          if(!b.questionId)throw new engine.GameError("Escolha a questão.");deleteQuestion(r,b.questionId);
        }else if(b.action==="curriculum-save"){
          if(!b.curriculum||!b.topics)throw new engine.GameError("Informe os conteúdos.");updateCurriculum(r,b.curriculum,b.topics);
        }else if(b.action==="bank-import")importBank(r,b.bank);
        else engine.hostAction(r,b.action,b.playerId,b.allArenas?undefined:b.arenaId);
      } else {
        if (!id.player)
          throw new engine.GameError(
            "O professor acompanha a partida; entre em outra janela para jogar.",
          );
        if (b.action === "roll") engine.roll(r, id.player);
        if (b.action === "return") {
          if (!b.topic) throw new engine.GameError("Escolha a estação de retorno.");
          engine.returnToStation(r, id.player, b.topic);
        }
        if (b.action === "draw") engine.draw(r, id.player);
        if (b.action === "place") {
          if (b.position === undefined || b.route === undefined) throw new engine.GameError("Informe a casa de destino.");
          engine.place(r, id.player, b.position, b.route);
        }
        if (b.action === "answer") {
          if (!b.answer) throw new engine.GameError("Responda ao desafio.");
          engine.answer(r, id.player, b.answer);
        }
      }
      const bankChanged=["question-save","question-delete","curriculum-save","bank-import"].includes(b.action);
      if(bankChanged&&r.teacherId)await persistRoomBank(r,r.teacherId,client);
      return engine.view(r,t,id.isHost?b.arenaId:undefined,b.includeBank||bankChanged,teacher?.id,requestLocale(req.headers.get("accept-language")));
    });
    if ("error" in v) return response({error:v.error,view:v.view},v.status);
    return response(v);
  } catch (e) {
    return fail(e);
  }
}
