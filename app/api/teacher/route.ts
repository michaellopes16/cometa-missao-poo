import { NextRequest,NextResponse } from 'next/server';
import { z } from 'zod';
import * as accounts from '@/lib/teacher-store';
import * as store from '@/lib/store';
import { GameError,token,hash,identity,createRoom } from '@/lib/engine';
import { validateOrigin,validateTeacherKey } from '@/lib/config';
import { addSession,passwordHash,verifyPassword,TEACHER_COOKIE,SESSION_SECONDS,validSession } from '@/lib/teacher-auth';
import { Teacher } from '@/lib/teacher-types';
import { saveQuestion,deleteQuestion,updateCurriculum,importBank } from '@/lib/question-bank';
import { configureQuestionSelection } from '@/lib/question-subjects';
import { settingsSchema } from '@/lib/game-settings';
export const runtime='nodejs';
export const maxDuration=30;
export const dynamic='force-dynamic';
const emailSchema=z.string().trim().email().max(254).transform(v=>v.toLowerCase());
const input=z.object({action:z.enum(['register','login','logout','recover','subject-create','subject-copy','subject-rename','create-room','claim-room','question-save','question-delete','curriculum-save','bank-import']),email:emailSchema.optional(),password:z.string().min(10,'Use uma senha com pelo menos 10 caracteres.').max(128).optional(),name:z.string().trim().min(2).max(80).optional(),teacherKey:z.string().max(200).optional(),recoveryCode:z.string().max(100).optional(),subjectId:z.string().regex(/^[a-zA-Z0-9_]{1,40}$/).optional(),revision:z.number().int().min(1).optional(),seed:z.enum(['poo','web','empty']).optional(),settings:settingsSchema.optional(),code:z.string().regex(/^[A-F0-9]{8}$/).optional(),question:z.unknown().optional(),questionId:z.string().max(60).optional(),curriculum:z.unknown().optional(),topics:z.array(z.enum(['fundamentos','encapsulamento','construtores','relacoes','heranca'])).optional(),bank:z.unknown().optional()});
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}});
function setCookie(response:NextResponse,req:NextRequest,secret:string,maxAge=SESSION_SECONDS){response.cookies.set(TEACHER_COOKIE,secret,{httpOnly:true,secure:!!process.env.VERCEL||req.nextUrl.protocol==='https:',sameSite:'lax',path:'/',maxAge});return response;}
function fail(e:unknown){if(e instanceof GameError)return json({error:e.message},e.status);if(e instanceof z.ZodError)return json({error:e.issues[0]?.message||'Confira os campos.'},400);console.error('teacher_request_failed',e instanceof Error?e.name:'unknown');return json({error:'Não foi possível salvar. Tente novamente.'},500);}
async function signedIn(req:NextRequest){const secret=req.cookies.get(TEACHER_COOKIE)?.value,teacher=await accounts.teacherBySession(secret);if(!teacher||!secret)throw new GameError('Entre na sua conta de professor.',401);return{teacher,secret};}
export async function GET(req:NextRequest){try{const{teacher,secret}=await signedIn(req);return json(await accounts.withTeacher(teacher.id,(t,c)=>{if(!validSession(t,secret))throw new GameError('Entre na sua conta de professor.',401);return accounts.teacherView(t,req.nextUrl.searchParams.get('subject')??undefined,c);}));}catch(e){return fail(e);}}
export async function POST(req:NextRequest){try{
 validateOrigin(req.headers.get('origin'),req.url,req.headers.get('host'));
 const raw=await req.text();if(raw.length>1_000_000)throw new GameError('Use um banco de até 1 MB.',413);
 let parsed;try{parsed=JSON.parse(raw);}catch{throw new GameError('JSON inválido.');}const b=input.parse(parsed);
 const ip=hash(req.headers.get('x-forwarded-for')?.split(',')[0].trim()??'local');
 if(['register','login','recover'].includes(b.action)){
  await store.rateLimit('teacher-auth:'+ip,30,15*60000);
  if(!b.email||!b.password)throw new GameError('Informe e-mail e senha.');
  await store.rateLimit('teacher-email:'+hash(b.email),12,15*60000);
  if(b.action==='register'){
   validateTeacherKey(b.teacherKey??'');if(!b.name)throw new GameError('Informe seu nome.');
   const recoveryCode=token(),teacher:Teacher={id:token().slice(0,24),email:b.email,name:b.name,passwordHash:await passwordHash(b.password),recoveryHash:hash(recoveryCode),sessions:[],subjects:[accounts.newSubject('Programação orientada a objetos','poo'),accounts.newSubject('Programação Web','web')],createdAt:Date.now()};
   const secret=addSession(teacher);await accounts.createTeacher(teacher);return setCookie(json({...await accounts.teacherView(teacher),recoveryCode},201),req,secret);
  }
  const found=await accounts.teacherByEmail(b.email);
  if(b.action==='login'){
   const encoded=found?.passwordHash??'scrypt:'+('0'.repeat(32))+':'+('0'.repeat(128));
   if(!await verifyPassword(b.password,encoded)||!found)throw new GameError('E-mail ou senha incorretos.',401);
   const result=await accounts.withTeacher(found.id,async(t,c)=>{if(!await verifyPassword(b.password!,t.passwordHash))throw new GameError('E-mail ou senha incorretos.',401);return {secret:addSession(t),view:await accounts.teacherView(t,undefined,c)};});return setCookie(json(result.view),req,result.secret);
  }
  if(!found||!b.recoveryCode||hash(b.recoveryCode.trim())!==found.recoveryHash)throw new GameError('E-mail ou código de recuperação incorretos.',401);
  const result=await accounts.withTeacher(found.id,async(t,c)=>{if(hash(b.recoveryCode!.trim())!==t.recoveryHash)throw new GameError('Código de recuperação já utilizado.',401);const recoveryCode=token();t.passwordHash=await passwordHash(b.password!);t.recoveryHash=hash(recoveryCode);t.sessions=[];return{secret:addSession(t),view:await accounts.teacherView(t,undefined,c),recoveryCode};});return setCookie(json({...result.view,recoveryCode:result.recoveryCode}),req,result.secret);
 }
 const{teacher,secret}=await signedIn(req);await store.rateLimit('teacher-action:'+hash(secret),100,60000);
 if(b.action==='logout'){await accounts.withTeacher(teacher.id,t=>{t.sessions=t.sessions.filter(s=>s.hash!==hash(secret));});return setCookie(json({loggedOut:true}),req,'',0);}
 if(b.action==='claim-room'){
  if(!b.code)throw new GameError('Informe a sala.');const bearer=req.headers.get('authorization')?.replace(/^Bearer /,'')??'';
  await store.withRoom(b.code,async(r,c)=>{if(r.expires<=Date.now())throw new GameError("Esta sala expirou após 24 horas.",410);if(r.teacherId&&r.teacherId!==teacher.id)throw new GameError('Esta sala pertence a outra conta.',403);if(!r.teacherId&&!identity(r,bearer).isHost)throw new GameError('Use a sessão do dono desta sala.',403);r.teacherId=teacher.id;await accounts.persistRoomBank(r,teacher.id,c);});
  const fresh=await accounts.teacherBySession(secret);return json(await accounts.teacherView(fresh!,'room_'+b.code));
 }
 if(b.action==='create-room'){
  if(!b.name||!b.settings||!b.subjectId)throw new GameError('Escolha a disciplina e o nome da turma.');if(b.name.length>32)throw new GameError('Use até 32 caracteres para o nome da turma.');
  const subject=accounts.getSubject(teacher,b.subjectId);if(!b.settings.questionSubjects&&subject.topics.some(t=>!subject.questions.some(q=>q.topic===t&&q.enabled!==false)))throw new GameError('Adicione uma questão ativa para cada conteúdo da disciplina antes de criar uma sala.');
  const r=createRoom(b.name,{...b.settings,topics:[...subject.topics]},token());r.teacherId=teacher.id;r.sourceSubjectId=subject.id;r.questions=structuredClone(subject.questions);r.curriculum=structuredClone(subject.curriculum);try{configureQuestionSelection(r);}catch(e){throw new GameError((e as Error).message);}await store.create(r);return json({code:r.code},201);
 }
 const data=await accounts.withTeacher(teacher.id,async(t,c)=>{
  if(!validSession(t,secret))throw new GameError('Sua sessão terminou. Entre novamente.',401);
  if(b.action==='subject-create'){if(t.subjects.length>=50)throw new GameError('Sua conta comporta até 50 disciplinas.');if(!b.name)throw new GameError('Informe o nome da disciplina.');const s=accounts.newSubject(b.name,b.seed??'empty');if(!b.seed||b.seed==='empty')s.curriculum.subject=b.name;t.subjects.push(s);return accounts.teacherView(t,s.id,c);}
  if(!b.subjectId)throw new GameError('Escolha a disciplina.');const s=accounts.getSubject(t,b.subjectId);
  if(b.action==='subject-copy'){if(t.subjects.length>=50)throw new GameError('Sua conta comporta até 50 disciplinas.');const copy={...structuredClone(s),id:token().slice(0,24),name:b.name??s.name.slice(0,72)+' · cópia',revision:1,updatedAt:Date.now(),roomCode:undefined};t.subjects.push(copy);return accounts.teacherView(t,copy.id,c);}
  if(b.revision!==s.revision)throw new GameError('Esta disciplina mudou em outra aba. Atualize o banco antes de salvar novamente.',409);
  if(b.action==='subject-rename'){if(!b.name)throw new GameError('Informe o nome.');s.name=b.name;}
  else{
   const bankRoom=createRoom(s.name,{topics:s.topics,roundSeconds:120,maxRounds:20,winMin:1,winMax:3,loseMin:0,loseMax:1,capacity:40},token());bankRoom.curriculum=s.curriculum;bankRoom.questions=s.questions;
   if(b.action==='question-save')saveQuestion(bankRoom,b.question);
   if(b.action==='question-delete'){if(!b.questionId)throw new GameError('Escolha a questão.');deleteQuestion(bankRoom,b.questionId);}
   if(b.action==='curriculum-save'){if(!b.topics)throw new GameError('Escolha os conteúdos.');updateCurriculum(bankRoom,b.curriculum,b.topics);}
   if(b.action==='bank-import')importBank(bankRoom,b.bank);
   s.curriculum=bankRoom.curriculum;s.questions=bankRoom.questions;s.topics=bankRoom.settings.topics;
  }
  s.revision++;s.updatedAt=Date.now();return accounts.teacherView(t,s.id,c);
 });return json(data);
}catch(e){return fail(e);}}
