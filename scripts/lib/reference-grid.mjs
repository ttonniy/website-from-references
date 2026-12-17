// Serialized into a live reference page. All geometry is in CSS pixels.
export function referenceGrid(){
 const width=innerWidth, groups=[],horizontal=[],tracks=[],spaces=[],lines=[],ratios=[];
 const cluster=(list,n,key)=>{
  if(!Number.isFinite(n))return;
  let hit=list.find(a=>Math.abs(a.px-n)<=2);
  if(!hit){hit={px:Math.round(n),count:0,samples:[]};list.push(hit)}
  hit.count++;
  if(hit.samples.length<4&&!hit.samples.includes(key))hit.samples.push(key);
 };
 for(const el of [...document.querySelectorAll('header,nav,main,footer,section,article,figure,img,h1,h2,h3,p,ul,div')].slice(0,1600)){
  const r=el.getBoundingClientRect();
  if(r.width<36||r.height<10||r.right<0||r.left>width||r.bottom<0)continue;
  const s=getComputedStyle(el);
  if(s.visibility==='hidden'||s.display==='none'||+s.opacity===0)continue;
  const key=(el.closest('header,footer,section,article,main')?.localName??'body')+' '+el.localName;
  if(r.width>=width*.1&&r.height>=14){
   cluster(horizontal,r.top+scrollY,key+' top');
   cluster(horizontal,r.bottom+scrollY,key+' bottom');
  }
  if(r.left>=0&&r.right<=width+2&&r.width<width-3){
   cluster(groups,r.left,key);cluster(groups,r.right,key);
  }
  if(s.display.includes('grid')&&tracks.length<24)tracks.push({key,x:r.x,y:r.y+scrollY,width:r.width,tracks:s.gridTemplateColumns.slice(0,220),gap:s.columnGap});
  for(const v of [s.marginTop,s.marginBottom,s.paddingTop,s.paddingBottom,s.rowGap])if(parseFloat(v)>0)cluster(spaces,parseFloat(v),key);
  if(el.matches('p,h1,h2,h3'))cluster(lines,parseFloat(s.lineHeight),key);
  if(el.matches('img')&&ratios.length<16)ratios.push({x:r.x,y:r.y+scrollY,ratio:+(r.width/r.height).toFixed(3),fit:s.objectFit});
 }
 const top=a=>a.sort((x,y)=>y.count-x.count).slice(0,20);
 const axes=top(groups).filter(a=>a.count>1);
 const margins=axes.filter(a=>a.px<width*.24&&axes.some(b=>Math.abs(b.px+a.px-width)<=2)).map(a=>a.px);
 const candidates=[];
 for(const margin of new Set([...margins,0]))for(const columns of [2,3,4,5,6,8,10,12,16])for(const gutter of new Set([0,8,12,16,20,24,32,40,...tracks.map(t=>parseFloat(t.gap)).filter(Number.isFinite)])){
  const unit=(width-2*margin+gutter)/columns-gutter;
  if(unit<16)continue;
  const hits=axes.filter(a=>{
   const step=unit+gutter,x=a.px-margin;
   return x>=-2&&x<=width-2*margin+2&&[x,x+gutter].some(v=>Math.abs(v-Math.round(v/step)*step)<=2);
  });
  if(hits.length>=3)candidates.push({columns,margin,gutter,hits:hits.length,score:hits.reduce((n,h)=>n+Math.min(5,h.count),0)-columns*.15});
 }
 const horizontalAxes=top(horizontal).filter(x=>x.count>1).map(x=>x.px).sort((a,b)=>a-b);
 const steps=[];
 for(let i=1;i<horizontalAxes.length;i++)cluster(steps,horizontalAxes[i]-horizontalAxes[i-1],'axis interval');
 return {width,axes,horizontalAxes,rowIntervals:top(steps),tracks,spacing:top(spaces),lineHeights:top(lines),ratios,hypotheses:candidates.sort((a,b)=>b.score-a.score).slice(0,5)};
}
