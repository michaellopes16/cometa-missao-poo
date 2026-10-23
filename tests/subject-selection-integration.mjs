import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
const base=process.env.TEST_BASE_URL||'http://localhost:3000',key=process.env.TEST_TEACHER_KEY||process.env.TEACHER_KEY||'';
async function post(path,body,token='',cookie=''){const r=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)});return{status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};}
async function read(code,token='',cookie=''){const r=await fetch(base+'/api/game?code='+code+'&bank=1',{headers:{...(token?{Authorization:'Bearer '+token}:{}),...(cookie?{Cookie:cookie}:{})}});assert.equal(r.status,200);return r.json();}
const settings={topics:['fundamentos','encapsulamento','construtores','relacoes','heranca'],roundSeconds:300,maxRounds:20,winMin:1,winMax:1,loseMin:0,loseMax:0,capacity:5};
const invalid=await post('/api/game',{action:'create',name:'QA assunto inválido',teacherKey:key,settings:{...settings,questionSubjects:['Não existe']}});assert.equal(invalid.status,400);
const legacy=await post('/api/game',{action:'create',name:'QA final e static',teacherKey:key,settings:{...settings,questionSubjects:['Modificador final','Membros static']}});assert.equal(legacy.status,201,legacy.data.error);assert.deepEqual(legacy.data.view.settings.topics,['fundamentos']);assert.equal(legacy.data.view.questionCount,20);
const suffix=randomBytes(8).toString('hex');const account=await post('/api/teacher',{action:'register',name:'Professor QA assuntos',email:'subjects-'+suffix+'@example.invalid',password:randomBytes(24).toString('hex'),teacherKey:key});assert.equal(account.status,201,account.data.error);const cookie=account.cookie;
const subject=account.data.subjects.find(s=>s.questionCount===126);assert(subject);
const room=await post('/api/teacher',{action:'create-room',subjectId:subject.id,name:'QA apenas interfaces',settings:{...settings,questionSubjects:['Interfaces']}},'',cookie);assert.equal(room.status,201,room.data.error);const code=room.data.code;
const host=await read(code,'',cookie);assert.deepEqual(host.settings.topics,['heranca']);assert.equal(host.questionCount,10);assert.equal(host.questions.length,126);
const student=await post('/api/game',{action:'join',code,name:'QA interface',mascot:0});assert.equal(student.status,201);
let r=await post('/api/game',{action:'start',code,allArenas:true},'',cookie);assert.equal(r.status,200,r.data.error);
let v=await read(code,student.data.token);assert(!v.questions);assert.equal(v.questionCount,10);
for(let attempt=0;attempt<8;attempt++){
 const action=async(name,extra={})=>{const result=await post('/api/game',{action:name,code,round:v.round,turn:v.turn.serial,arenaId:v.arenaId,...extra},student.data.token);assert.equal(result.status,200,result.data.error);v=result.data;};
 await action('roll');while(v.me.pendingMove){const m=v.me.pendingMove;await action('place',{position:m.position,route:m.route});}
 if(v.me.phase==='deck'){await action('draw');assert(v.challenge.id.startsWith('int_'));assert(!('answer' in v.challenge));break;}
 await post('/api/game',{action:'next',code,arenaId:1},'',cookie);v=await read(code,student.data.token);
}
assert(v.challenge?.id.startsWith('int_'));
assert.equal((await post('/api/game',{action:'finish',code,allArenas:true},'',cookie)).status,200);
assert.equal((await post('/api/game',{action:'finish',code:legacy.data.code,allArenas:true},legacy.data.token)).status,200);
console.log('PASS: seleção por assunto em criação legada e conta do professor, estações coerentes, banco de 126 cartas, apenas interfaces sorteadas e gabarito protegido.');
