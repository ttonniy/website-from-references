#!/usr/bin/env node
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {digest,sectionGeometry} from './lib/page-score.mjs';
import {Browser} from './lib/cdp.mjs';
import {resolveOut,siteRefs} from './lib/paths.mjs';
import {verifyLock,provisionalPlan,checkTransfer} from './lib/art-direction.mjs';
const [file,stage='final']=process.argv.slice(2).filter(x=>x!=='--provisional');
if(!file||!['hero','final'].includes(stage))throw Error('verify-design.mjs index.html hero|final');
const root=siteRefs(),lock=process.argv.includes('--provisional')?provisionalPlan(root):verifyLock(root),plan=checkTransfer(root,lock);
const rows=Object.entries(plan).filter(([id,t])=>/^S[1-5]$/.test(id)&&(stage==='final'||t.hero));
const url=/^https?:\/\//i.test(file)?file:pathToFileURL(resolveOut(file)).href;
const out=join(root,'implementation',stage);
mkdirSync(out,{recursive:true});
const browser=await Browser.launch();
try{
 const results=[];
 for(const width of [1440,390]){
  const p=await browser.newPage({width,height:width===390?844:900,mobile:width===390,reducedMotion:true});
  await p.goto(url);
  await p.eval('document.fonts.ready.then(()=>true)');
  if(stage==='final')await p.eval(async()=>{
   const height=document.documentElement.scrollHeight
   for(let y=0;y<Math.min(height,16000);y+=innerHeight*.8){
    scrollTo({top:y,behavior:'instant'})
    await new Promise(r=>setTimeout(r,80))
   }
   scrollTo({top:0,behavior:'instant'})
   await new Promise(r=>setTimeout(r,350))
   return true
  })
  const targets=Object.fromEntries(rows.map(([id,r])=>[id,width===390&&r.mobileSelector||r.selector]));
  if(plan.product)for(const [k,v] of Object.entries(plan.product))if(stage==='final'||k==='promise')targets['product.'+k]=v;
  const state=await p.eval(targets=>{
   const els={},issues=[];
   for(const [id,s] of Object.entries(targets)){
    const el=Array.from(document.querySelectorAll(s)).find(e=>{
     const b=e.getBoundingClientRect();
     if(!b.width||!b.height||b.right<=0||b.left>=innerWidth||b.bottom<=0)return false;
     for(let q=e;q;q=q.parentElement){const css=getComputedStyle(q);if(css.visibility==='hidden'||+css.opacity<.01)return false}
     return true;
    });
    if(!el){issues.push('Missing visible '+id+' '+s);continue}
    const {x,y,width,height}=el.getBoundingClientRect();
    els[id]={x,y,width,height,tag:el.localName};
    if(id==='product.promise'&&(y>=innerHeight||!el.innerText.trim()))issues.push('Product promise absent from opening');
    if(id==='product.action'&&!el.matches('button,a[href],input[type=submit],[role=button]'))issues.push('Product action must be usable');
   }
   return {els,issues};
  },targets);
  if(p.consoleErrors.length)state.issues.push(...p.consoleErrors);
  if(stage==='final'){
   Object.assign(state,await p.eval(sectionGeometry,targets))
   const expected=plan.story.map(s=>s.id)
   if(JSON.stringify(expected)!==JSON.stringify(state.sections.map(s=>s.id)))state.issues.push('Expected data-section order: '+expected.join(', '))
   for(const [id,t] of rows)if(state.owners[id]!==t.section)state.issues.push(id+' must be visible inside '+t.section)
   if(state.repeats.length)console.warn(width,'Visually review similar section geometry:',state.repeats)
  }
  await p.screenshot({path:join(out,width+'.jpg'),fullPage:true,quality:90});
  results.push({width,...state,capture:digest(join(out,width+'.jpg'))});
  await p.close();
 }
 const ok=results.every(x=>!x.issues.length);
 const record={ok,stage,results,plan,lock};
 writeFileSync(join(out,'report.json'),JSON.stringify(record,null,2));
 for(const r of results)console.log(r.width,Object.keys(r.els).length+' targets',r.issues);
 if(!ok)process.exitCode=1;
}finally{await browser.close()}
