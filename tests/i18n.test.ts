import test from 'node:test';
import assert from 'node:assert/strict';
import { LOCALES,requestLocale,translate } from '../lib/i18n';
import { questionSchema } from '../lib/question-bank';
import { createRoom,token,joinRoom,start,place,draw,view,answer } from '../lib/engine';
import { answerFeedback } from '../lib/answer-feedback';
import { Challenge,Settings } from '../lib/types';
const settings:Settings={topics:['fundamentos'],roundSeconds:120,maxRounds:20,winMin:1,winMax:1,loseMin:2,loseMax:2,capacity:40};
const question:Challenge={id:'i18n_math',topic:'fundamentos',kind:'quiz',title:'Soma de números',prompt:'Quanto é dois mais dois?',options:['4','5'],answer:[0],explanation:'PRIVATE_PT_EXPLANATION',translations:{
 en:{title:'Adding numbers',prompt:'What is two plus two?',options:['four','five'],explanation:'PRIVATE_EN_EXPLANATION'},
 es:{title:'Sumar números',prompt:'¿Cuánto es dos más dos?',options:['cuatro','cinco'],explanation:'PRIVATE_ES_EXPLANATION'},
 it:{title:'Somma di numeri',prompt:'Quanto fa due più due?',options:['quattro','cinque'],explanation:'PRIVATE_IT_EXPLANATION'}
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
