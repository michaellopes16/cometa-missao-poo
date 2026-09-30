import test from "node:test";
import assert from "node:assert/strict";
import { validateOrigin, validateTeacherKey } from "../lib/config";
import { SPACES, WIDTH, HEIGHT } from "../lib/board";
test("chave é validada localmente e na Vercel sem desabilitar proteção",()=>{
 for(const env of [{TEACHER_KEY:"prof-local"},{VERCEL:"1",TEACHER_KEY:"prof-local"}]) {
  validateTeacherKey("prof-local",env);
  assert.throws(()=>validateTeacherKey("outra",env));
  assert.throws(()=>validateTeacherKey("",env));
 }
 assert.throws(()=>validateTeacherKey("",{}),/\.env.local/);
 assert.throws(()=>validateTeacherKey("",{VERCEL:"1"}),/Vercel/);
});
test("origem aceita localhost, rede local e domínios Vercel correspondentes",()=>{
 validateOrigin("http://localhost:3000","http://localhost:3000/api/game","localhost:3000",{});
 validateOrigin("http://127.0.0.1:3000","http://127.0.0.1:3000/api/game","127.0.0.1:3000",{});
 validateOrigin("http://192.168.1.5:3000","http://192.168.1.5:3000/api/game","192.168.1.5:3000",{});
 validateOrigin("https://cometa.vercel.app","http://localhost:3000/api/game","cometa.vercel.app",{VERCEL:"1"});
 validateOrigin("https://preview.vercel.app","http://localhost/api/game","localhost",{VERCEL:"1",VERCEL_URL:"preview.vercel.app"});
 assert.throws(()=>validateOrigin("https://outro.vercel.app","http://localhost/api/game","cometa.vercel.app",{VERCEL:"1"}));
 assert.throws(()=>validateOrigin("https://malicioso.example","http://localhost:3000/api/game","localhost:3000",{}));
});
test("cada rota tem 30 casas e segue terreno dentro da cena",()=>{
 assert.equal(SPACES.length,3);
 for(const route of SPACES) {
  assert.equal(route.length,31);
  assert(route.every(p=>p.x>=0&&p.x<=WIDTH&&p.y>=0&&p.y<=HEIGHT));
  assert(Math.hypot(route[0].x-route[30].x,route[0].y-route[30].y)<.001);
  for(let i=1;i<route.length;i++)assert(Math.hypot(route[i].x-route[i-1].x,route[i].y-route[i-1].y)>35);
 }
});
