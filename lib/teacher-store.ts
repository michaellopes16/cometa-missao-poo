import { promises as fs } from 'node:fs';
import path from 'node:path';
import { PoolClient } from 'pg';
import { local,pool } from './store';
import { GameError,hash,token,createRoom } from './engine';
import { Teacher,Subject,TeacherView } from './teacher-types';
import { Room,TOPICS } from './types';
import { DEFAULT_CURRICULUM } from './curriculum';
import { CHALLENGES } from './challenges';
import { withKnownTranslations } from './i18n/questions';
import { WEB_CURRICULUM,WEB_CHALLENGES } from './web-challenges';
import { validSession } from './teacher-auth';
import { expandPooQuestions,POO_EXPANSION_VERSION } from './poo-expansion';
import { reviseDefaultQuestions } from './question-revisions';
const file=path.join(process.cwd(),'.data','teachers.json');
let pending:Promise<unknown>=Promise.resolve();
async function lock<T>(fn:()=>Promise<T>){const next=pending.catch(()=>{}).then(fn);pending=next.catch(()=>{});return next;}
async function readAll():Promise<Teacher[]>{try{return JSON.parse(await fs.readFile(file,'utf8'));}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return [];throw e;}}
async function writeAll(accounts:Teacher[]){await fs.mkdir(path.dirname(file),{recursive:true});await fs.writeFile(file+'.tmp',JSON.stringify(accounts),{mode:0o600});await fs.rename(file+'.tmp',file);}
export function newSubject(name:string,seed:'poo'|'web'|'empty'='empty'):Subject{return{pooExpansionVersion:seed==='poo'?POO_EXPANSION_VERSION:undefined,id:token().slice(0,24),name,curriculum:structuredClone(seed==='web'?WEB_CURRICULUM:DEFAULT_CURRICULUM),topics:Object.keys(TOPICS) as Subject['topics'],questions:structuredClone((seed==='poo'?CHALLENGES:seed==='web'?WEB_CHALLENGES:[]).map(withKnownTranslations)),revision:1,updatedAt:Date.now()};}
export async function createTeacher(t:Teacher){
 if(local())return lock(async()=>{const accounts=await readAll();if(accounts.some(a=>a.email===t.email))throw new GameError('Este e-mail já tem uma conta. Entre ou use a recuperação de acesso.',409);accounts.push(t);await writeAll(accounts);});
 try{await(await pool()).query('INSERT INTO cometa_teachers(id,email,state) VALUES($1,$2,$3)',[t.id,t.email,JSON.stringify(t)]);}catch(e){if((e as {code?:string}).code==='23505')throw new GameError('Este e-mail já tem uma conta. Entre ou use a recuperação de acesso.',409);throw e;}
}
export async function teacherByEmail(email:string){if(local())return(await readAll()).find(t=>t.email===email);const r=await(await pool()).query('SELECT state FROM cometa_teachers WHERE email=$1',[email]);return r.rows[0]?.state as Teacher|undefined;}
export async function teacherBySession(secret?:string){if(!secret||!/^[a-f0-9]{64}$/.test(secret))return undefined;
 let t:Teacher|undefined;
 if(local())t=(await readAll()).find(t=>validSession(t,secret));else{const r=await(await pool()).query("SELECT state FROM cometa_teachers WHERE state->'sessions' @> $1::jsonb",[JSON.stringify([{hash:hash(secret)}])]);t=r.rows[0]?.state;}
 return t&&validSession(t,secret)?t:undefined;
}
export async function withTeacher<T>(id:string,fn:(t:Teacher,client?:PoolClient)=>T|Promise<T>,client?:PoolClient):Promise<T>{
 if(local())return lock(async()=>{const accounts=await readAll(),t=accounts.find(t=>t.id===id);if(!t)throw new GameError('Conta não encontrada.',404);const result=await fn(t);await writeAll(accounts);return result;});
 const c=client??await(await pool()).connect();
 try{if(!client)await c.query('BEGIN');const r=await c.query('SELECT state FROM cometa_teachers WHERE id=$1 FOR UPDATE',[id]);if(!r.rows.length)throw new GameError('Conta não encontrada.',404);const t=r.rows[0].state as Teacher,result=await fn(t,c);await c.query('UPDATE cometa_teachers SET state=$2 WHERE id=$1',[id,JSON.stringify(t)]);if(!client)await c.query('COMMIT');return result;}catch(e){if(!client)await c.query('ROLLBACK');throw e;}finally{if(!client)c.release();}
}
export function getSubject(t:Teacher,id:string){const s=t.subjects.find(s=>s.id===id);if(!s)throw new GameError('Disciplina não encontrada nesta conta.',404);const revised=reviseDefaultQuestions(s.questions);const expanded=s.pooExpansionVersion===POO_EXPANSION_VERSION?revised:expandPooQuestions(revised,s.curriculum);if(expanded!==s.questions){s.questions=expanded;s.revision++;s.updatedAt=Date.now();}if(expanded!==revised)s.pooExpansionVersion=POO_EXPANSION_VERSION;return s;}
export async function persistRoomBank(r:Room,teacherId:string,client?:PoolClient){
 return withTeacher(teacherId,t=>{const id='room_'+r.code;let s=t.subjects.find(s=>s.id===id);if(!s){if(t.subjects.length>=50)throw new GameError('Limite de 50 bancos atingido. Os bancos já salvos continuam disponíveis.',409);s={id,name:`${r.curriculum.subject} · ${r.name}`,curriculum:r.curriculum,topics:r.settings.topics,questions:r.questions,revision:0,updatedAt:0,roomCode:r.code};t.subjects.push(s);}s.curriculum=structuredClone(r.curriculum);s.topics=[...r.settings.topics];s.questions=structuredClone(r.questions);s.revision++;s.updatedAt=Date.now();},client);
}
export async function teacherView(t:Teacher,subjectId?:string,client?:PoolClient):Promise<TeacherView>{
 t.subjects.forEach(s=>getSubject(t,s.id));
 let rooms:Room[]=[];
 if(local()){try{const names=await fs.readdir(path.dirname(file));for(const name of names.filter(n=>/^[A-F0-9]{8}\.json$/.test(n))){const r:Room=JSON.parse(await fs.readFile(path.join(path.dirname(file),name),'utf8'));if(r.teacherId===t.id&&r.expires>Date.now())rooms.push(r);}}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e;}}
 else rooms=(await(client??await pool()).query("SELECT state FROM cometa_rooms WHERE state->>'teacherId'=$1 AND expires_at>now() ORDER BY expires_at DESC",[t.id])).rows.map(r=>r.state);
 return {teacher:{id:t.id,name:t.name,email:t.email},subjects:t.subjects.map(({questions,...s})=>({...s,questionCount:questions.length})),subject:subjectId?{...getSubject(t,subjectId),questions:getSubject(t,subjectId).questions.map(withKnownTranslations)}:undefined,rooms:rooms.map(r=>({code:r.code,name:r.name,phase:r.phase,players:r.players.filter(p=>!p.kicked).length,arenas:r.arenas?.length??Math.ceil(r.players.length/5),expires:r.expires,subject:r.curriculum.subject}))};
}
