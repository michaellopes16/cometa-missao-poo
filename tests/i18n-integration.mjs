import assert from 'node:assert/strict';
const base=process.env.TEST_BASE_URL||'http://localhost:3000';
const key=process.env.TEST_TEACHER_KEY||process.env.TEACHER_KEY||'';
async function request(body,token='',locale='pt',code=''){
 if(body&&['roll','return','place','draw','answer'].includes(body.action)){const current=await request(null,token,locale,body.code);body={...body,round:current.round,turn:current.turn.serial,arenaId:current.arenaId};}
 const r=await fetch(base+'/api/game'+(body?'':'?code='+code),{method:body?'POST':'GET',headers:{'Accept-Language':locale,...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const data=await r.json();assert(r.ok,data.error);return data;
}
const settings={topics:['fundamentos'],roundSeconds:300,maxRounds:20,winMin:1,winMax:1,loseMin:2,loseMax:2,capacity:40};
const q={id:'qa_languages',topic:'fundamentos',kind:'quiz',language:'pt',title:'Soma de números',prompt:'Quanto é dois mais dois?',options:['4','5','6','7'],answer:[0],explanation:'PRIVATE_PT_EXPLANATION',translations:{
 en:{title:'Adding numbers',prompt:'What is two plus two?',options:['four','five','six','seven'],explanation:'PRIVATE_EN_EXPLANATION'},
 es:{title:'Sumar números',prompt:'¿Cuánto es dos más dos?',options:['cuatro','cinco','seis','siete'],explanation:'PRIVATE_ES_EXPLANATION'},
 it:{title:'Somma di numeri',prompt:'Quanto fa due più due?',options:['quattro','cinque','sei','sette'],explanation:'PRIVATE_IT_EXPLANATION'}
}};
let checked=false;
for(let attempt=0;attempt<8&&!checked;attempt++){
 const host=await request({action:'create',name:'QA · Idiomas',teacherKey:key,settings});const code=host.code;
 const initial=await request(null,host.token,'pt',code);
 await request({action:'bank-import',code,bank:{curriculum:initial.curriculum,topics:settings.topics,questions:[q]}},host.token);
 const student=await request({action:'join',code,name:'Aluno multilíngue QA',mascot:0});
 await request({action:'start',code,allArenas:true},host.token);
 let g=await request({action:'roll',code},student.token,'it');
 while(g.me.pendingMove){const m=g.me.pendingMove;g=await request({action:'place',code,position:m.position,route:m.route},student.token,'it');}
 if(g.me.phase!=='deck'){await request({action:'finish',code,allArenas:true},host.token);continue;}
 g=await request({action:'draw',code},student.token,'it');assert.equal(g.challenge.title,q.translations.it.title);
 const position=g.me.position,turn=g.turn.serial;
 for(const locale of ['pt','en','es','it']){
  const next=await request(null,student.token,locale,code);assert.equal(next.challenge.contentLocale,locale);assert.equal(next.challenge.prompt,locale==='pt'?q.prompt:q.translations[locale].prompt);assert.equal(next.me.position,position);assert.equal(next.turn.serial,turn);assert(!JSON.stringify(next).includes('PRIVATE_'));assert(!('answer' in next.challenge));assert(!('translations' in next.challenge));
 }
 const wrong=g.challenge.options.indexOf('cinque');assert(wrong>=0);
 const answered=await request({action:'answer',code,answer:[wrong]},student.token,'en');assert.equal(answered.feedback.correct,false);assert.equal(answered.feedback.explanation,'PRIVATE_EN_EXPLANATION');assert.deepEqual(answered.feedback.answer,['four']);
 for(const locale of ['es','it']){const next=await request(null,student.token,locale,code);assert.equal(next.feedback.explanation,`PRIVATE_${locale.toUpperCase()}_EXPLANATION`);assert.equal(next.feedback.movement.to,answered.feedback.movement.to);}
 await request({action:'finish',code,allArenas:true},host.token);checked=true;
}
assert(checked,'Nenhuma carta atribuída no teste de idiomas');
console.log('PASS: API em quatro idiomas; mesma carta, posição e turno; gabarito oculto; feedback traduzido após a tentativa.');
const seeded=await request({action:'create',name:'QA · Banco traduzido',teacherKey:key,settings});
const bankResponse=await fetch(base+'/api/game?code='+seeded.code+'&bank=1',{headers:{Authorization:'Bearer '+seeded.token,'Accept-Language':'it'}});assert(bankResponse.ok);
const bankView=await bankResponse.json();assert.equal(bankView.questions.length,126);
for(const question of bankView.questions)for(const locale of ['en','es','it']){assert(question.translations?.[locale]?.prompt);assert(question.translations[locale].explanation);assert.equal(question.translations[locale].options.length,question.options.length);}
await request({action:'finish',code:seeded.code,allArenas:true},seeded.token);
console.log('PASS: banco legado de 126 questões recebe três versões completas na visão autorizada do professor.');
