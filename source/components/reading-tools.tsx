'use client';

import {useSiteLanguage} from '@/components/site-language';
import {useEffect,useRef,useState} from 'react';
import {ArrowUp,ArrowUpToLine,Check,Link as LinkIcon} from 'lucide-react';
import {usePathname} from 'next/navigation';
import './reading-tools.css';

type Module={element:HTMLElement;label:string;id:string};
type ReadingState={visible:boolean;dock:boolean;progress:number;label:string;moduleTop:boolean};
const empty:ReadingState={visible:false,dock:false,progress:0,label:'正文',moduleTop:false};
const scopes=['[data-reading-root]','.hbor-detail, .hb-reader, .kurate-reader-body, .kurate-original','main.bench-overview, main.kurate-page'];
const visible=(element:HTMLElement)=>element.getClientRects().length>0&&!element.closest('[hidden], [aria-hidden="true"]');
const title=(element:HTMLElement)=>element.dataset.readingLabel||element.getAttribute('aria-label')||(element.getAttribute('aria-labelledby')?document.getElementById(element.getAttribute('aria-labelledby')!)?.textContent?.trim():'')||element.querySelector('h2,h3,h1,header strong,.hbor-rubric-heading>span')?.textContent?.trim()||'正文';
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Tracks the displayed reading module, including asynchronously loaded cases and tabs. */
export function ReadingTools(){
  const {locale,tr}=useSiteLanguage();

  const pathname=usePathname();
  const [state,setState]=useState<ReadingState>(empty);
  const [notice,setNotice]=useState('');
  const [manualLink,setManualLink]=useState('');
  const model=useRef<{root:HTMLElement|null;active:Module|null;offset:number}>({root:null,active:null,offset:100});
  const pulse=useRef<HTMLElement|null>(null);
  const pulseTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const noticeTimer=useRef<ReturnType<typeof setTimeout>|null>(null);

  useEffect(()=>{
    setNotice('');setManualLink('');
    let frame=0,root:HTMLElement|null=null,modules:Module[]=[];
    const previousLinks=new Map<HTMLElement,string|undefined>();
    const resize=new ResizeObserver(()=>schedule(false));
    let rescan=true;
    function schedule(scan:boolean){rescan ||= scan;if(!frame)frame=requestAnimationFrame(update);}
    function update(){
      frame=0;
      if(rescan){
        rescan=false;
        const next=scopes.map(selector=>Array.from(document.querySelectorAll<HTMLElement>(selector)).find(visible)).find(Boolean)??null;
        resize.disconnect();root=next;
        const header=document.querySelector<HTMLElement>('.site-header');if(header)resize.observe(header);
        if(root)resize.observe(root);
        if(root){
          const explicit=Array.from(root.querySelectorAll<HTMLElement>('[data-reading-section]')).filter(visible);
          const fallback=Array.from(root.querySelectorAll<HTMLElement>('section[id], section[aria-label], [role="tabpanel"], .deep-evidence-card, .kurate-record-block, .hb-rubric, .hbor-rubrics>li, .hbor-messages>.hbor-message')).filter(visible);
          // Explicit article chapters take precedence over nested evidence/quote markup.
          modules=(explicit.length?explicit:fallback).map(element=>({element,label:title(element),id:element.id}));
          for(const module of modules)resize.observe(module.element);
        }else modules=[];
      }
      const header=document.querySelector<HTMLElement>('.site-header');
      let offset=(header?.getBoundingClientRect().height??80)+16;
      root?.querySelectorAll<HTMLElement>('.hbor-views,.hb-reader-tools,.hb-tabs').forEach(element=>{
        if(visible(element)&&getComputedStyle(element).position==='sticky')offset+=element.getBoundingClientRect().height;
      });
      const mobileDeepNav=root?.closest('.deep-layout')?.querySelector<HTMLElement>('.deep-navigation');
      if(mobileDeepNav&&visible(mobileDeepNav)&&window.innerWidth<=850)offset+=mobileDeepNav.getBoundingClientRect().height;
      const modal=Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"],.deep-source-sheet[data-state="open"],.hb-modal-backdrop,.hb-conflict-backdrop')).some(visible);
      if(!root||modal){model.current={root,active:null,offset};setState(value=>value.visible?empty:value);return;}
      const rect=root.getBoundingClientRect();
      const end=root.querySelector<HTMLElement>('[data-reading-end],.hbor-detail-footer,.deep-paper-footer');
      const bottom=end&&visible(end)?end.getBoundingClientRect().top:rect.bottom;
      const available=window.innerHeight-offset;
      const distance=bottom-rect.top-available;
      const passed=offset-rect.top;
      const progress=Math.round(Math.max(0,Math.min(1,distance>0?passed/distance:1))*100);
      let active:Module={element:root,label:root.dataset.readingLabel||'正文',id:root.id};
      for(const module of modules){
        if(module.element.getBoundingClientRect().top<=offset+32)active=module;
      }
      model.current={root,active,offset};
      for(const link of document.querySelectorAll<HTMLElement>('.blog-desktop-outline a,.blog-mobile-outline a')){
        if(!previousLinks.has(link))previousLinks.set(link,link.dataset.readingActive);
        const matched=!!active.id&&link.getAttribute('href')==='#'+active.id;
        if(matched)link.dataset.readingActive='true';else delete link.dataset.readingActive;
      }
      const next={visible:distance>60&&rect.top<window.innerHeight&&bottom>offset,dock:passed>100&&bottom>offset,progress,label:active.label,moduleTop:active.element!==root};
      setState(value=>Object.keys(next).every(key=>next[key as keyof ReadingState]===value[key as keyof ReadingState])?value:next);
    }
    const mutation=new MutationObserver(()=>schedule(true));
    mutation.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden','aria-hidden','data-state','open','data-reading-label']});
    const onScroll=()=>schedule(false);
    const onResize=()=>schedule(true);
    window.addEventListener('scroll',onScroll,{passive:true});
    window.addEventListener('resize',onResize);
    window.addEventListener('popstate',onResize);
    window.addEventListener('hashchange',onResize);
    document.addEventListener('load',onResize,true);
    schedule(true);
    return()=>{
      mutation.disconnect();resize.disconnect();if(frame)cancelAnimationFrame(frame);
      window.removeEventListener('scroll',onScroll);window.removeEventListener('resize',onResize);
      window.removeEventListener('popstate',onResize);window.removeEventListener('hashchange',onResize);
      document.removeEventListener('load',onResize,true);
      for(const [link,value] of previousLinks){if(value===undefined)delete link.dataset.readingActive;else link.dataset.readingActive=value;}
      model.current={root:null,active:null,offset:100};
      if(pulse.current)pulse.current.classList.remove('reading-arrived');
      if(pulseTimer.current)clearTimeout(pulseTimer.current);
      if(noticeTimer.current)clearTimeout(noticeTimer.current);
    };
  },[pathname]);

  function goTo(moduleOnly:boolean){
    const {root,active,offset}=model.current;
    const target=moduleOnly?active?.element:root;
    if(!target)return;
    if(pulse.current)pulse.current.classList.remove('reading-arrived');
    if(pulseTimer.current)clearTimeout(pulseTimer.current);
    const focus=moduleOnly?(target.querySelector<HTMLElement>(':scope > h2,:scope > h3,:scope > h1,:scope > header h2,:scope > header h3')??target):target;
    const previous=focus.getAttribute('tabindex');
    if(previous===null){focus.setAttribute('tabindex','-1');focus.addEventListener('blur',()=>focus.removeAttribute('tabindex'),{once:true});}
    focus.focus({preventScroll:true});
    window.scrollTo({top:Math.max(0,window.scrollY+target.getBoundingClientRect().top-offset),behavior:reduced()?'instant':'smooth'});
    target.classList.add('reading-arrived');pulse.current=target;
    pulseTimer.current=setTimeout(()=>{target.classList.remove('reading-arrived');pulse.current=null;},1200);
  }
  async function copyLink(){
    if(noticeTimer.current)clearTimeout(noticeTimer.current);
    try{
      await navigator.clipboard.writeText(location.href);
      setManualLink('');setNotice('链接已复制');
    }catch{setNotice('选择下方链接即可复制');setManualLink(location.href);}
    noticeTimer.current=setTimeout(()=>setNotice(''),3000);
  }
  return <>
    {state.visible&&<div className="reading-progress" role="progressbar" aria-label={tr("当前正文阅读位置")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={state.progress} aria-valuetext={`${state.label} · ${state.progress}%`}><span style={{transform:`scaleX(${state.progress/100})`}}/></div>}
    {state.visible&&state.dock&&<aside className="reading-dock" aria-label={tr("阅读工具")}><div className="reading-position"><span title={state.label}>{state.label}</span><strong>{state.progress}<small>%</small></strong></div><div className="reading-actions">
      <button type="button" onClick={copyLink} aria-label={tr("复制当前阅读链接")} title={tr("复制当前阅读链接")}>{notice==='链接已复制'?<Check size={19}/>:<LinkIcon size={19}/>}</button>
      {state.moduleTop&&<button type="button" onClick={()=>goTo(true)} aria-label={tr("回到当前模块开头")} title={tr("回到当前模块开头")}><ArrowUpToLine size={19}/></button>}
      <button type="button" onClick={()=>goTo(false)} aria-label={tr("回到正文开头")} title={tr("回到正文开头")}><ArrowUp size={19}/></button>
    </div>{manualLink&&<input className="reading-manual-link" aria-label={tr("当前阅读链接")} value={manualLink} readOnly onFocus={event=>event.currentTarget.select()}/>}</aside>}
    <div className="reading-notice" role="status" aria-live="polite">{notice}</div>
  </>;
}
