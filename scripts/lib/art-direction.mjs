import {lockDevices,mapDevices,reviewDevices} from './mechanisms.mjs';
import {existsSync} from 'node:fs';
import {pagePlan,reviewPage} from './page-score.mjs';
import {readFileSync, realpathSync,statSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {decisionRows} from './handoff.mjs';
export const styles=['swiss','editorial','business','product','expressive','immersive'];
const tags={
 swiss:/swiss|asymmetr|grid|modular|typographic|modernist|grotesk|typesett|specimen|column|baseline/g,
 editorial:/editorial|photograph|magazine|lookbook|art direction|publication|spread|photo essay|diptych/g,
 product:/product|software|saas|device|hardware|demonstration|workflow|interactive demo|exploded|prototype/g,
 expressive:/expressive|graphic|experimental|kinetic|oversized|playful|brutalis|collage/g,
 business:/service|business|corporate|consult|professional|enterprise|manufactur|industrial/g,
 immersive:/immersive|cinematic|webgl|3d|parallax|scroll-driven|scrollytelling|interactive experience/g
};
export function discover(lib,profile,industry,limit=18){
 if(!styles.includes(profile))throw Error('Choose a profile');
 const rows=lib.filter(x=>profile!=='product'||!/(?:^|\.)weeksync\.app(?:[/:]|$)/i.test(String(x.url).replace(/^https?:\/\//,''))).map(x=>{
  const text=[x.kind,x.archetype,x.idea,x.mood,x.hero,x.layout,x.type,x.imagery,x.motion].join(' ').toLowerCase();
  const signals=[...new Set(text.match(tags[profile])||[])];
  const relevance=signals.length+(/awwwards|css design awards|the fwa/i.test(x.source)?2:0)+(profile==='product'&&/physical-product|saas|dev-tool|ai-product/.test(x.kind)?3:0);
  return {id:x.id,name:x.name,url:x.url,source:x.source,sector:x.kind,composition:x.archetype,idea:x.idea,signals,relevance};
 }).filter(x=>x.signals.length);
 const result=[];
 while(rows.length&&result.length<limit){
  const rank=x=>x.relevance+(result.some(y=>y.source===x.source)?0:20)-result.filter(y=>y.sector===x.sector).length*2-result.filter(y=>y.composition===x.composition).length*3-(industry===x.sector&&result.some(y=>y.sector===industry)?5:0);
  rows.sort((a,b)=>rank(b)-rank(a));
  const {relevance,...r}=rows.shift(); result.push(r);
 }
 return result;
}
const requireThat=(ok,msg)=>{if(!ok)throw Error(msg)};
const text=s=>typeof s==='string'&&s.trim().length>0;
const norm=s=>String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
const sector=x=>/^(travel|tourism|tourist|hotel|hotels|hospitality|resort|resorts|lodging|ecotourism|travelagency|tours)$/.test(norm(x))?'travel':norm(x);
const distinct=xs=>new Set(xs.map(norm)).size;
const fields=(x,names)=>names.every(k=>text(x?.[k]));
const get=(root,name)=>JSON.parse(readFileSync(resolve(root,name+'.json'),'utf8'));
export function evidence(root,file){
 requireThat(text(file)&&!file.startsWith('/')&&!file.split(/[\\/]/).includes('..'),'Expected local evidence path');
 const path=realpathSync(resolve(root,file));
 requireThat(path.startsWith(realpathSync(root)+sep)&&statSync(path).isFile()&&statSync(path).size>0,'Missing local evidence '+file);
 return path;
}
export function assess(r,style){
 requireThat(text(r?.id)&&text(r.evidence),'Record candidate id and visible evidence');
 if(r.core!==true||r.style!==style)return {...r,role:'reject'};
 // Historical scores are read only as coarse bands. No decimal ranking.
 let fit=r.fit;
 if(!fit&&Array.isArray(r.scores)&&r.scores.length===7&&r.scores.every(x=>Number.isFinite(x)&&x>=0&&x<=100)){
  const avg=r.scores.reduce((a,b)=>a+b)/7;
  fit=(style==='swiss'&&r.scores[0]<75)||avg<75?'reject':avg<85?'support':'lead';
 }
 requireThat(['reject','lead','support'].includes(fit),'Use fit lead, support or reject');
 return {...r,role:fit};
}
export function finalists(d,rows){
 const ids=[d.lead,...(d.supports||[])];
 requireThat(ids.every(x=>text(x)&&/^[\w.-]+$/.test(x)&&!/^\.+$/.test(x))&&new Set(ids).size===ids.length,'Choose distinct reference slugs');
 const selected=ids.map(id=>rows.find(r=>r.id===id));
 requireThat(selected.every((r,i)=>r?.verified===true&&(i?r.role!=='reject':r.role==='lead')),'Study each finalist and choose a lead');
 if(d.source==='search'){
  requireThat(selected.length===3&&selected.every(x=>text(x.gallery))&&distinct(selected.map(x=>x.gallery))>=2,'Final three need at least two independent sources');
  requireThat(text(d.sector)&&selected.every(r=>text(r.sector))&&selected.filter(r=>sector(r.sector)===sector(d.sector)).length<=1&&distinct(selected.map(r=>sector(r.sector)))>=2,'Use at least two outside the client sector');
  requireThat(selected.every(r=>fields(r,['composition','device','contrast','craft','idea','risk']))&&distinct(selected.map(r=>r.composition))===3&&distinct(selected.map(r=>r.device))===3,'Compare three distinct compositions and devices with observed craft, idea, risk and contrast');
  const lead=selected[0];
  requireThat(/^(awwwards|the fwa|css design awards|studio portfolio|readymag|behance|codrops|mindsparkle|dribbble)$/.test(lead.gallery)&&/^https?:\/\//.test(lead.proof||'')&&text(lead.recognition),'Lead needs a checked jury, editorial or studio case URL and reason, never a clip count');
 }
 return selected;
}
export function validateStudy(root,d,selected){
 requireThat(Number.isInteger(d.motion)&&d.motion>=0&&d.motion<=3&&text(d.motionReason),'Resolve motion after study and explain why');
 if(d.style==='product'&&d.surface==='app')requireThat(text(d.appRequest),'Quote the explicit app request');
 if(d.motionRequest!==undefined&&d.motionRequest!=='auto')requireThat(d.motionRequest===d.motion,'Preserve requested motion');
 for(const r of selected){
  const dir='refs/'+r.id+'/';
  if(existsSync(resolve(root,dir+'study-progress.json')))requireThat(get(root,dir+'study-progress').stage==='complete','Incomplete capture for '+r.id+'. Resume study before lock');
  if(d.source==='search')requireThat(fields(r,['afterOpening','pageRhythm'])&&text(r.bodyFrame)&&r.bodyFrame.startsWith(dir)&&!/fold[.]/.test(r.bodyFrame)&&/[.](png|jpe?g|avif|webp)$/i.test(r.bodyFrame),'Evaluate a real section below the fold for '+r.id);
  if(d.source==='search'){
   evidence(root,r.bodyFrame);
   requireThat(r.bodyFrame!==r.frame||!r.frame.includes('fold.'),'Use a later frame for the body');
  }
  evidence(root,dir+'card.json');evidence(root,dir+'origin.json');
  const card=get(root,dir+'card');
  lockDevices(root,d,{...r,url:card.meta?.requestedUrl||card.meta?.url||r.url},evidence);
  requireThat(fields(r,['composition','device','image','motionNote','adapt']),'Study each finalist: composition, device, image, motionNote and adapt');
  requireThat(/\.(png|jpe?g|avif|webp)$/i.test(r.frame)&&r.frame?.startsWith(dir),'Frame must belong to '+r.id);evidence(root,r.frame);
  if(r.staticReason){requireThat(text(r.staticReason)&&!r.moving,'Static evidence cannot prove movement');continue}
  const study=get(root,dir+'motion/motion');
  requireThat(typeof r.moving==='boolean'&&(!r.moving||fields(r,['trigger','sequence','timing','fallback'])),'Document observed movement or mark moving false');
  requireThat(study.frames?.length>=2,'Capture motion or document a static limitation');
  for(const f of study.frames)evidence(root,dir+'motion/'+f.file);
 }
}
export function checkRoutes(routes,style){
 const axes=['composition','type','image','rhythm','interaction'];
 requireThat(Array.isArray(routes?.options)&&routes.options.length===3&&routes.options.every(x=>fields(x,['id','idea','continuation',...axes]))&&distinct(routes.options.map(x=>x.id))===3,'Need three clear concepts with a second act');
 requireThat(routes.options.every(o=>text(o.continuation)),'Explain the next section');
 const chosen=routes.options.find(o=>o.id===routes.choice);
 requireThat(chosen&&text(routes.why),'Compare options and explain choice');
 const different=(x,y)=>norm(x.composition)!==norm(y.composition)&&axes.filter(k=>norm(x[k])!==norm(y[k])).length>=3;
 for(let i=0;i<3;i++)for(const other of routes.options.slice(i+1))requireThat(different(routes.options[i],other),'Vary structure and at least two other axes');
 for(const past of routes.previous||[])requireThat(fields(past,axes)&&different(chosen,past),'Selected direction repeats a prior site');
 if(style==='editorial')requireThat(fields(chosen,['sequence','crop']),'Plan an editorial sequence and meaningful crop beyond the cover');
 return chosen;
}
export function provisionalPlan(root){
 requireThat(!existsSync(resolve(root,'style-lock.json')),'Use standard review for a locked project');
 const d=get(root,'style'),ids=[d.lead,...(d.supports||[])],rows=get(root,'candidates');
 requireThat(fields(d,['provisionalRequest','shortfall','motionReason'])&&Number.isInteger(d.motion)&&d.motion>=0&&d.motion<=3,'Document explicit provisional request, gaps and motion');
 requireThat(d.source==='search'||d.source==='supplied','State reference origin');
 requireThat(d.motionRequest==null||d.motionRequest==='auto'||d.motionRequest===d.motion,'Respect motion request');
 if(d.surface==='app')requireThat(text(d.appRequest),'Quote app request');
 requireThat(ids.every(id=>text(id)&&/^[\w.-]+$/.test(id)&&!/^\.+$/.test(id))&&distinct(ids)===ids.length,'Name only available distinct references');
 const selected=ids.map(id=>{
  const r=assess(rows.find(x=>x.id===id),d.style);
  requireThat(r.role!=='reject','Remove rejected reference '+id);
  lockDevices(root,d,r,evidence);
  return r;
 });
 return {...d,selected,provisional:true};
}
export function checkTransfer(root,lock){
 const routes=get(root,'concepts');
 if(!lock.provisional)requireThat(statSync(resolve(root,'concepts.json')).mtimeMs>=statSync(resolve(root,'style-lock.json')).mtimeMs,'Reconsider concepts after the new lock');
 checkRoutes(routes,lock.style);
 const grid=get(root,'grid');
 requireThat(grid.style===lock.style,'Use the locked style in grid.json');
 const plan=get(root,'transfer');
 const rows=decisionRows(readFileSync(resolve(root,'DESIGN.md'),'utf8'));
 requireThat(rows.length===5&&rows.every(r=>r.valid)&&distinct(rows.map(r=>r.id))===5,'Five valid decisions required');
 const refs=lock.selected.map(r=>r.id),used=new Set();
 const entries=rows.map(({id,source})=>{
  const t=plan[id];
  requireThat(fields(t,['selector','principle','adapt','test','kind'])&&Array.isArray(t.refs)&&t.refs.every(x=>refs.includes(x))&&distinct(t.refs)===t.refs.length,id+': map locked references, principle, adaptation, selector and visible test');
  const n=t.refs.length;
  if(n)evidence(root,source);
  if(t.hero!==undefined)requireThat(typeof t.hero==='boolean','hero must be boolean');
  requireThat((n===0&&['original','client'].includes(source))||(n>0&&source.startsWith('refs/'+t.refs[0]+'/')),id+': source mismatch');
  requireThat(t.kind===(n>1?'hybrid':n?'reference':source),id+': wrong provenance');
  for(const ref of t.refs)used.add(ref);
  return t;
 });
 requireThat(entries.length===5&&entries.filter(x=>x.refs.length).length>=Math.min(3,refs.length+1)&&refs.every(x=>used.has(x)),'Carry each reference into the design. Three borrowed decisions for a full trio');
 requireThat(entries.some(x=>x.hero&&x.refs.length&&x.aspect==='composition')&&entries.some(x=>!x.hero&&x.refs.length),'Transfer composition into the opening and one decision below it');
 if(lock.motion>=2)requireThat(entries.some(x=>x.aspect==='motion'&&text(x.trigger)&&text(x.reduced)&&(!lock.selected.some(r=>r.moving)||x.refs.some(id=>lock.selected.find(r=>r.id===id)?.moving))),'Map planned motion and reduced alternative');
 if(lock.style==='product'&&lock.surface!=='app')requireThat(fields(plan.product,['promise','demonstration','benefit','action'])&&distinct(['promise','demonstration','benefit','action'].map(k=>plan.product[k]))===4,'Map product story, demonstration, benefit and next action');
 pagePlan(plan,lock);
 mapDevices(plan,lock);
 return plan;
}
export function verifyLock(root){
 requireThat(existsSync(resolve(root,'style-lock.json')),'Reference selection incomplete. Complete study and style-check lock before verified review');
 const d=get(root,'style'),lock=get(root,'style-lock');
 requireThat(['supplied','search'].includes(d.source),'Missing reference origin');
 const {selected,...frozen}=lock;
 const candidates=get(root,'candidates');
 requireThat(selected.every(r=>candidates.some(c=>c.id===r.id&&Object.entries(c).every(([k,v])=>isDeepStrictEqual(v,r[k])))), 'Finalist evidence changed, repeat lock');
 requireThat(isDeepStrictEqual(frozen,d),'Direction changed after study');
 const checked=finalists(d,selected.map(x=>assess(x,d.style)));
 validateStudy(root,d,checked);
 return lock;
}

export function verifyImplementation(root,lock,stage,views){
 const plan=checkTransfer(root,lock);
 const report=get(root,'implementation/'+stage+'/report');
 requireThat(report.ok===true&&report.stage===stage&&isDeepStrictEqual(report.plan,plan)&&isDeepStrictEqual(report.lock,lock),'Re-run verify-design for current plan');
 for(const view of views){
  const width=view.id==='mobile'?390:1440;
  evidence(root,'implementation/'+stage+'/'+width+'.jpg');
  const result=report.results.find(r=>r.width===width);
  if(stage==='final'){reviewPage(root,plan,lock,view,result,evidence);reviewDevices(root,plan,lock,view,result,evidence)}
  for(const [id,t] of Object.entries(plan)){
   if(!/^S[1-5]$/.test(id)||stage==='hero'&&!t.hero)continue;
   requireThat(result?.els[id]&&text(view.observed?.[id]),'Compare '+id+' with captured evidence on '+view.id);
  }
 }
 if(lock.motion>=2&&stage==='final'){
  for(const key of ['normal','reduced']){
   const dir='implementation/final/'+key+'/';
   const capture=get(root,dir+'motion');
   requireThat(capture.reduced===(key==='reduced')&&capture.frames.length>=2,'Capture motion in both modes');
   for(const frame of capture.frames)evidence(root,dir+frame.file);
  }
  requireThat(views.every(v=>text(v.motionEvidence)),'Describe observed motion and reduced fallback');
 }
}
