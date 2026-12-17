#!/usr/bin/env node
import {Browser} from './lib/cdp.mjs';
import {saveOverlays} from './lib/grid-overlay.mjs';
import {siteRefs,resolveOut} from './lib/paths.mjs';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const [file,...args]=process.argv.slice(2);
const flag=(name,fallback)=>args.includes(name)?args[args.indexOf(name)+1]:fallback;
const stage=flag('--stage','final');
if(!file||!['hero','final'].includes(stage))throw Error('grid-audit.mjs index.html [--stage hero|final] [--config file] [--out dir]');
const cfg=JSON.parse(readFileSync(resolveOut(flag('--config',siteRefs('grid.json'))),'utf8'));
const out=resolveOut(flag('--out',siteRefs('grid',stage)));
mkdirSync(out,{recursive:true});
function geometry(g){
 if(g.tolerance!=null&&(!Number.isFinite(g.tolerance)||g.tolerance<0||g.tolerance>2))throw Error('Use 0–2px tolerance. Document local optical shifts separately.');
 if(g.rules)for(const r of g.rules){
  if(!r.selector?.trim()||[r.start,r.end].some(n=>n!=null&&(!Number.isInteger(n)||n<1||n>g.columns))||(r.start!=null&&r.end!=null&&r.start>r.end))throw Error('Invalid selector or span: '+r.selector);
  if(r.exception!=null&&(typeof r.exception!=='string'||!r.exception.trim()))throw Error('Explain the exception for '+r.selector);
 }
 const {width,columns,margin,gutter,baseline}=g;
 if(![width,columns,margin,gutter,baseline].every(Number.isFinite)||!Number.isInteger(columns)||columns<1||columns>64||margin<0||gutter<0||baseline<1||width<240||width>4096)throw Error('Invalid grid geometry');
 if(g.rows){
  const {height,gap,origin}=g.rows;
  if(![height,gap,origin].every(Number.isFinite)||height<1||gap<0||origin<0)throw Error('Provide rows.height, gap and origin in px');
 }
 if(g.style==='swiss'&&!g.rows)throw Error('Swiss requires horizontal modules per viewport');
 for(const r of g.rules||[])for(const field of ['rowStart','rowEnd','baselineRow']){
  if(r[field]!=null&&(!g.rows||!Number.isInteger(r[field])||r[field]<1))throw Error('Invalid row binding '+field);
 }
 const unit=(width-2*margin-(columns-1)*gutter)/columns;
 if(unit<=0)throw Error('Grid exceeds viewport');
 const starts=Array.from({length:columns},(_,i)=>margin+i*(unit+gutter));
 const ends=starts.map(x=>x+unit);
 return {...g,starts,ends,axes:[...new Set([...starts,...ends])].sort((a,b)=>a-b)};
}
function measure({g,stage}){
 const issues=[],measurements=[],exceptions=[];
 const box=e=>{const b=e.getBoundingClientRect();return {x:b.left+scrollX,y:b.top+scrollY,w:b.width,h:b.height}};
 const visible=e=>e.getClientRects().length&&e.getBoundingClientRect().width>0&&getComputedStyle(e).visibility!=='hidden';
 const tol=g.tolerance??2;
 const add=(b,message)=>issues.push({...b,message});
 const near=(a,b)=>Math.abs(a-b)<=tol;
 const fallback={x:0,y:0,w:g.width,h:40};
 if(Math.abs(innerWidth-g.width)>tol)add(fallback,'Viewport mismatch: '+innerWidth+' expected '+g.width);
 const select=(sel,root=document)=>[...root.querySelectorAll(sel)].filter(visible);
 const active=g.rules.filter(r=>stage==='final'||r.hero);
 if(!active.length)add(fallback,'No rules for '+stage);
 for(const r of active){
  const nodes=select(r.selector);
  if(!nodes.length&&!r.optional)add(fallback,'Missing '+r.selector);
  const boxes=nodes.map(box);
  boxes.forEach((b,i)=>{
   const el=nodes[i],label=r.selector+' #'+(i+1);
   measurements.push({label,...b});
   const test=(v,expected,key)=>{if(!near(v,expected))add(b,label+' '+key+' '+v.toFixed(1)+' expected '+expected)};
   if(r.exception){exceptions.push({label,reason:r.exception});return}
   if(g.rows){
    const {origin,height,gap}=g.rows;
    const y=n=>origin+(n-1)*(height+gap)+(r.rowShift||0)+i*(r.rowStep||0)*(height+gap);
    if(r.rowStart)test(b.y,y(r.rowStart),'top row');
    if(r.rowEnd)test(b.y+b.h,y(r.rowEnd)+height,'bottom row');
    if(r.baselineRow){
     // A zero-size inline block sits on the baseline of its containing line.
     const marker=document.createElement('span');
     marker.style.cssText='display:inline-block!important;vertical-align:baseline!important;width:0!important;height:0!important;padding:0!important;border:none!important;margin:0!important';
     el.prepend(marker);
     try{test(box(marker).y,y(r.baselineRow)+(r.baselineOffset??height),'first baseline')}finally{marker.remove()}
    }
   }
   if(r.start!=null)test(b.x,g.starts[r.start-1]+(r.shift??0),'left');
   if(r.end!=null)test(b.x+b.w,g.ends[r.end-1]+(r.endShift??0),'right');
   if(r.top!=null)test(b.y,r.top,'top');
   if(r.rhythm){const n=(b.y-(r.origin??0))/g.baseline;test(n*g.baseline,Math.round(n)*g.baseline,'baseline offset')}
   if(r.ratio!=null)test(b.w,b.h*r.ratio,'image width at target ratio');
   for(const [prop,target] of Object.entries(r.css??{}))test(parseFloat(getComputedStyle(el).getPropertyValue(prop)),target,prop);
   // Compare rendered text ranges, since grid boxes can touch without the text touching.
   if(r.textGap){
    const rects=node=>{
     const range=document.createRange(), walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT), result=[];
     for(let t=walker.nextNode();t;t=walker.nextNode())if(t.nodeValue.trim()){
      range.selectNodeContents(t);
      result.push(...Array.from(range.getClientRects()).filter(x=>x.width&&x.height));
     }
     return result;
    };
    const peers=select(r.textGap.to);
    if(!peers.length||!Number.isFinite(r.textGap.min)||r.textGap.min<0)add(b,label+' invalid textGap or missing peer');
    const left=rects(el);
    for(const peer of peers){
     if(peer===el)continue;
     const right=rects(peer);
     let gap=Infinity;
     for(const a of left)for(const c of right){
      if(Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top)<Math.min(a.height,c.height)*.4)continue;
      gap=Math.min(gap,Math.max(c.left-a.right,a.left-c.right));
     }
     if(gap<r.textGap.min)add(b,label+' text to '+r.textGap.to+' gap '+gap.toFixed(1)+' below '+r.textGap.min);
    }
   }
   if(r.sameWidth)test(b.w,boxes[0].w,'repeat width');
   if(r.align){
    const aligned=select(r.align,el);
    if(!aligned.length)add(b,label+' missing alignment target '+r.align);
    for(const child of aligned)test(box(child).x,b.x+(r.inset??0),'caption axis');
   }
   if(i&&r.gap!=null){
    const prev=boxes[i-1];
    const delta=r.axis==='x'?b.x-prev.x-prev.w:b.y-prev.y-prev.h;
    test(delta,r.gap,'gap');
   }
   if(r.nested){
    const kids=select(r.nested.selector,el).map(box);
    const {columns:n,gutter:gap}=r.nested;
    const w=(b.w-gap*(n-1))/n;
    if(!kids.length||!Number.isInteger(n)||n<1||!(w>0))add(b,label+' invalid or empty nested grid');
    kids.forEach((k,j)=>{test(k.x,b.x+(j%n)*(w+gap),'nested axis');test(k.w,w,'nested width')});
   }
  });
 }
 if(g.style==='swiss'){
  const bound=active.filter(r=>!r.exception&&select(r.selector).length&&(r.rowStart||r.rowEnd||r.baselineRow));
  if(new Set(bound.map(r=>r.selector)).size<2)add(fallback,'Swiss needs two distinct horizontal anchors on the first screen');
 }
 if(!measurements.length||!active.some(r=>!r.exception&&(r.start||r.end)&&select(r.selector).length))add(fallback,'No measured outer axes');
 if(document.documentElement.scrollWidth>g.width+tol)add(fallback,'Horizontal overflow');
 for(const e of select('main,header,footer,[data-section],img,h1,h2,h3,p,button')){
  const b=box(e);
  if(b.x < -tol||b.x+b.w>g.width+tol)add(b,'Outside viewport '+e.localName);
  if(e.clientWidth>0&&e.scrollWidth>e.clientWidth+tol&&['hidden','clip'].includes(getComputedStyle(e).overflowX))add(b,'Clipped '+e.localName);
 }
 return {height:document.documentElement.scrollHeight,issues,measurements,exceptions};
}
if(!Array.isArray(cfg.views)||!cfg.views.some(v=>v.width<=480)||!cfg.views.some(v=>v.width>=1100))throw Error('Provide phone and desktop views');
if(new Set(cfg.views.map(v=>v.width)).size!==cfg.views.length)throw Error('Duplicate viewport width');
const views=cfg.views.map(view=>geometry({...view,style:cfg.style,rules:[...(cfg.rules??[]),...(view.rules??[])]}));
const browser=await Browser.launch();
try{
 for(const g of views){
  const ref=g.reference?geometry(g.reference):null;
  const page=await browser.newPage({width:g.width,height:g.viewportHeight??(g.width<600?844:900),mobile:g.width<600,reducedMotion:true});
  try{
   await page.goto(/^https?:\/\//.test(file)?file:pathToFileURL(resolveOut(file)).href);
   await page.eval(async()=>{await document.fonts.ready;scrollTo(0,0);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
   const result=await page.eval(measure,{g,stage});
   const report={...g,reference:ref,stage,...result};
   writeFileSync(join(out,g.width+'.json'),JSON.stringify(report,null,2));
   await saveOverlays(page,report,out,ref?.image?siteRefs(ref.image):null);
   console.log(g.width,result.measurements.length+' measured',result.issues.length+' issues',result.exceptions.length+' exceptions');
   for(const item of result.issues)console.log('  '+item.message);
   if(result.issues.length)process.exitCode=1;
  }finally{await page.close()}
 }
}finally{await browser.close()}
