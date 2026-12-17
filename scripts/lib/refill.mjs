import {existsSync,readFileSync} from 'node:fs'
import {siteRefs} from './paths.mjs'
const sources={
 'css design awards':['cssdesignawards.com','sites'],
 'the fwa':['thefwa.com','cases'],
 'siteinspire':['siteinspire.com','websites'],
 'studio portfolio':[null,'case study web design']
}
const signals={swiss:'modular grid typography',editorial:'editorial art direction photography',product:'product demonstration',immersive:'immersive narrative',expressive:'expressive kinetic typography',business:'corporate services'}
export function refill(profile,sector,quality){
 if(!Object.hasOwn(signals,profile))throw Error('Choose a style before refill')
 const queries=Object.entries(sources).filter(([s])=>!quality.sources.includes(s)||quality.sources.length>=3).flatMap(([source,[host,kind]])=>
 [sector||'design',''].map(subject=>({source,query:[host?'site:'+host:'',kind,signals[profile],subject].filter(Boolean).join(' ')})))
 return {profile,quality,needed:{sites:Math.max(0,15-quality.count),sources:Math.max(0,3-quality.sources.length)},queries:quality.ok?[]:queries}
}
export function imported(profile){
 const file=siteRefs('discoveries.json')
 if(!profile)return []
 const library=JSON.parse(readFileSync(new URL('../../library/cases.json',import.meta.url),'utf8'))
 const additional=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):[]
 const ids=new Set()
 return [...library,...additional].filter(x=>x.style===profile).map(x=>{
  const url=new URL(x.url),proof=new URL(x.proof)
  const host=sources[x.source]?.[0]
  if(!Object.hasOwn(sources,x.source)||!/^ext-[a-z0-9-]+$/.test(x.id)||ids.has(x.id)||
   [url,proof].some(u=>u.protocol!=='https:'||u.username||u.password)||proof.pathname==='/'||
   (host&&proof.hostname!==host&&!proof.hostname.endsWith('.'+host))||
   x.url===x.proof||x.checked!==true||![x.name,x.kind,x.idea,x.archetype].every(s=>typeof s==='string'&&s.trim()))
    throw Error('Invalid or unconfirmed external case '+x.id)
  ids.add(x.id)
  return {...x,mood:[profile]}
 })
}
