'use client';
import {sitePath} from '@/lib/site-path';

import {useEffect,useRef,useState} from 'react';
import {BookOpen,ChevronLeft,ChevronRight,Download,ExternalLink,FileText,Network,Search,ZoomIn,ZoomOut} from 'lucide-react';
import {SiteHeader} from './site-header';
import {Tabs,TabsList,TabsTrigger,TabsContent} from './ui/tabs';
import {papers,type PaperReaderSourceLink} from '@/lib/papers';
import {PaperDeepRead} from './paper-deep-read';
import {PaperAward} from './paper-award';
import {Button} from './ui/button';
import PaperNetwork from './paper-network';
import OriginalReader from './paper-original-reader';
import './paper-space.css';
import './paper-library.css';

function PaperReaderSources({links}: {links?: PaperReaderSourceLink[]}) {
  if (!links?.length) return null;
  const now = Date.now();
  return (
    <nav className="studio-reader-sources" aria-label="原文与 PDF">
      {links.map(link => {
        const fallback = link.expiry && link.expiry.at <= now ? link.expiry : undefined;
        const source = fallback ?? link;
        const Icon = link.kind === 'pdf' && !fallback ? FileText : ExternalLink;
        return (
          <a key={link.label} href={sitePath(source.url)} target="_blank" rel="noreferrer">
            <Icon size={16} aria-hidden="true" />
            {source.label}
          </a>
        );
      })}
    </nav>
  );
}

type View='read'|'deep'|'graph';
const normalizeView=(value:string|null):View=>value==='graph'?'graph':['deep','overview','evidence','bridge','sources'].includes(value??'')?'deep':'read';
export default function PaperSpace({initialPaperId,initialTab,initialPage=1}:{initialPaperId?:string;initialTab?:string;initialPage?:number}){
  const initialPaper=papers.find(p=>p.id===initialPaperId)??papers[0];
  const [deepReturn,setDeepReturn]=useState('');
  const [deepRestore,setDeepRestore]=useState(0);
  const [paperId,setPaperId]=useState(initialPaper.id);const [view,setView]=useState<View>(normalizeView(initialTab??null));const [page,setPage]=useState(Math.min(initialPaper.source.pageCount,Math.max(1,Math.floor(initialPage))));const [node,setNode]=useState('');const [ready,setReady]=useState(false);
  const paper=papers.find(p=>p.id===paperId)??papers[0];
  useEffect(()=>{const read=()=>{const url=new URL(location.href);const p=papers.find(p=>p.id===url.searchParams.get('paper'))??papers[0];setDeepReturn('');setPaperId(p.id);setView(normalizeView(url.searchParams.get('tab')));setPage(Math.min(p.source.pageCount,Math.max(1,Math.floor(Number(url.searchParams.get('page'))||1))));setNode(url.searchParams.get('node')??'');setReady(true);};read();window.addEventListener('popstate',read);return()=>window.removeEventListener('popstate',read);},[]);
  useEffect(()=>{document.title='论文研读 · '+paper.title+' · 山甲实验室';},[paper]);
  function navigate(next:{view?:View;page?:number;paper?:string;node?:string}){const id=next.paper??paperId;const v=next.view??view;const n=next.node??node;const pg=next.page??(next.paper?1:page);if(next.paper)setDeepReturn('');if(next.paper||(next.view&&next.view!==view))window.scrollTo({top:0,behavior:'instant'});setPaperId(id);setView(v);setPage(pg);setNode(n);const url=new URL(location.href);url.searchParams.set('paper',id);url.searchParams.set('tab',v);if(v==='read')url.searchParams.set('page',String(pg));else url.searchParams.delete('page');if(v==='graph'&&n)url.searchParams.set('node',n);else url.searchParams.delete('node');history.pushState(null,'',url.pathname+url.search);}
  return <><SiteHeader active="papers"/><main id="main" className="paper-studio" aria-busy={!ready}><header className="studio-document-bar"><a className="studio-library-back" href={sitePath("/papers/")}><ChevronLeft size={16} aria-hidden="true"/>论文库</a><label><span className="sr-only">选择论文</span><select aria-label="选择论文" value={paperId} onChange={e=>navigate({paper:e.target.value,view:'read',node:''})}>{papers.map(p=><option value={p.id} key={p.id}>{p.title}</option>)}</select><small>{paper.journal} · {paper.publishedAt}</small></label></header><PaperReaderSources links={paper.readerSourceLinks}/>{paper.award&&<aside className="studio-award-banner" aria-label="论文获奖"><PaperAward award={paper.award}/><span>最佳整体论文 · 点击查看 ACL 官方记录</span></aside>}<Tabs className="studio-tabs" value={view} onValueChange={value=>navigate({view:value as View})}><TabsList variant="line" className="studio-tabs-list" aria-label="论文工作区"><TabsTrigger value="read"><BookOpen size={16}/>{paper.readerMode==='bilingual-guide'?'双语研读':'原文'}</TabsTrigger><TabsTrigger value="deep"><Search size={16}/>深读</TabsTrigger><TabsTrigger value="graph"><Network size={16}/>图谱</TabsTrigger></TabsList><TabsContent value="read">{deepReturn&&<div className="deep-return-bar"><p>原文核对 · {deepReturn}</p><Button variant="outline" className="deep-return-button" onClick={()=>{navigate({view:'deep'});setDeepRestore(value=>value+1);}}>返回深读</Button></div>}<OriginalReader key={paper.id} paper={paper} page={page} onPage={page=>navigate({page})} onDeep={()=>navigate({view:'deep'})}/></TabsContent><TabsContent value="deep" forceMount hidden={view!=='deep'}><PaperDeepRead key={paper.id} paper={paper} restoreRequest={deepRestore} onRead={(page,title)=>{setDeepReturn(title);navigate({view:'read',page});window.scrollTo(0,0);requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>('.deep-return-button')?.focus({preventScroll:true}));}} onGraph={()=>navigate({view:'graph'})}/></TabsContent><TabsContent value="graph"><PaperNetwork paper={paper} selected={node} onSelect={node=>navigate({node})} onRead={(page,paperId)=>navigate({view:'read',page,paper:paperId})}/></TabsContent></Tabs></main></>;
}
