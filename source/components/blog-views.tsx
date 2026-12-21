'use client';

import {useEffect,useState,useSyncExternalStore} from 'react';
import {BlogViewBadge} from './blog-view-badge';
import {useSiteLanguage} from './site-language';

// GitHub Pages serves static files; the Site Worker owns the shared counter.
const endpoint='https://pangolinlab.vincentlyu.chatgpt.site/api/blog/views';
const requestOptions={cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'} as const;
const refreshInterval=60_000;
const cooldown=30*60_000;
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
function trackRead(slug:string){
  const key='pangolin:read:'+slug;
  async function record(){
    let previous:string|null=null;
    const now=Date.now();
    try{
      previous=localStorage.getItem(key);
      if(previous&&now-Number(previous)<cooldown) return;
      localStorage.setItem(key,String(now));
    }catch{/* The current visit still counts when storage is disabled. */}
    try{
      const res=await fetch(endpoint,{...requestOptions,method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({slug})});
      if(!res.ok) throw new Error('Could not record read');
      const data=await res.json() as {views:number;slug:string};
      if(data.slug===slug&&Number.isSafeInteger(data.views)&&data.views>=1){
        counts={...(counts||{}),[slug]:Math.max(counts?.[slug]||0,data.views)};
        emit();
        load();
      }
    }catch{
      try{
        if(localStorage.getItem(key)===String(now)){
          if(previous===null) localStorage.removeItem(key);
          else localStorage.setItem(key,previous);
        }
      }catch{/* Storage is optional. */}
    }
  }
  if(navigator.locks) void navigator.locks.request(key,record).catch(()=>{});
  else void record();
}
export function BlogReadTracker({slug}:{slug:string}){
  useEffect(()=>{
    let timer:number|undefined;
    let sent=false;
    function check(){
      window.clearTimeout(timer);
      if(document.hidden||sent) return;
      timer=window.setTimeout(()=>{
        if(document.hidden||sent) return;
        sent=true;
        trackRead(slug);
      },5_000);
    }
    check();
    document.addEventListener('visibilitychange',check);
    return ()=>{window.clearTimeout(timer);document.removeEventListener('visibilitychange',check);};
  },[slug]);
  return null;
}
export function BlogArticleViews({slug,initial}:{slug:string;initial:number|null}){
  const data=useBlogViews();
  const {locale}=useSiteLanguage();
  return <><BlogReadTracker slug={slug}/><BlogViewBadge total={data&&Object.hasOwn(data,slug)?data[slug]:initial??(data?0:null)} locale={locale}/></>;
}
