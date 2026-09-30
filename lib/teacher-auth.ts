import { randomBytes,scrypt,timingSafeEqual } from 'node:crypto';
import { hash } from './engine';
import { Teacher } from './teacher-types';
const derive=(password:string,salt:string)=>new Promise<Buffer>((resolve,reject)=>scrypt(password,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024},(error,key)=>error?reject(error):resolve(key)));
export const TEACHER_COOKIE='cometa_teacher';
export const SESSION_SECONDS=30*24*3600;
export async function passwordHash(password:string){const salt=randomBytes(16).toString('hex'),key=await derive(password,salt);return `scrypt:${salt}:${key.toString('hex')}`;}
export async function verifyPassword(password:string,encoded:string){const parts=encoded.split(':');if(parts.length!==3||parts[0]!=='scrypt'||!/^[a-f0-9]{32}$/.test(parts[1])||!/^[a-f0-9]{128}$/.test(parts[2]))return false;const key=await derive(password,parts[1]);return timingSafeEqual(key,Buffer.from(parts[2],'hex'));}
export function addSession(teacher:Teacher){const secret=randomBytes(32).toString('hex');teacher.sessions=teacher.sessions.filter(s=>s.expires>Date.now()).slice(-19);teacher.sessions.push({hash:hash(secret),expires:Date.now()+SESSION_SECONDS*1000});return secret;}
export function validSession(teacher:Teacher,secret:string){return /^[a-f0-9]{64}$/.test(secret)&&teacher.sessions.some(s=>s.hash===hash(secret)&&s.expires>Date.now());}
