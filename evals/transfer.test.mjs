import test from 'node:test';
import assert from 'node:assert/strict';
import {discover,checkRoutes,finalists,styles,validateStudy} from '../scripts/lib/art-direction.mjs';
import {readFileSync} from 'node:fs';
const lib=JSON.parse(readFileSync(new URL('../library/sites.json',import.meta.url)));
test('discovery offers different composition families for each profile',()=>{
 for(const profile of styles){
  const a=discover(lib,profile,'music',8);
  assert.equal(a.length,8);
  assert.ok(new Set(a.map(x=>x.composition)).size>=3);
  assert.ok(a.every(x=>x.signals.length));
 }
});
const d={source:'search',sector:'hospitality',lead:'a',supports:['b','c']};
const refs=['a','b','c'].map((id,i)=>({id,verified:true,role:'lead',composition:id,device:id,contrast:'source',craft:'type',risk:'density',idea:'content',gallery:['awwwards','the fwa','details.so'][i],sector:['hotel','culture','music'][i],proof:'https://example.org/case',recognition:'test'}));
test('reject the old travel trio, identical concepts and clips-only lead',()=>{
 assert.equal(finalists(d,refs).length,3);
 assert.throws(()=>finalists(d,refs.map(r=>({...r,gallery:'details.so'}))),/independent/);
 assert.throws(()=>finalists(d,refs.map((r,i)=>({...r,sector:['hotel','tourism','resort'][i]}))),/sector/);
 assert.throws(()=>finalists(d,refs.map(r=>({...r,device:'one'}))),/distinct compositions/);
 assert.throws(()=>finalists(d,[{...refs[0],gallery:'details.so'},...refs.slice(1)]),/jury/);
});
test('recolouring or repeating the previous composition is insufficient',()=>{
 const options=['story','grid','timeline'].map(x=>({id:x,composition:x,type:x,interaction:x,idea:x,image:x,rhythm:x,continuation:x}));
 const routes={options,choice:'grid',why:'rhythm'};
 assert.equal(checkRoutes(routes,'swiss').id,'grid');
 assert.throws(()=>checkRoutes({...routes,previous:[options[1]]},'swiss'),/repeat/);
 assert.throws(()=>checkRoutes({...routes,options:[options[0],options[1],{...options[0],id:'swap',colour:'blue'}]},'swiss'),/Vary/);
 assert.throws(()=>checkRoutes(routes,'editorial'),/crop/);
});
test('preserve motion override and require explicit application request',()=>{
 const base={style:'product',motion:1,motionReason:'feedback'};
 assert.throws(()=>validateStudy('.', {...base,motionRequest:0},[]),/requested motion/);
 assert.throws(()=>validateStudy('.', {...base,surface:'app'},[]),/app request/);
});
