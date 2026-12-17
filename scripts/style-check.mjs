#!/usr/bin/env node
import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';
import {siteRefs} from './lib/paths.mjs';
import {checkPool} from './lib/pool-quality.mjs';
import {styles as keys,assess,finalists,validateStudy,provisionalPlan,verifyLock,verifyImplementation} from './lib/art-direction.mjs';
import {surfaceFit} from './lib/mechanisms.mjs';
import {sourceKey} from './lib/pool-quality.mjs';
const [cmd,...args]=process.argv.slice(2);
const fail=m=>{throw Error(m)};
const read=n=>JSON.parse(readFileSync(siteRefs(n+'.json'),'utf8'));
const write=(n,v)=>{mkdirSync(siteRefs(),{recursive:true});writeFileSync(siteRefs(n+'.json'),JSON.stringify(v,null,2)+'\n')};
const txt=v=>typeof v==='string'&&v.trim().length>0;
const unique=a=>[...new Set(a)];
function parse(text){
 const words=text.toLowerCase().split(/\s+/).map(t=>t.replace(/[.,!?;:]+$/,'')).filter(t=>/^\/[a-z][a-z0-9-]*$/.test(t));
 const styles=unique(words.map(t=>t.slice(1)).filter(t=>[...keys,'auto'].includes(t)));
 const levels=unique(words.filter(t=>t.startsWith('/motion-')).map(t=>t.slice(8)).map(t=>({low:'1',high:'3',medium:'2',off:'0'})[t]??t));
 if(styles.length>1||levels.length>1||levels.some(t=>!/^(auto|[0123])$/.test(t)))fail('Choose one primary style and one motion level 0–3');
 return {menu:words.includes('/styles'),style:styles[0]??'auto',motion:levels.length&&levels[0]!=='auto'?Number(levels[0]):'auto',tone:words.filter(t=>/^\/(premium|dark|warm|calm|bold|tech)$/.test(t)).map(t=>t.slice(1))};
}
function main(){
 if(cmd==='parse')return parse(args.join(' '));
 if(cmd==='styles'||!cmd)return {styles:['auto',...keys],motion:'auto'};
 const d=read('style');
 if(!keys.includes(d.style)||!['auto',0,1,2,3].includes(d.motion)||!txt(d.reason))fail('Set a resolved style, motion 0–3 and reason in style.json');
 const grade=r=>assess(r,d.style);
 if(cmd==='pool'||cmd==='lock'){
  const rows=read('candidates').map(r=>{
   if(r.core===false&&txt(r.id)&&txt(r.evidence)&&(!r.scores||Array.isArray(r.scores)&&!r.scores.length))
    return {...r,value:null,role:'reject'};
   return grade(r);
  });
  if(!rows.length)fail('No assessed candidates');
  if(unique(rows.map(r=>r.id)).length!==rows.length)fail('Duplicate candidate id');
  let quality=null;
  if(d.source==='search'){
   const items=read('pool/pool').items;
   for(const r of rows){
    const it=items.find(x=>x.n===r.n);
    r.gallery=it?sourceKey(it):'';
    if(!surfaceFit(d,{...r,url:it?.url||r.url})){r.role='reject';r.rejection='Missing product presentation or supporting example only'}
    if(/details|motionsites/.test(r.gallery)&&r.role==='lead')r.role='support';
   }
   const reject=items.filter(x=>!rows.some(r=>r.n===x.n&&r.role!=='reject')).map(x=>String(x.n));
   quality=checkPool(items,reject);
   for(const r of rows)if(!items.some(x=>x.n===r.n)||quality.excluded.some(x=>x.n===r.n))r.role='reject';
   if(unique(rows.map(r=>r.n)).length!==rows.length)fail('Duplicate pool row');
  }else if(d.source!=='supplied')fail('source must be supplied or search');
  const exclude=quality?quality.excluded.map(x=>x.n):rows.filter(r=>r.role==='reject').map(r=>r.n??r.id);
  write('shortlist',{rows,quality,exclude});
  if(cmd==='pool')return {exclude,quality,eligible:rows.filter(r=>r.role!=='reject').map(r=>[r.id,r.role])};
  if(d.supports!=null&&!Array.isArray(d.supports))fail('supports must be an array');
  const selected=finalists(d,rows);
  if(d.source==='search'&&!quality.ok)fail('Refill within style: 15 candidates / 3 sources');
  validateStudy(siteRefs(),d,selected);
  if(![d.principles,d.avoid].every(a=>Array.isArray(a)&&a.length&&a.every(txt)))fail('State principles and avoid list');
  const lock={...d,selected};
  if(existsSync(siteRefs('style-lock.json'))&&!isDeepStrictEqual(read('style-lock'),lock)&&!args.includes('--replace'))fail('Direction changed. Explicit re-lock required');
  if(!existsSync(siteRefs('style-lock.json'))||args.includes('--replace'))write('style-lock',lock);
  return lock;
 }
 if(cmd==='review'){
  const provisional=args.includes('--provisional');
  if(provisional){
   if(existsSync(siteRefs('style-lock.json')))fail('Locked project: use standard review');
   if(!txt(d.provisionalRequest)||!txt(d.shortfall)||![d.principles,d.avoid].every(a=>Array.isArray(a)&&a.length&&a.every(txt)))fail('Document provisionalRequest, shortfall, principles and avoid for provisional review');
  }else{
   verifyLock(siteRefs());
  }
  if(!['hero','final'].includes(args[0]))fail('review hero|final');
  const views=read('style-'+args[0]);
  if(!Array.isArray(views)||views.length!==2)fail('Assess exactly one desktop and one mobile view');
  for(const id of ['desktop','mobile']){
   const v=grade(views.find(r=>r.id===id)??{});
   if(v.role!=='lead'||v.motion!==d.motion||!Array.isArray(v.violations)||v.violations.length||!Array.isArray(v.observations)||v.observations.length!==d.principles.length||!v.observations.every(txt))fail(id+': revisit style, motion and each principle');
  }
  verifyImplementation(siteRefs(),provisional?provisionalPlan(siteRefs()):verifyLock(siteRefs()),args[0],views);
  if(provisional)return 'PROVISIONAL: transfer assessed against available sources only. Reference gate NOT PASSED. '+d.shortfall;
  return 'Recorded visual assessments meet locked criteria. Scores are human or agent judgements.';
 }
 fail('Use styles, parse, pool, lock or review');
}
try{console.log(JSON.stringify(main(),null,2))}catch(e){console.error(e.message);process.exitCode=1}
