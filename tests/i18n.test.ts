import test from 'node:test';
import assert from 'node:assert/strict';
import { LOCALES,requestLocale,translate } from '../lib/i18n';
import { questionSchema } from '../lib/question-bank';
import { createRoom,token,joinRoom,start,place,draw,view,answer } from '../lib/engine';
import { answerFeedback } from '../lib/answer-feedback';
import { Challenge,Settings } from '../lib/types';
const settings:Settings={topics:['fundamentos'],roundSeconds:120,maxRounds:20,winMin:1,winMax:1,loseMin:2,loseMax:2,capacity:40};
const question:Challenge={id:'i18n_math',topic:'fundamentos',kind:'quiz',title:'Soma de números',prompt:'Quanto é dois mais dois?',options:['4','5','6','7'],answer:[0],explanation:'PRIVATE_PT_EXPLANATION',translations:{
 en:{title:'Adding numbers',prompt:'What is two plus two?',options:['four','five','six','seven'],explanation:'PRIVATE_EN_EXPLANATION'},
 es:{title:'Sumar números',prompt:'¿Cuánto es dos más dos?',options:['cuatro','cinco','seis','siete'],explanation:'PRIVATE_ES_EXPLANATION'},
 it:{title:'Somma di numeri',prompt:'Quanto fa due più due?',options:['quattro','cinque','sei','sette'],explanation:'PRIVATE_IT_EXPLANATION'}
}};
function setup(){const host=token(),room=createRoom('Turma multilíngue',settings,host),secret=token(),player=joinRoom(room,'Entrar',0,secret);room.questions=[structuredClone(question)];start(room);player.route=0;player.phase='move';player.pendingMove={position:4,route:0,reason:'QA',after:'land'};place(room,player,4,0);draw(room,player);return {room,player,secret,host};}
test('preferência aceita os quatro idiomas e variantes regionais, com fallback seguro',()=>{
 assert.equal(requestLocale('en-US,en;q=0.9'),'en');assert.equal(requestLocale('es-MX'),'es');assert.equal(requestLocale('it-IT'),'it');assert.equal(requestLocale('pt-BR'),'pt');assert.equal(requestLocale('de-DE'),'pt');assert.equal(requestLocale('<script>'),'pt');assert.equal(requestLocale(null),'pt');
});
test('mensagens variáveis preservam nomes, números e texto de conteúdo não reconhecido',()=>{
 assert.equal(translate('Entrar entrou na arena 2.','en'),'Entrar joined arena 2.');
 assert.equal(translate('Dado: 6. Arraste seu explorador até a casa indicada.','it'),'Dado: 6. Trascina l’esploratore sulla casella indicata.');
 assert.equal(translate('Conteúdo próprio do professor','es'),'Conteúdo próprio do professor');
 assert.equal(translate('É sua vez de jogar!','en'),"It's your turn!");
 assert.equal(translate('Que pena, você errou!','it'),'Peccato, hai sbagliato!');
});
test('trocar a visão do idioma preserva ordem sorteada, gabarito, posição e fila',()=>{
 for(let attempt=0;attempt<12;attempt++){
  const {room,player,secret}=setup(),assigned=structuredClone(player.assignment!.challenge),position=player.position,cursor=room.arenas[0].cursor;
  for(const locale of LOCALES){const g=view(room,secret,undefined,false,undefined,locale);assert.equal(g.challenge?.id,assigned.id);assert.equal(g.challenge?.contentLocale,locale);assert.equal(g.me?.position,position);assert.equal(room.arenas[0].cursor,cursor);assert.deepEqual(player.assignment!.challenge,assigned);assert.deepEqual(g.challenge?.options,locale==='pt'?assigned.options:assigned.translations![locale]!.options);}
 }
});
test('nenhum idioma revela explicação ou gabarito antes da resposta; feedback segue a opção correta embaralhada',()=>{
 const {room,player,secret}=setup();
 for(const locale of LOCALES){const g=view(room,secret,undefined,false,undefined,locale);assert(!JSON.stringify(g).includes('PRIVATE_'));assert(!('answer' in g.challenge!));assert(!('translations' in g.challenge!));assert(!('explanation' in g.challenge!));}
 answer(room,player,player.assignment!.challenge.answer);
 for(const locale of LOCALES){const g=view(room,secret,undefined,false,undefined,locale);assert.equal(g.feedback?.correct,true);assert.deepEqual(g.feedback?.answer,[locale==='pt'?'4':locale==='en'?'four':locale==='es'?'cuatro':'quattro']);assert.equal(g.feedback?.explanation,`PRIVATE_${locale.toUpperCase()}_EXPLANATION`);}
});
test('recuo real e atalhos são claros em cada idioma sem mudar as regras',()=>{
 const {room,player,secret}=setup();answer(room,player,[(player.assignment!.challenge.answer[0]+1)%2]);
 const g=view(room,secret);assert.equal(g.feedback!.movement!.to,2);
 assert.equal(answerFeedback(g,'en').message,'You will need to move back 2 spaces to the station entrance.');
 assert.equal(answerFeedback(g,'es').message,'Tendrás que retroceder 2 casillas hasta el acceso de la estación.');
 assert.equal(answerFeedback(g,'it').message,"Dovrai arretrare di 2 caselle fino all'accesso della stazione.");
 assert.match(answerFeedback(g,'it').note!,/Torna dalla scorciatoia/);
});
test('traduções não podem remover opções, repetir respostas ou omitir itens de associação',()=>{
 assert(questionSchema.safeParse(question).success);
 const bad=structuredClone(question);bad.translations!.it!.options=['quattro'];assert(!questionSchema.safeParse(bad).success);
 bad.translations!.it!.options=['uguale','uguale'];assert(!questionSchema.safeParse(bad).success);
 const match={...question,kind:'match',labels:['A','B'],answer:[0,1]};assert(!questionSchema.safeParse(match).success);
});

test('151 questões iniciais têm título, enunciado, opções, associação e explicação nos quatro idiomas',async()=>{
 const {CHALLENGES}=await import('../lib/challenges');const {WEB_CHALLENGES}=await import('../lib/web-challenges');
 const {questionInLanguage,withKnownTranslations}=await import('../lib/i18n/questions');
 const originals=[...CHALLENGES,...WEB_CHALLENGES];assert.equal(originals.length,151);
 for(const original of originals){assert(questionSchema.safeParse(withKnownTranslations(original)).success,original.id);
  for(const locale of LOCALES){const translated=questionInLanguage(original,locale);assert.equal(translated.contentLocale,locale,original.id);assert.deepEqual(translated.answer,original.answer);assert.equal(translated.options.length,original.options.length);assert.equal(translated.labels?.length,original.labels?.length);assert.equal(translated.code,original.code);if(locale!=='pt'){assert.notEqual(translated.prompt,original.prompt,original.id);assert.notEqual(translated.explanation,original.explanation,original.id);}}
 }
});
test('tradução retroativa acompanha alternativas já embaralhadas e preserva código com indentação',async()=>{
 const {CHALLENGES}=await import('../lib/challenges');const {questionInLanguage}=await import('../lib/i18n/questions');const {default:preserved}=await import('../lib/i18n/preserved-code.json');
 for(const original of CHALLENGES){const indexes=original.options.map((_,i)=>i).reverse();const assigned={...original,options:indexes.map(i=>original.options[i]),answer:original.answer.map(i=>indexes.indexOf(i)),translations:original.translations?Object.fromEntries(Object.entries(original.translations).map(([locale,v])=>[locale,v?{...v,options:indexes.map(i=>v.options[i])}:v])):undefined};
  for(const locale of ['en','es','it'] as const){const canonical=questionInLanguage(original,locale),translated=questionInLanguage(assigned,locale);assert.deepEqual(translated.options,indexes.map(i=>canonical.options[i]));assert.deepEqual(translated.answer.map(i=>translated.options[i]),canonical.answer.map(i=>canonical.options[i]));for(let i=0;i<assigned.options.length;i++)if(preserved.includes(assigned.options[i]))assert.equal(translated.options[i],assigned.options[i]);}
 }
 const braces=CHALLENGES.find(q=>q.id==='eo')!;assert(braces.options.includes('    }')&&braces.options.includes('}'));assert(questionSchema.safeParse(questionInLanguage(braces,'it')).success);
});
test('revisão do professor prevalece e texto inédito nunca recebe uma tradução antiga',async()=>{
 const {CHALLENGES}=await import('../lib/challenges');const {questionInLanguage,withKnownTranslations}=await import('../lib/i18n/questions');
 const original=CHALLENGES[0],revision=withKnownTranslations(structuredClone(original));revision.translations!.en!.prompt='Teacher-approved wording';assert.equal(questionInLanguage(revision,'en').prompt,'Teacher-approved wording');
 const changed={...original,prompt:'Uma questão completamente inédita do professor'};assert.equal(questionInLanguage(changed,'en').contentLocale,'pt');assert(!withKnownTranslations(changed).translations);
});
test('editar o original invalida versões antigas e conserva traduções revisadas e cartas atribuídas',async()=>{
 const {saveQuestion}=await import('../lib/question-bank');const {CHALLENGES}=await import('../lib/challenges');const {withKnownTranslations}=await import('../lib/i18n/questions');
 const host=token(),room=createRoom('Revisão multilíngue',settings,host),original=structuredClone(CHALLENGES[0]);room.questions=[original];
 const changed=withKnownTranslations(original);changed.prompt='Enunciado inédito atualizado pelo professor';changed.translations!.en={...changed.translations!.en!,prompt:'New teacher-approved question'};
 saveQuestion(room,changed);assert.equal(room.questions[0].translations?.en?.prompt,'New teacher-approved question');assert(!room.questions[0].translations?.it);assert(!room.questions[0].translations?.es);
});
test('nomes das estações e insígnias de Web são localizados junto às cartas',async()=>{
 const {WEB_CURRICULUM}=await import('../lib/web-challenges');
 for(const locale of ['en','es','it'] as const)for(const topic of Object.values(WEB_CURRICULUM.topics)){assert.notEqual(translate(topic.station,locale),topic.station);assert.notEqual(translate(topic.badge,locale),topic.badge);}
});
