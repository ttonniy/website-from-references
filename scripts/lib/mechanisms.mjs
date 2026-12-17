// A reference earns credit for the behaviour or relationship that made it worth choosing.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
const need=(v,msg)=>{if(!v)throw Error(msg)}
const text=v=>typeof v==='string'&&v.trim().length>0
const fields=(x,...keys)=>keys.every(k=>text(x?.[k]))
const different=a=>new Set(a.map(x=>String(x).trim().toLowerCase())).size===a.length
const sha=path=>createHash('sha256').update(readFileSync(path)).digest('hex')
const read=(root,dir)=>JSON.parse(readFileSync(join(root,dir,'motion.json'),'utf8'))
const product=d=>d.style==='product'&&d.surface!=='app'
export function surfaceFit(d,r){
 if(!product(d))return true
 if(d.source==='search'&&/weeksync[.-]app/i.test([r.id,r.url,r.name].join(' ')))return false
 return r.surface==='product-site'&&fields(r.productEvidence,'object','demonstration','decision')
}
function ordered(capture,files,trigger){
 need(Array.isArray(files)&&files.length>=3&&different(files),'Choose three distinct frames in order')
 let last=-1
 const rows=files.map(file=>{
  const i=capture.frames.findIndex(f=>f.file===file)
  need(i>last,'Missing or out-of-order frame '+file)
  last=i
  return capture.frames[i]
 })
 if(trigger==='scroll'){
  const pos=rows.map(f=>f.progress??f.scrollY)
  need(pos.every((x,i)=>Number.isFinite(x)&&(!i||x>pos[i-1]))&&rows.some(f=>/scroll|rest|step/.test(f.trigger)),'Scroll needs distinct measured positions')
 }else{
  const match={entry:/^(load|entry|settled)$/,focus:/focus/,action:/action/,hover:/hover/}[trigger]
  need(match&&rows.some(f=>match.test(f.trigger)),'Missing trigger '+trigger)
  if(trigger==='entry')need(rows.every(f=>match.test(f.trigger)),'Entry evidence cannot include unrelated scroll')
 }
 return rows
}
export function lockDevices(root,d,r,evidence){
 need(surfaceFit(d,r),r.id+' needs a product presentation with a visible outcome and decision')
 const a=r.devices
 need(fields(r,'removalTest','sameStyleReason'),'Identify what collapses if the main idea disappears and why this fits '+d.style)
 need(['single','sequence','ensemble'].includes(r.pattern)&&Array.isArray(a)&&a.length>=1&&a.length<=3&&
  (r.pattern==='ensemble'?a.length>=2:a.length===1),r.id+' identify one defining mechanism or a coherent ensemble')
 need(different(a.map(x=>x.key))&&different(a.map(x=>x.invariant)),r.id+' duplicate device')
 // Previously reviewed cases have specific selection reasons. Never downgrade them to filler.
 const identity=[r.id,r.url,r.name].join(' ').toLowerCase()
 if(d.source==='search'&&product(d)){
  if(/thewatch[.-]60fps[.-]fr/.test(identity))need(r.pattern==='sequence','The Watch requires a changing object across the scroll journey')
  if(/butter[.-]video/.test(identity))need(r.pattern==='ensemble'&&a.some(x=>x.zone==='opening'&&['image','composition'].includes(x.aspect))&&a.some(x=>x.zone==='body'&&['type','composition'].includes(x.aspect))&&a.some(x=>x.aspect==='motion'),'Butter needs the opening object, body typography and movement together')
 }
 if(d.source==='search'&&d.style==='swiss'&&/rendez-vous[.-]franceclat/.test(identity))need(a.some(x=>x.aspect==='motion')&&a.some(x=>['type','composition'].includes(x.aspect)),'Francéclat needs typographic choreography and composition')
 if(r.pattern==='sequence')need(a[0].zone==='across'&&a[0].aspect==='motion'&&a[0].trigger==='scroll','A continuous scroll sequence must survive as motion')
 if(r.pattern==='ensemble')need(a.some(x=>x.zone!=='opening')&&new Set(a.map(x=>x.aspect)).size>=2,'An ensemble needs distinct contributions beyond the opening')
 for(const x of a){
  const k=r.id+'/'+x.key
  need(/^[a-z][a-z0-9-]*$/.test(x.key)&&fields(x,'key','aspect','invariant','loss')&&['opening','body','across'].includes(x.zone),'Describe invariant, loss and zone for '+k)
  need(['composition','type','image','rhythm','motion','interaction'].includes(x.aspect),'Unknown device aspect '+k)
  need(Array.isArray(x.frames)&&x.frames.length>0&&x.frames.every(f=>text(f)&&/\.(jpe?g|png|webp|avif)$/i.test(f)),'Cite source frames for '+k)
  const dir='refs/'+r.id+'/'
  for(const file of x.frames)evidence(root,dir+file)
  if(x.zone==='body')need(x.frames.some(f=>!f.includes('fold.')),'Cite a body frame for '+k)
  if(x.aspect!=='motion'){need(x.zone!=='across'||x.frames.length>=2,'An across-page relationship needs two frames');continue}
  need(r.moving===true&&d.motion>=2&&fields(x,'subject','trigger'),'Incompatible motion. Reselect the reference or respect a supplied lower ceiling and disclose loss.')
  need(x.frames.every(f=>f.startsWith('motion/')),'Use recorded motion frames for '+k)
  evidence(root,dir+'motion/motion.json')
  const capture=read(root,dir+'motion')
  need(!capture.reduced,'Use normal motion as the reference')
  ordered(capture,x.frames.map(f=>f.slice(7)),x.trigger)
  need(new Set(x.frames.map(f=>sha(evidence(root,dir+f)))).size>=2,'Identical source frames cannot establish motion')
 }
 if(r.moving&&!a.some(x=>x.aspect==='motion'))need(fields(r,'secondaryMotionReason'),'Explain why movement is incidental for '+r.id)
}
export function mapDevices(plan,lock){
 const bindings=[]
 for(const ref of lock.selected){
  const taken=new Set()
  for(const device of ref.devices){
   const key=ref.id+'/'+device.key
   const id=plan.bindings?.[key],t=plan[id]
   need(/^S[1-5]$/.test(id)&&!taken.has(id)&&t?.refs?.includes(ref.id)&&t.aspect===device.aspect,'Missing or incompatible transfer '+key)
   taken.add(id)
   if(device.zone!=='across')need(Boolean(t.hero)===(device.zone==='opening'),'Wrong page zone for '+key)
   if(device.aspect==='motion'){
    need(t.event===device.trigger&&fields(t,'subject','trigger','reduced'),'Preserve subject, trigger and fallback for '+key)
    if(ref.pattern==='sequence'){
     const order=plan.story.map(s=>s.id)
     need(Array.isArray(t.beats)&&t.beats.length>=3&&t.beats.every(b=>fields(b,'section','state')&&order.includes(b.section))&&different(t.beats.map(b=>b.state)),'Show three distinct states of the same subject for '+key)
     const indices=t.beats.map(b=>order.indexOf(b.section))
     need(indices[0]===order.indexOf(t.section)&&indices.at(-1)>indices[0]&&indices.every((n,i)=>!i||n>=indices[i-1]),'Continue the subject into a later story section for '+key)
    }
   }
   bindings.push({key,id,t,device,ref})
  }
 }
 const primary=bindings.filter(b=>b.device.aspect==='motion'&&b.ref.id===lock.lead)
 const motion=primary.length?primary:bindings.filter(b=>b.device.aspect==='motion')
 if(motion.length)need(motion.some(b=>b.id===plan.signature.decision),'The signature must implement a defining motion, prioritising the lead')
 return bindings
}
export function reviewDevices(root,plan,lock,view,result,evidence){
 for(const {key,id,t,device,ref} of mapDevices(plan,lock)){
  const note=view.comparison[id]
  const source=note.frames[ref.id]
  need(device.frames.some(f=>source==='refs/'+ref.id+'/'+f),'Wrong source frame for '+key)
  const proof=note.devices?.[key]
  need(fields(proof,'preserved','lostIfRemoved')&&proof.match===true,'Recheck the defining relationship for '+key)
  if(device.aspect!=='motion')continue
  const path='implementation/final/'+(view.id==='mobile'?'mobile-':'')+'normal/'
  const cap=read(root,path)
  const rows=ordered(cap,proof.frames,device.trigger)
  const selector=view.id==='mobile'&&t.mobileSelector||t.selector
  const states=rows.map(f=>f.tracks?.[id])
  need(states.every(s=>s?.selector===selector&&s.visible&&s.crop),'Capture the actual motion subject '+id+' on '+view.id)
  need(rows.every((f,i)=>states[i].crop===f.file.slice(0,-4)+'-'+id+'.png'),'Use crops from the cited frames')
  const hashes=states.map(s=>sha(evidence(root,path+s.crop)))
  need(new Set(hashes).size>=2,'Unchanged subject for '+key)
  need(Array.isArray(proof.states)&&proof.states.length===rows.length&&proof.states.every(text)&&different(proof.states),'Describe each observed state for '+key)
  if(ref.pattern==='sequence'){
   need(new Set(states.map(s=>s.node)).size===1&&new Set(hashes).size>=3,'Track the same changing subject across the page')
   need(t.beats.length===states.length&&t.beats.every((b,i)=>states[i].sections.includes(b.section)),'Match each scroll beat with its visible story section')
  }
 }
}
