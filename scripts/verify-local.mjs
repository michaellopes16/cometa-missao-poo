import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import fs from 'node:fs';
const port='3013';const env={...process.env,NODE_ENV:'production',LOCAL_GAME_STORE:'1',DATABASE_URL:'',TEACHER_KEY:randomBytes(24).toString('hex'),TEST_BASE_URL:'http://127.0.0.1:'+port};env.TEST_TEACHER_KEY=env.TEACHER_KEY;
const log=fs.openSync('/tmp/cometa-local-verification.log','w');const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',port],{env,stdio:['ignore',log,log]});
try{
 let ready=false;for(let i=0;i<70;i++){try{if((await fetch(env.TEST_BASE_URL)).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,200));}if(!ready)throw Error('Servidor local não iniciou.');
 for(const file of ['integration.mjs','teacher-integration.mjs','i18n-integration.mjs','subject-selection-integration.mjs'])await new Promise((resolve,reject)=>{const child=spawn(process.execPath,['tests/'+file],{env,stdio:'inherit'});child.on('exit',code=>code===0?resolve():reject(Error(file+' failed with '+code)));});
}finally{server.kill('SIGTERM');fs.closeSync(log);}
