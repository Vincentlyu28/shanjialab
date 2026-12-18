'use client';

import {useEffect,useRef,useState,type RefObject} from 'react';
import {ArrowUp} from 'lucide-react';
import './reader-pane-progress.css';

type ReaderPaneProgressProps={
  scrollRef:RefObject<HTMLDivElement|null>;
  label:string;
  page:number;
  refreshKey:string;
  documentScroll?:boolean;
};

type PanePosition={overflow:boolean;percent:number;atTop:boolean};
const initialPosition:PanePosition={overflow:false,percent:0,atTop:true};

export function ReaderPaneProgress({scrollRef,label,page,refreshKey,documentScroll=false}:ReaderPaneProgressProps){
  const [position,setPosition]=useState<PanePosition>(initialPosition);
  const returnTimeout=useRef<number|null>(null);

  function pageInset(pane:HTMLDivElement){
    const siteHeader=document.querySelector<HTMLElement>('.site-header');
    const toolbar=pane.closest('.ima-reader')?.querySelector<HTMLElement>('.ima-toolbar');
    const paneHeader=pane.parentElement?.querySelector<HTMLElement>(':scope > header');
    return [siteHeader,toolbar,paneHeader].reduce((height,element)=>height+(element&&['sticky','fixed'].includes(getComputedStyle(element).position)?element.getBoundingClientRect().height:0),12);
  }

  useEffect(()=>{
    const currentPane=scrollRef.current;
    if(!currentPane)return;
    const pane:HTMLDivElement=currentPane;
    let frame=0;
    function finishReturn(){
      delete pane.dataset.readerReturning;
      if(returnTimeout.current!==null){
        window.clearTimeout(returnTimeout.current);
        returnTimeout.current=null;
      }
    }
    function measure(){
      frame=0;
      const visible=pane.clientHeight>0&&pane.clientWidth>0;
      const inset=documentScroll?pageInset(pane):0;
      const range=documentScroll?pane.scrollHeight-(window.innerHeight-inset):pane.scrollHeight-pane.clientHeight;
      const overflow=visible&&range>2;
      const passed=documentScroll?inset-pane.getBoundingClientRect().top:pane.scrollTop;
      const atTop=passed<=1;
      const percent=overflow?Math.round(Math.min(1,Math.max(0,passed/range))*100):0;
      setPosition(previous=>previous.overflow===overflow&&previous.percent===percent&&previous.atTop===atTop?previous:{overflow,percent,atTop});
    }
    function schedule(){
      if(!frame)frame=window.requestAnimationFrame(measure);
    }
    function settleReturn(){
      if(pane.dataset.readerReturning!=='true')return;
      if(returnTimeout.current!==null)window.clearTimeout(returnTimeout.current);
      // Scroll and React handlers may still be queued after the last visual frame.
      returnTimeout.current=window.setTimeout(finishReturn,120);
    }
    function handleScroll(){schedule();settleReturn();}
    const resize=typeof ResizeObserver==='undefined'?null:new ResizeObserver(schedule);
    function observeSize(){
      resize?.disconnect();
      resize?.observe(pane);
      Array.from(pane.children).forEach(child=>resize?.observe(child));
      if(documentScroll){
        const header=pane.parentElement?.querySelector('header');
        const toolbar=pane.closest('.ima-reader')?.querySelector('.ima-toolbar');
        const siteHeader=document.querySelector('.site-header');
        [header,toolbar,siteHeader].forEach(element=>element&&resize?.observe(element));
      }
    }
    const mutation=new MutationObserver(()=>{observeSize();schedule();});
    observeSize();
    mutation.observe(pane,{childList:true,subtree:true,characterData:true});
    pane.addEventListener('scroll',handleScroll,{passive:true});
    pane.addEventListener('load',schedule,true);
    pane.addEventListener('error',schedule,true);
    pane.addEventListener('scrollend',settleReturn);
    pane.addEventListener('wheel',finishReturn,{passive:true});
    pane.addEventListener('touchstart',finishReturn,{passive:true});
    pane.addEventListener('pointerdown',finishReturn,{passive:true});
    pane.addEventListener('keydown',finishReturn);
    if(documentScroll)window.addEventListener('scroll',handleScroll,{passive:true});
    window.addEventListener('resize',schedule,{passive:true});
    window.visualViewport?.addEventListener('resize',schedule,{passive:true});
    document.fonts?.addEventListener('loadingdone',schedule);
    schedule();
    return()=>{
      if(frame)window.cancelAnimationFrame(frame);
      finishReturn();
      resize?.disconnect();
      mutation.disconnect();
      pane.removeEventListener('scroll',handleScroll);
      pane.removeEventListener('load',schedule,true);
      pane.removeEventListener('error',schedule,true);
      pane.removeEventListener('scrollend',settleReturn);
      pane.removeEventListener('wheel',finishReturn);
      pane.removeEventListener('touchstart',finishReturn);
      pane.removeEventListener('pointerdown',finishReturn);
      pane.removeEventListener('keydown',finishReturn);
      if(documentScroll)window.removeEventListener('scroll',handleScroll);
      window.removeEventListener('resize',schedule);
      window.visualViewport?.removeEventListener('resize',schedule);
      document.fonts?.removeEventListener('loadingdone',schedule);
    };
  },[scrollRef,refreshKey,documentScroll]);

  function returnToTop(){
    const pane=scrollRef.current;
    if(!pane||position.atTop)return;
    if(returnTimeout.current!==null)window.clearTimeout(returnTimeout.current);
    if(documentScroll){
      window.scrollTo({top:Math.max(0,window.scrollY+pane.getBoundingClientRect().top-pageInset(pane)),behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
      return;
    }
    // Keep this action local even when focused scrolling is linked.
    pane.dataset.readerReturning='true';
    returnTimeout.current=window.setTimeout(()=>{
      delete pane.dataset.readerReturning;
      returnTimeout.current=null;
    },1800);
    pane.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  }

  if(!position.overflow)return null;
  return <div className="reader-pane-progress">
    <div className="reader-pane-progress-status" role="progressbar" aria-label={label+'第 '+page+' 页阅读位置'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={position.percent} aria-valuetext={'本页滚动位置 '+position.percent+'%'} title={documentScroll?'当前页在整页阅读中的位置':'当前页在此窗格中的阅读位置'}>
      <span className="reader-pane-progress-label" aria-hidden="true"><span>本页</span><span>{position.percent}%</span></span>
      <span className="reader-pane-progress-track" aria-hidden="true"><span className="reader-pane-progress-fill" style={{transform:'scaleX('+position.percent/100+')'}}/></span>
    </div>
    <button type="button" className="reader-pane-top" aria-label={'返回'+label+'第 '+page+' 页顶部'} aria-disabled={position.atTop} title="返回本页顶部" onClick={returnToTop}><ArrowUp size={17} aria-hidden="true"/></button>
  </div>;
}
