import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
function harness(t){
 const cwd=mkdtempSync(join(tmpdir(),'wfr-test-'));
 t.after(()=>rmSync(cwd,{recursive:true,force:true}));
 const root=join(cwd,'.site-refs');
 mkdirSync(join(root,'pool'),{recursive:true});
 const save=(n,v)=>writeFileSync(join(root,n+'.json'),JSON.stringify(v));
 const get=n=>JSON.parse(readFileSync(join(root,n+'.json')));
 const run=(...args)=>spawnSync(process.execPath,[fileURLToPath(new URL('../scripts/style-check.mjs',import.meta.url)),...args],{cwd,encoding:'utf8'});
 const d={style:'swiss',sector:'music',motionReason:'feedback only',motion:1,reason:'dates',source:'supplied',lead:'a',principles:['alignment'],avoid:['drift']};
 const a={id:'a',composition:'split',image:'crop',device:'zoom',adapt:'adapt',frame:'refs/a/frame.jpg',motionNote:'unknown',staticReason:'image supplied',style:'swiss',scores:Array(7).fill(85),verified:true,core:true,evidence:'aligned'};
 for(const id of ['a','b','c']){
  mkdirSync(join(root,'refs',id),{recursive:true});
  save('refs/'+id+'/card',{mock:true});save('refs/'+id+'/origin',{by:'person'});
  writeFileSync(join(root,'refs',id,'frame.jpg'),'test');
 }
 save('style',d);save('candidates',[a]);
 return {root,save,get,run,d,a};
}
test('Six profiles, menu, inline punctuation, aliases and conflicting options',t=>{
 const {run}=harness(t);
 for(const p of ['swiss','product','business','editorial','expressive','immersive']){
  assert.equal(JSON.parse(run('parse','/'+p+', /motion-1.').stdout).style,p);
 }
 assert.equal(JSON.parse(run('parse','/styles').stdout).menu,true);
 assert.equal(JSON.parse(run('parse','/motion-off').stdout).motion,0);
 assert.equal(run('parse','/swiss /product').status,1);
 assert.equal(run('parse','/motion-4').status,1);
});
test('Reject sparse evidence, off-profile rows, unsupported lead and missing Swiss axes',t=>{
 const {run,save,a}=harness(t);
 for(const change of [{evidence:''},{style:'product'},{core:false,scores:[]},{scores:[74,100,100,100,100,100,100]},{verified:false},{scores:Array(7).fill(84)}]){
  save('candidates',[{...a,...change}]);assert.equal(run('lock').status,1);
 }
});
test('Reviews catch missing lock, changed motion and rejected peer; key order is irrelevant',t=>{
 const {root,run,save,get,a,d}=harness(t);
 const views=['desktop','mobile'].map(id=>({...a,id,motion:1,observations:['body'],violations:[]}));
 save('style-final',views);
 assert.equal(run('review','final').status,1);
 assert.equal(run('lock').status,0);
 save('style',Object.fromEntries(Object.entries(d).reverse()));
 assert.match(run('review','final').stderr,/concepts/);
 const opts=['index','split','diptych'].map(id=>({id,idea:id,composition:id,type:id,image:id,rhythm:id,interaction:id,continuation:id}));
 save('concepts',{options:opts,choice:'index',why:'comparison'});
 save('grid',{style:'swiss'});
 const plan={},els={},observed={};
 let design='';
 for(let i=1;i<=5;i++){
  const ref=i===1||i===4;
  plan['S'+i]={selector:'h'+i,kind:ref?'reference':'original',refs:ref?['a']:[],principle:'a',test:'b',adapt:'c',hero:i===1,aspect:'composition'};
  design+='- S'+i+' | '+(ref?'refs/a/frame.jpg':'original')+' | layout '+i+' | stack\n';
  els['S'+i]={x:0};observed['S'+i]='visible';
 }
 save('transfer',plan);
 writeFileSync(join(root,'DESIGN.md'),design);
 mkdirSync(join(root,'implementation/final'),{recursive:true});
 for(const w of [1440,390])writeFileSync(join(root,'implementation/final/'+w+'.jpg'),'fixture');
 save('implementation/final/report',{ok:true,stage:'final',lock:get('style-lock'),plan,results:[{width:390,els},{width:1440,els}]});
 views.forEach(v=>v.observed=observed);save('style-final',views);
 assert.equal(run('review','final').status,0);
 save('style-final',[views[0],{...views[1],motion:2}]);assert.equal(run('review','final').status,1);
 save('style-final',[...views,views[1]]);assert.equal(run('review','final').status,1);
 save('style-final',views);save('style-lock',{...get('style-lock'),selected:[]});
 assert.equal(run('review','final').status,1);
});
test('Search excludes unscored and missing rows and keeps the fifteen-source gate',t=>{
 const {root,run,save,get,a,d}=harness(t);
 const items=Array.from({length:17},(_,i)=>({n:i+1,name:'site'+i,source:['Awwwards','details.so','motionsites'][i%3]}));
 save('pool/pool',{items});save('style',{...d,source:'search',supports:['b','c']});
 const rows=items.slice(0,16).map(({n})=>({...a,n,id:String.fromCharCode(96+n)}));
 for(const [i,r] of rows.entries()){
   const id=r.id;
   Object.assign(r,{sector:'other'+i,composition:'structure'+i,device:'graphic'+i,frame:'refs/'+id+'/frame.jpg',contrast:'factual difference',craft:'layout',idea:'ratio',risk:'density',recognition:'test',proof:'https://example.org/case'});
 }
 rows[15].core=false;rows[15].scores=[];
 save('candidates',rows);
 assert.equal(run('lock').status,0);
 assert.deepEqual(get('shortlist').exclude,[16,17]);
 rows[3].core=false;save('candidates',rows);assert.equal(run('lock').status,1);
});
test('A partial run must disclose shortfall and cannot substitute for a lock',t=>{
 const {run,save,a,d}=harness(t);
 const views=['desktop','mobile'].map(id=>({...a,id,motion:1,observations:['body'],violations:[]}));
 save('style-hero',views);
 assert.equal(run('review','hero','--provisional').status,1);
 save('style',{...d,provisionalRequest:'test without lock',shortfall:'Only two sources'});
 assert.match(run('review','hero','--provisional').stdout,/NOT PASSED/);
 assert.equal(run('review','hero').status,1);
 assert.equal(run('lock').status,0);
 assert.equal(run('review','hero','--provisional').status,1);
});
test('Reject an inflated grid tolerance and duplicate breakpoints before launching a browser',t=>{
 const cwd=mkdtempSync(join(tmpdir(),'wfr-geometry-'));
 t.after(()=>rmSync(cwd,{recursive:true,force:true}));
 const file=join(cwd,'grid.json');
 const exec=views=>{
  writeFileSync(file,JSON.stringify({views}));
  return spawnSync(process.execPath,[fileURLToPath(new URL('../scripts/grid-audit.mjs',import.meta.url)),'index.html','--config',file],{cwd,encoding:'utf8'}).stderr;
 };
 assert.match(exec([{width:320,tolerance:1000},{width:1440}]),/tolerance\. Document/);
 assert.match(exec([{width:320},{width:320},{width:1440}]),/Duplicate viewport/);
 assert.match(exec([{width:320,columns:4,rules:[{selector:'h1',end:6}]},{width:1440}]),/Invalid selector or span/);
});
