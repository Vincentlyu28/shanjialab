'use client';
import {sitePath} from '@/lib/site-path';

import {useEffect,useRef,useState,type CSSProperties,type PointerEvent} from 'react';
import {Link2} from 'lucide-react';
import type {PdfPage,ReaderHighlight} from '@/lib/paper-reader';

export type PdfSelection = {quote:string;sourceIds:string[];wordIds:string[];rect:DOMRect};
export function PaperPdfPage({data,src,alt,selectedIds,highlights,onLocate,onSelection,onLoad,onError}:{
  data:PdfPage|null;src:string;alt:string;selectedIds:string[];highlights:ReaderHighlight[];
  onLocate:(ids:string[])=>void;onSelection:(selection:PdfSelection)=>void;onLoad:()=>void;onError:()=>void;
}){
  const stage=useRef<HTMLDivElement>(null);
  const [width,setWidth]=useState(0);
  useEffect(()=>{const el=stage.current;if(!el)return;const observer=new ResizeObserver(()=>setWidth(el.clientWidth));observer.observe(el);setWidth(el.clientWidth);return()=>observer.disconnect();},[]);
  const markedWords=new Set(highlights.flatMap(h=>h.wordIds));
  const markedRegions=new Set(highlights.filter(h=>!h.wordIds.length).flatMap(h=>h.sourceIds));
  const scale=data&&width?width/data.width:1;
  useEffect(()=>{
    const canvas=document.createElement('canvas'),context=canvas.getContext('2d');
    if(!context||!stage.current||!data||!width)return;
    for(const element of stage.current.querySelectorAll<HTMLElement>('[data-pdf-word]')){
      const size=parseFloat(element.style.fontSize),targetWidth=parseFloat(element.style.width);
      context.font=`${size}px "Times New Roman"`;
      const measured=context.measureText(element.textContent?.trim()??'').width;
      if(measured>0){element.style.transform=`scaleX(${targetWidth/measured})`;element.style.width='auto';}
    }
  },[data,width]);
  const box=(rect:number[]):CSSProperties=>data?{left:rect[0]/data.width*100+'%',top:rect[1]/data.height*100+'%',width:(rect[2]-rect[0])/data.width*100+'%',height:(rect[3]-rect[1])/data.height*100+'%'}:{};
  function select(event:PointerEvent<HTMLDivElement>){
    const selected=window.getSelection();
    if(!selected||selected.isCollapsed||!selected.rangeCount)return;
    const range=selected.getRangeAt(0),root=stage.current;
    if(!root||!root.contains(range.commonAncestorContainer))return;
    const words=Array.from(root.querySelectorAll<HTMLElement>('[data-pdf-word]')).filter(word=>range.intersectsNode(word));
    if(!words.length)return;
    const sourceIds=Array.from(new Set(words.map(word=>word.dataset.sourceId!)));
    onSelection({quote:selected.toString().normalize('NFKC').trim(),sourceIds,wordIds:words.map(word=>word.dataset.pdfWord!),rect:range.getBoundingClientRect()});
    event.stopPropagation();
  }
  return <div className="reader-page-image reader-interactive-pdf" ref={stage} onPointerUp={select}>
    <img src={sitePath(src)} alt={alt} draggable={false} onLoad={onLoad} onError={onError}/>
    {data&&<div className="pdf-text-layer" aria-label="PDF 可选文字与图表">
      {data.regions.map(region=><div key={region.id} data-source-id={region.id} data-pdf-region={region.id}
        data-kind={region.kind} data-linked={selectedIds.includes(region.id)||undefined} data-marked={markedRegions.has(region.id)||undefined}
        className="pdf-source-region" style={box(region.rect)} tabIndex={0} role="button"
        aria-label={region.kind==='figure'?'图表，查看对应中文':region.text.slice(0,160)+'，查看对应中文'}
        onClick={()=>{if(!window.getSelection()?.toString().trim())onLocate([region.id]);}}
        onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();onLocate([region.id]);}}}>
        {region.kind==='figure'?<span className="pdf-figure-link"><Link2 size={13} aria-hidden="true"/>对照</span>:region.words.map((word,index)=>{
          const wordId=region.wordIds?.[index]??region.id+':'+index;
          // The transparent selectable boxes use the PDF's measured word rectangles.
          // Real glyphs remain those of the unchanged PDF rendering underneath.
          return <span key={index} data-pdf-word={wordId} data-source-id={region.id} data-highlighted={markedWords.has(wordId)||undefined}
            style={{position:'absolute',left:(word[1]-region.rect[0])*scale,top:(word[2]-region.rect[1])*scale,
              width:(word[3]-word[1])*scale,height:(word[4]-word[2])*scale,fontSize:(word[4]-word[2])*scale,lineHeight:1,
              transformOrigin:'left top'}}>{word[0]}{' '}</span>;
        })}
      </div>)}
    </div>}
  </div>;
}
