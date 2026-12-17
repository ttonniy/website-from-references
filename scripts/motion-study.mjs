#!/usr/bin/env node
import {Browser,sleep} from './lib/cdp.mjs';
import {resolveOut,siteRefs} from './lib/paths.mjs';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
const [target,...args]=process.argv.slice(2);
const flag=(k,v)=>args.includes(k)?args[args.indexOf(k)+1]:v;
if(!target)throw Error('motion-study.mjs file-or-url --out folder [--hover selector] [--width 390] [--reduced]');
const url=/^https?:\/\//i.test(target)?target:pathToFileURL(resolveOut(target)).href;
const out=resolveOut(flag('--out',siteRefs('motion'))),width=Number(flag('--width',1440)),height=width<600?844:900;
const selector=flag('--hover','a[href],button'),reduced=args.includes('--reduced');
const tracks={}
if(args.includes('--plan')){
 const plan=JSON.parse(readFileSync(siteRefs('transfer.json'),'utf8'))
 for(const [id,t] of Object.entries(plan)){
  if(/^S[1-5]$/.test(id)&&t.aspect==='motion')tracks[id]=width<600&&t.mobileSelector||t.selector
 }
}
const steps=Number(flag('--steps',3)),stride=Number(flag('--stride',0.52))
if(!Number.isInteger(steps)||steps<0||steps>80||!(stride>0&&stride<=2))throw Error('Use 0–80 scroll steps and a positive stride up to two screens')
const scroller=flag('--scroller',null)
mkdirSync(out,{recursive:true});
const b=await Browser.launch();
try{
 const p=await b.newPage({width,height,mobile:width<600,reducedMotion:reduced});
 function watch(){
  const events=[];
  window.__wfrMotionEvents=events;
  function sample(){
   const now=Math.round(performance.now());
   for(const a of document.getAnimations().slice(0,100)){
    if(!a.effect?.target||events.length>=200)continue;
    const t=a.effect.target, timing=a.effect.getTiming();
    const id=t.localName+(t.id?'#'+t.id:'')+'.'+Array.from(t.classList||[]).slice(0,3).join('.');
    const frames=a.effect.getKeyframes();
    const props=[...new Set(frames.flatMap(f=>Object.keys(f)))].filter(k=>!['offset','computedOffset','easing','composite'].includes(k));
    if(a.startTime==null)continue;const key=[id,a.animationName||a.transitionProperty||'',props,a.startTime].join('|');
    if(!events.some(e=>e.key===key))events.push({key,target:id,observedMs:now,properties:props,duration:timing.duration,delay:timing.delay,easing:timing.easing,keyframeEasing:frames.slice(0,4).map(f=>f.easing)});
   }
   if(now<45000)requestAnimationFrame(sample);
  }
  requestAnimationFrame(sample);
 }
 await p.send('Page.addScriptToEvaluateOnNewDocument',{source:'('+watch.toString()+')()'});
 const navigation=await p.goto(url,{settleMs:0});
 const frames=[];
 async function frame(trigger){
  const file=String(frames.length+1).padStart(2,'0')+'-'+trigger+'.jpg';
  const state=await p.eval(()=>({ms:Math.round(performance.now()),scrollY,boxes:[...document.querySelectorAll('h1,h2,img,video,canvas,[data-motion]')].filter(e=>{const r=e.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0}).slice(0,16).map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return [e.localName,e.id,r.x,r.y,r.width,r.height,s.opacity,s.transform,s.clipPath]})}));
  if(scroller)state.progress=await p.eval(s=>document.querySelector(s).scrollTop,scroller)
  if(Object.keys(tracks).length)state.tracks=await p.eval(map=>{
   const visible=b=>b.width>0&&b.height>0&&b.right>0&&b.left<innerWidth&&b.top<innerHeight&&b.bottom>0
   const sections=[...document.querySelectorAll('[data-section]')].filter(e=>visible(e.getBoundingClientRect())).map(e=>e.dataset.section)
   const registry=window.__wfrTrackNodes??={nodes:new WeakMap(),next:0}
   const result={}
   for(const [id,selector] of Object.entries(map)){
    const el=[...document.querySelectorAll(selector)].find(e=>visible(e.getBoundingClientRect())&&e.checkVisibility({opacityProperty:true,visibilityProperty:true}))
    if(!el)continue
    if(!registry.nodes.has(el))registry.nodes.set(el,++registry.next)
    const b=el.getBoundingClientRect(),x=Math.max(0,Math.floor(b.left)),y=Math.max(0,Math.floor(b.top))
    result[id]={selector,node:registry.nodes.get(el),visible:true,sections,x,y,w:Math.min(innerWidth,Math.ceil(b.right))-x,h:Math.min(innerHeight,Math.ceil(b.bottom))-y}
   }
   return result
  },tracks)
  await p.screenshot({path:join(out,file),quality:80});frames.push({file,trigger,...state});
 }
 await frame('load');await sleep(250);await frame('entry');await sleep(650);await frame('settled');
 const point=await p.eval(sel=>{
  for(const el of document.querySelectorAll(sel)){
   const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
   if(r.width&&r.height&&el.contains(document.elementFromPoint(x,y)))return {x,y};
  }return null;
 },selector);
 if(point&&width>=600){
  await p.send('Input.dispatchMouseEvent',{type:'mouseMoved',...point});await sleep(90);await frame('hover');await sleep(350);await frame('hover-end');
  await p.send('Input.dispatchMouseEvent',{type:'mouseMoved',x:1,y:1});
 }
 for(let i=0;i<steps;i++){await p.wheel(Math.round(height*stride));await frame('scroll');await sleep(300);await frame('rest')}
 const focus=flag('--focus',null),activate=flag('--activate',null);
 if(focus||activate){
  if(activate&&!url.startsWith('file:'))throw Error('--activate is only for local, reversible demos');
  const target=focus||activate;
  await frame('before-focus');
  await p.eval(s=>{document.querySelector(s).scrollIntoView({block:'center',behavior:'instant'});return true},target);
  await frame('focus');await sleep(180);await frame('focus-change');await sleep(750);await frame('focus-rest');
  if(activate){
   await p.eval(s=>{document.querySelector(s).click();return true},activate);
   await frame('action');await sleep(140);await frame('action-change');await sleep(850);await frame('action-rest');
  }
 }
 const events=await p.eval(()=>window.__wfrMotionEvents||[]);
 // Cut from the exact stored frame after recording to avoid delaying transitions.
 if(Object.keys(tracks).length){
  const sheet=await b.newPage({width,height})
  try{
   for(const f of frames){
    if(!Object.keys(f.tracks).length)continue
    const crops=await sheet.eval(async({jpeg,boxes})=>{
     const image=new Image()
     image.src='data:image/jpeg;base64,'+jpeg
     await image.decode()
     const result={}
     for(const [id,b] of Object.entries(boxes)){
      const c=document.createElement('canvas')
      c.width=b.w;c.height=b.h
      c.getContext('2d').drawImage(image,b.x,b.y,b.w,b.h,0,0,b.w,b.h)
      result[id]=c.toDataURL('image/png').split(',')[1]
     }
     return result
    },{jpeg:readFileSync(join(out,f.file),'base64'),boxes:f.tracks})
    for(const [id,bytes] of Object.entries(crops)){
     f.tracks[id].crop=f.file.slice(0,-4)+'-'+id+'.png'
     writeFileSync(join(out,f.tracks[id].crop),Buffer.from(bytes,'base64'))
    }
   }
  }finally{await sheet.close()}
 }
 const study={width,reduced,navigation,hover:width>=600?point:null,frames,events,errors:p.consoleErrors};
 writeFileSync(join(out,'motion.json'),JSON.stringify(study,null,2));
 console.log(frames.length+' samples, '+events.length+' observed animations. Inspect frames for JS, video and canvas. Missing data is unknown.');
}finally{await b.close()}
