'use client';

import {useEffect,useSyncExternalStore} from 'react';
import {BlogViewBadge} from './blog-view-badge';
import {useSiteLanguage} from './site-language';
import {startBlogRead,type ReadResult} from '@/lib/blog-read-tracker';

// GitHub Pages serves static files; the Site Worker owns the shared counter.
const endpoint='https://pangolinlab.vincentlyu.chatgpt.site/api/blog/views';
const requestOptions={cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'} as const;
const refreshInterval=60_000;
type Counts=Record<string,number>;
let counts:Counts|null=null;
let inflight:Promise<void>|null=null;
let loadedAt=0;
const listeners=new Set<()=>void>();
function snapshot(){return counts;}
function serverSnapshot(){return null;}
function emit(){for(const listener of listeners) listener();}
function subscribe(listener:()=>void){
  listeners.add(listener);
  return ()=>{listeners.delete(listener);};
}
function load(){
  if(inflight||Date.now()-loadedAt<refreshInterval) return;
  inflight=fetch(endpoint,requestOptions)
    .then(async res=>{
      if(!res.ok) return;
      const data=await res.json() as {views:Counts};
      if(!data.views||typeof data.views!=='object'||Array.isArray(data.views)) return;
      counts={...data.views,...Object.fromEntries(Object.entries(counts||{}).map(([slug,n])=>[slug,Math.max(n,data.views[slug]||0)]))};
      loadedAt=Date.now();
      emit();
    })
    .catch(()=>{})
    .finally(()=>{inflight=null;});
}
export function useBlogViews(){
  const data=useSyncExternalStore(subscribe,snapshot,serverSnapshot);
  useEffect(()=>{
    load();
    function wake(){if(!document.hidden) load();}
    document.addEventListener('visibilitychange',wake);
    const tick=window.setInterval(wake,refreshInterval);
    return ()=>{document.removeEventListener('visibilitychange',wake);window.clearInterval(tick);};
  },[]);
  return data;
}
async function trackRead(slug:string,visitId:string):Promise<ReadResult>{
  try{
    const res=await fetch(endpoint,{...requestOptions,method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({slug,visitId})});
    if(!res.ok) return res.status===429||res.status>=500?'retry':'stop';
    const data=await res.json() as {views:number;slug:string};
    if(data.slug!==slug||!Number.isSafeInteger(data.views)||data.views<1) return 'retry';
    counts={...(counts||{}),[slug]:Math.max(counts?.[slug]||0,data.views)};
    emit();
    // The confirmed increment is visible immediately; refresh the shared list.
    loadedAt=0;
    load();
    return 'ok';
  }catch{return 'retry';}
}
export function BlogReadTracker({slug}:{slug:string}){
  useEffect(()=>{
    const tracker=startBlogRead({
      send:visitId=>trackRead(slug,visitId),
      newVisitId:()=>crypto.randomUUID(),
      visible:()=>!document.hidden,
      setTimer:(fn,ms)=>window.setTimeout(fn,ms),
      clearTimer:id=>window.clearTimeout(id),
    });
    const onPageShow=(event:PageTransitionEvent)=>{if(event.persisted) tracker.restart();};
    document.addEventListener('visibilitychange',tracker.check);
    window.addEventListener('pageshow',onPageShow);
    return ()=>{
      tracker.dispose();
      document.removeEventListener('visibilitychange',tracker.check);
      window.removeEventListener('pageshow',onPageShow);
    };
  },[slug]);
  return null;
}
export function BlogArticleViews({slug,initial}:{slug:string;initial:number|null}){
  const data=useBlogViews();
  const {locale}=useSiteLanguage();
  return <><BlogReadTracker slug={slug}/><BlogViewBadge total={data&&Object.hasOwn(data,slug)?data[slug]:initial??(data?0:null)} locale={locale}/></>;
}
