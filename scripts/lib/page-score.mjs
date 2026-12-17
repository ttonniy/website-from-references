import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
const need=(v,msg)=>{if(!v)throw Error(msg)}
const words=x=>typeof x==='string'&&x.trim().length>0
const fields=(x,keys)=>keys.every(k=>words(x?.[k]))
const keyed=x=>x.trim().toLowerCase().replace(/\s+/g,' ')
const ids=['S1','S2','S3','S4','S5']
export const digest=path=>createHash('sha256').update(readFileSync(path)).digest('hex')

export function pagePlan(plan,lock){
 const story=plan.story
 need(Array.isArray(story)&&story.length,'Map the reading order in transfer.json story')
 const names=new Set()
 let streak=0,previous
 for(const s of story){
  need(fields(s,['id','role','layout','scale','density','phone'])&&/^[a-z0-9_-]+$/i.test(s.id)&&!names.has(s.id),'Give each section a unique id, role, layout, scale, density and phone plan')
  names.add(s.id)
  streak=previous===keyed(s.layout)?streak+1:1
  previous=keyed(s.layout)
  need(streak<3||words(s.repeatReason),'Vary the repeated layout or explain the shared comparison in '+s.id)
 }
 need(names.has(plan.peak)&&words(plan.peakReason),'Identify the visual high point and its purpose')
 for(const id of ids)need(names.has(plan[id].section),id+' needs its story section')
 const idea=plan.signature
 need(fields(idea,['idea','purpose','alternative']),'Consider one meaningful movement and a still alternative')
 const moving=lock.selected.filter(x=>x.moving)
 for(const ref of moving){
  const mapped=ids.some(id=>plan[id].aspect==='motion'&&plan[id].refs.includes(ref.id)&&lock.motion>=2)
  need(mapped||fields(idea.omit?.[ref.id],['constraint','replacement']),'Explain the specific conflict and replacement for motion in '+ref.id)
 }
 if(lock.motion>=2){
  const t=plan[idea.decision]
  need(ids.includes(idea.decision)&&t?.aspect==='motion'&&fields(t,['trigger','reduced'])&&fields(idea,['start','change','end','phone']),'Bind the signature to a motion decision, three states and mobile behaviour')
 }else need(words(idea.reason),'Why is the still or feedback-only solution better here?')
}

// This function is serialised into the page by the bundled CDP client.
export function sectionGeometry(targets){
 const elements=[...document.querySelectorAll('[data-section]')].filter(el=>el.offsetHeight&&el.getBoundingClientRect().width)
 const sections=elements.map(el=>{
  const box=el.getBoundingClientRect()
  const heading=el.querySelector('h1,h2,h3')
  const media=el.querySelector('img,video,canvas,figure')
  const left=node=>node?Math.round(node.getBoundingClientRect().left/innerWidth*10):null
  return {id:el.dataset.section,y:Math.round(box.y+scrollY),height:Math.round(box.height),titleX:left(heading),mediaX:left(media),titlePx:heading?parseFloat(getComputedStyle(heading).fontSize):null,characters:el.innerText.trim().length}
 })
 const owners={}
 for(const [id,selector] of Object.entries(targets)){
  const el=[...document.querySelectorAll(selector)].find(e=>{const b=e.getBoundingClientRect();return b.width&&b.height&&b.right>0&&b.left<innerWidth&&b.bottom>0&&e.checkVisibility({opacityProperty:true,visibilityProperty:true})})
  owners[id]=el?.closest('[data-section]')?.dataset.section
 }
 const repeats=[]
 for(let i=2;i<sections.length;i++){
  const group=sections.slice(i-2,i+1)
  if(group.every(x=>x.titleX!==null&&x.titleX===group[0].titleX&&x.mediaX===group[0].mediaX&&Math.abs(x.titlePx-group[0].titlePx)<3))repeats.push(group.map(x=>x.id))
 }
 return {sections,owners,repeats}
}

export function reviewPage(root,plan,lock,view,result,evidence){
 const base='implementation/final/'
 const file=base+result.width+'.jpg'
 need(view.capture===result.capture&&digest(evidence(root,file))===view.capture,'Review the current screenshot and copy its capture hash')
 need(fields(view,['rhythm','peak'])&&(!result.repeats.length||words(view.repetition)),'Review scale, pacing, peak and detected repetitions on '+view.id)
 for(const id of ids){
  const t=plan[id],note=view.comparison?.[id]
  need(fields(note,['difference','effect'])&&note.verdict==='pass',id+' needs a visible comparison and effect on '+view.id)
  for(const ref of t.refs){
   const image=note.frames?.[ref]
   need(words(image)&&image.startsWith('refs/'+ref+'/')&&/\.(jpe?g|png|webp|avif)$/i.test(image),id+' needs a frame for '+ref)
   evidence(root,image)
  }
 }
 if(lock.motion<2)return
 for(const mode of ['normal','reduced']){
  const dir=base+(view.id==='mobile'?'mobile-':'')+mode+'/'
  const capture=JSON.parse(readFileSync(join(root,dir,'motion.json'),'utf8'))
  need(capture.width===result.width&&capture.reduced===(mode==='reduced')&&!capture.errors?.length,'Capture the correct width and motion mode without errors')
  const files=view.sequence?.[mode]
  need(Array.isArray(files)&&files.length>=(mode==='normal'?3:2),'Cite ordered motion frames for '+dir)
  let last=-1
  const hashes=new Set()
  for(const file of files){
   const i=capture.frames.findIndex(f=>f.file===file)
   need(i>last,'Cite distinct frames in order for '+dir)
   hashes.add(digest(evidence(root,dir+file)))
   last=i
  }
  need(mode==='reduced'||hashes.size>1,'Normal motion frames are identical')
 }
 need(fields(view.sequence,['trigger','change','landing','fallback']),'Describe actual timing, landing and reduced state')
}
