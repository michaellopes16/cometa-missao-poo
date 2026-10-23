import { z } from "zod";
import { randomBytes } from "node:crypto";
import { Challenge, Curriculum, Room, Topic } from "./types";
import { GameError } from "./engine";
import { selectedQuestions } from "./question-subjects";
import { withKnownTranslations } from "./i18n/questions";
export const topicSchema=z.enum(["fundamentos","encapsulamento","construtores","relacoes","heranca"]);
const translationSchema=z.object({title:z.string().trim().min(2).max(120),prompt:z.string().trim().min(5).max(2000),options:z.array(z.string().min(1).max(600).refine(v=>v.trim().length>0,"Preencha todas as opções.")).min(2).max(12),labels:z.array(z.string().trim().min(1).max(300)).min(2).max(12).optional(),explanation:z.string().trim().min(5).max(2000)});
export const questionSchema=z.object({
 id:z.string().regex(/^[a-zA-Z0-9_-]+$/).max(60).optional(),
 subjects:z.array(z.string().trim().min(1).max(64)).min(1).max(12).transform(a=>[...new Set(a)]).optional(),
 topic:topicSchema,kind:z.enum(["quiz","order","match","debug"]),
 title:z.string().trim().min(2).max(120),prompt:z.string().trim().min(5).max(2000),
 code:z.string().max(4000).optional(),options:z.array(z.string().min(1).max(600).refine(v=>v.trim().length>0,"Preencha todas as opções.")).min(2).max(12),
 labels:z.array(z.string().trim().min(1).max(300)).min(2).max(12).optional(),
 answer:z.array(z.number().int().min(0)).min(1).max(12),
 explanation:z.string().trim().min(5).max(2000),enabled:z.boolean().default(true),
 language:z.enum(['pt','en','es','it']).default('pt'),
 translations:z.object({pt:translationSchema.optional(),en:translationSchema.optional(),es:translationSchema.optional(),it:translationSchema.optional()}).optional(),
}).superRefine((q,ctx)=>{
 if((q.kind==="quiz"||q.kind==="debug")&&q.options.length!==4)ctx.addIssue({code:"custom",path:["options"],message:"Questões de escolha única precisam de exatamente quatro alternativas."});
 const n=q.kind==="order"?q.options.length:q.kind==="match"?q.labels?.length:1;
 if(!n||q.answer.length!==n||q.answer.some(i=>i>=q.options.length)||((q.kind==="order"||q.kind==="match")&&new Set(q.answer).size!==q.answer.length))ctx.addIssue({code:"custom",message:"Confira o gabarito: marque uma resposta; ordenação e associação precisam de uma escolha distinta por item."});
 if(new Set(q.options).size!==q.options.length)ctx.addIssue({code:"custom",message:"As opções precisam ser diferentes entre si."});
 for(const translated of Object.values(q.translations??{}))if(translated&&(translated.options.length!==q.options.length||new Set(translated.options).size!==translated.options.length||(q.kind==='match'&&translated.labels?.length!==q.labels?.length)))ctx.addIssue({code:'custom',message:'Uma tradução precisa manter a quantidade e a ordem das opções e dos itens do original.'});
});
const contentSchema=z.object({name:z.string().trim().min(2).max(64),station:z.string().trim().min(2).max(64),badge:z.string().trim().min(2).max(64)});
export const curriculumSchema=z.object({subject:z.string().trim().min(2).max(100),topics:z.object({fundamentos:contentSchema,encapsulamento:contentSchema,construtores:contentSchema,relacoes:contentSchema,heranca:contentSchema})});
export function validateCoverage(r:Room,questions:Challenge[]){
 if(r.arenas.some(a=>a.phase==="playing"||a.phase==="review")){
  const eligible=selectedQuestions({...r,questions});
  const missing=r.settings.topics.filter(t=>!eligible.some(q=>q.topic===t));
  if(missing.length)throw new GameError("Mantenha ao menos uma questão ativa de cada conteúdo enquanto houver arenas jogando.");
 }
}
export function saveQuestion(r:Room,raw:unknown){
 const q=questionSchema.parse(raw),id=q.id??"q_"+randomBytes(8).toString("hex"),next:Challenge={...q,id};
 if(q.id&&!r.questions.some(q=>q.id===id))throw new GameError("Questão não encontrada.",404);
 const previous=r.questions.find(existing=>existing.id===id);
 if(previous&&JSON.stringify([previous.language??'pt',previous.title,previous.prompt,previous.code,previous.options,previous.labels,previous.explanation])!==JSON.stringify([next.language??'pt',next.title,next.prompt,next.code,next.options,next.labels,next.explanation])){
  const oldVersions=withKnownTranslations(previous).translations;
  next.translations=Object.fromEntries(Object.entries(next.translations??{}).filter(([locale,version])=>JSON.stringify(version)!==JSON.stringify(oldVersions?.[locale as keyof typeof oldVersions])));
 }
 const questions=q.id?r.questions.map(q=>q.id===id?next:q):[...r.questions,next];
 if(questions.length>250)throw new GameError("O banco comporta até 250 questões.");
 validateCoverage(r,questions);r.questions=questions;
}
export function deleteQuestion(r:Room,id:string){
 if(!r.questions.some(q=>q.id===id))throw new GameError("Questão não encontrada.",404);
 const questions=r.questions.filter(q=>q.id!==id);validateCoverage(r,questions);r.questions=questions;
}
export function updateCurriculum(r:Room,raw:unknown,topics:Topic[]){
 if(r.arenas.some(a=>a.phase!=="lobby"))throw new GameError("Adapte os conteúdos antes de iniciar as arenas. As questões continuam editáveis durante a partida.");
 const curriculum=curriculumSchema.parse(raw);
 const enabled=z.array(topicSchema).min(1).max(5).parse(topics);
 r.curriculum=curriculum;r.settings.topics=[...new Set(enabled)];
}
export function importBank(r:Room,raw:unknown){
 const input=z.object({curriculum:curriculumSchema,topics:z.array(topicSchema).min(1).max(5),questions:z.array(questionSchema).max(250)}).parse(raw);
 if(r.arenas.some(a=>a.phase!=="lobby"))throw new GameError("Importe o banco antes de iniciar as arenas.");
 const questions=input.questions.map(q=>({...q,id:q.id??"q_"+randomBytes(8).toString("hex")}));
 if(new Set(questions.map(q=>q.id)).size!==questions.length)throw new GameError("O arquivo tem identificadores de questões repetidos.");
 r.curriculum=input.curriculum as Curriculum;r.settings.topics=[...new Set(input.topics)];r.questions=questions;
}
