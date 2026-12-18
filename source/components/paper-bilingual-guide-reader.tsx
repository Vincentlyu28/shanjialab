'use client';
import {sitePath} from '@/lib/site-path';

import {useEffect,useMemo,useRef,useState,type CSSProperties} from 'react';
import {BookOpen,Check,ChevronLeft,ChevronRight,Copy,Download,ExternalLink,Highlighter,Info,Link2,List,Maximize2,MessageSquare,Minimize2,MoreHorizontal,Pencil,Search,Trash2,Unlink2,X} from 'lucide-react';
import type {Paper} from '@/lib/papers';
import {emptyReading,parseReading,readingKey,reviewedReaderJson,scrollRatio,searchText,type PersonalReading,type ReaderHighlight} from '@/lib/paper-reader';
import {validBilingualGuide,type BilingualGuide,type GuidePair} from '@/lib/paper-guide';
import {ReaderPaneProgress} from './reader-pane-progress';
import {ReaderDialog} from './paper-reader-dialog';
import {DropdownMenu,DropdownMenuContent,DropdownMenuItem,DropdownMenuSeparator,DropdownMenuTrigger} from './ui/dropdown-menu';

type Side='original'|'translation';
type Selection={id:string;side:Side;quote:string;x:number;y:number};
type Editor={kind:'edit';id:string;text:string;original:string}|{kind:'note';selection:Selection;text:string}|{kind:'info'};

// Original bilingual study notes: publisher text stays at the linked source.
export function PaperBilingualGuideReader({paper,page,onPage,onDeep}:{paper:Paper;page:number;onPage:(page:number)=>void;onDeep:()=>void}){
  const [guide,setGuide]=useState<BilingualGuide|null>(null),[error,setError]=useState(false),[retry,setRetry]=useState(0);
  const [layout,setLayout]=useState<'bilingual'|'original'|'translation'>('bilingual'),[mobileSide,setMobileSide]=useState<Side>('translation');
  const [sidebar,setSidebar]=useState<'outline'|'search'|'notes'|null>(null),[query,setQuery]=useState('');
  const [linked,setLinked]=useState(true),[selected,setSelected]=useState(''),[selection,setSelection]=useState<Selection|null>(null);
  const [personal,setPersonal]=useState<PersonalReading>(emptyReading('')),[personalReady,setPersonalReady]=useState(false),[storageError,setStorageError]=useState('');
  const [editor,setEditor]=useState<Editor|null>(null),[status,setStatus]=useState(''),[focused,setFocused]=useState(false);
  const host=useRef<HTMLElement>(null),original=useRef<HTMLDivElement>(null),translation=useRef<HTMLDivElement>(null);
  const activeScroller=useRef<Side|null>(null),syncUntil=useRef(0),storageBlocked=useRef(false),pendingPair=useRef<string|null>(null);
  const content=guide?.pages.find(p=>p.page===page),base='/papers/assets/'+encodeURIComponent(paper.id);
  const hits=useMemo(()=>{const term=searchText(query);return term?guide?.pages.filter(p=>searchText([p.title,p.englishTitle,...p.pairs.flatMap(pair=>[pair.heading?.en,pair.heading?.zh,pair.en,pair.zh])].join(' ')).includes(term))??[]:[];},[guide,query]);

  useEffect(()=>{const controller=new AbortController();setError(false);setGuide(null);setPersonalReady(false);fetch(sitePath(base+'/study-guide.json?v='+paper.readerReview?.contentSha256),{signal:controller.signal}).then(async response=>{const data=await reviewedReaderJson(response,paper.readerReview?.contentSha256??'');if(!validBilingualGuide(data,paper.id,paper.source.sha256,paper.source.pageCount))throw new Error();setGuide(data);}).catch(()=>{if(!controller.signal.aborted)setError(true);});return()=>controller.abort();},[base,paper.id,paper.source.sha256,paper.source.pageCount,paper.readerReview?.contentSha256,retry]);
  useEffect(() => {
    if (!guide) return;
    storageBlocked.current = false;
    const key = paper.id + ':guide';
    const previousHash = paper.readerReview?.previousGuideContentHash;
    try {
      const current = localStorage.getItem(readingKey(key, guide.contentHash));
      // Older guide pairs keep their IDs and text when the opening chapter is expanded.
      const previous = !current && previousHash
        ? parseReading(localStorage.getItem(readingKey(key, previousHash)), previousHash)
        : null;
      setPersonal(previous ? {...previous, sha256: guide.contentHash} : parseReading(current, guide.contentHash));
      setStorageError('');
    } catch {
      storageBlocked.current = true;
      setPersonal(emptyReading(guide.contentHash));
      setStorageError('本机记录无法读取，原记录已保留。请导出当前改动。');
    }
    setPersonalReady(true);
  }, [guide, paper.id, paper.readerReview?.previousGuideContentHash]);
  useEffect(()=>{const reader=host.current;if(!reader)return;const measure=()=>reader.style.setProperty('--reader-height',Math.max(420,window.innerHeight-Math.max(0,reader.getBoundingClientRect().top)-14)+'px');const observer=new ResizeObserver(measure);const bar=window.document.querySelector('.studio-document-bar');if(bar)observer.observe(bar);window.addEventListener('resize',measure);window.visualViewport?.addEventListener('resize',measure);measure();return()=>{observer.disconnect();window.removeEventListener('resize',measure);window.visualViewport?.removeEventListener('resize',measure);};},[]);
  useEffect(()=>{setSelection(null);setSelected('');activeScroller.current=null;syncUntil.current=performance.now()+250;original.current?.scrollTo(0,0);translation.current?.scrollTo(0,0);if(pendingPair.current){const id=pendingPair.current;pendingPair.current=null;setSelected(id);requestAnimationFrame(()=>{scrollPair('original',id);scrollPair('translation',id);});}},[page]);
  useEffect(()=>{const change=()=>setFocused(window.document.fullscreenElement===host.current);window.document.addEventListener('fullscreenchange',change);return()=>window.document.removeEventListener('fullscreenchange',change);},[]);
  useEffect(()=>{if(!status)return;const timer=window.setTimeout(()=>setStatus(''),3500);return()=>window.clearTimeout(timer);},[status]);
  useEffect(()=>{if(!selection)return;const clear=(event:globalThis.PointerEvent)=>{if(!(event.target as HTMLElement).closest('.reader-selection-tools,.reader-dialog'))setSelection(null);};window.addEventListener('pointerdown',clear);return()=>window.removeEventListener('pointerdown',clear);},[selection]);

  function persist(next:PersonalReading){setPersonal(next);try{if(!guide||!personalReady||storageBlocked.current)throw new Error();localStorage.setItem(readingKey(paper.id+':guide',guide.contentHash),JSON.stringify(next));setStorageError('');setStatus('已保存在此浏览器');return true;}catch{setStorageError('当前改动尚未保存，请导出阅读记录以保留。');return false;}}
  function downloadPersonal(){const blob=new Blob([JSON.stringify({paperId:paper.id,sourceSha256:paper.source.sha256,mode:'bilingual-guide',...personal},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),anchor=window.document.createElement('a');anchor.href=url;anchor.download=paper.id+'-我的研读记录.json';anchor.click();URL.revokeObjectURL(url);}
  function scrollPair(side:Side,id:string){const pane=(side==='original'?original:translation).current,node=pane?.querySelector<HTMLElement>('[data-guide-pair="'+id+'"]');if(!pane||!node)return;const bounds=pane.getBoundingClientRect(),rect=node.getBoundingClientRect();pane.scrollTo({top:Math.max(0,pane.scrollTop+rect.top-bounds.top-24),behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
  function locate(side:Side,id:string,reveal=false){setSelected(id);syncUntil.current=performance.now()+650;activeScroller.current=null;const other=side==='original'?'translation':'original';if(reveal){setMobileSide(other);setLayout('bilingual');}requestAnimationFrame(()=>scrollPair(other,id));}
  function follow(side:Side){if(!linked||activeScroller.current!==side||performance.now()<syncUntil.current)return;const from=(side==='original'?original:translation).current,to=(side==='original'?translation:original).current;if(from&&to)to.scrollTop=scrollRatio(from.scrollTop,from.scrollHeight-from.clientHeight,to.scrollHeight-to.clientHeight);}
  function activate(side:Side){activeScroller.current=side;syncUntil.current=0;}
  function choose(side:Side){const value=window.getSelection();if(!value||value.isCollapsed)return;const quote=value.toString().trim().slice(0,20000),anchor=value.anchorNode?.parentElement?.closest<HTMLElement>('[data-guide-pair]'),end=value.focusNode?.parentElement?.closest<HTMLElement>('[data-guide-pair]');if(!quote||!anchor||!end||anchor.dataset.guidePair!==end.dataset.guidePair||!host.current?.contains(anchor)||anchor.closest('[data-guide-side]')?.getAttribute('data-guide-side')!==side)return;const rect=value.getRangeAt(0).getBoundingClientRect();setSelection({id:anchor.dataset.guidePair!,side,quote,x:Math.max(12,Math.min(rect.left,window.innerWidth-290)),y:Math.max(12,Math.min(rect.bottom+8,window.innerHeight-65))});}
  function mark(value:Selection,note=''){if(personal.highlights.length>=2000){setStatus('标注已达2,000条，请先导出并整理。');return;}const entry:ReaderHighlight={id:crypto.randomUUID(),page,side:value.side,quote:value.quote,sourceIds:[value.id+'-en'],wordIds:[],targetIds:[value.id+'-zh'],note,createdAt:new Date().toISOString()};if(persist({...personal,highlights:[...personal.highlights,entry]})){setEditor(null);setSelection(null);window.getSelection()?.removeAllRanges();}}
  function openHighlight(mark:ReaderHighlight){const id=mark.sourceIds[0]?.replace(/-en$/,'')??'';if(mark.page!==page){pendingPair.current=id;onPage(mark.page);}else{setSelected(id);syncUntil.current=performance.now()+650;requestAnimationFrame(()=>{scrollPair('original',id);scrollPair('translation',id);});}}
  function edit(pair:GuidePair){setEditor({kind:'edit',id:pair.id+'-zh',original:pair.zh,text:personal.edits[pair.id+'-zh']??pair.zh});}
  function saveEditor(){if(editor?.kind==='edit'){if(persist({...personal,edits:{...personal.edits,[editor.id]:editor.text.trim()}}))setEditor(null);}else if(editor?.kind==='note')mark(editor.selection,editor.text);}
  async function copy(){if(!selection)return;try{await navigator.clipboard.writeText(selection.quote);setSelection(null);setStatus('已复制');}catch{setStatus('复制失败，可使用浏览器复制命令');}}
  async function toggleFocus(){try{if(window.document.fullscreenElement===host.current)await window.document.exitFullscreen();else await host.current?.requestFullscreen();}catch{setStatus('当前浏览器无法进入全屏');}}

  return <section className="ima-reader reader-workspace reader-guide" ref={host} data-layout={layout} aria-label="中英双语研读解读">
    <div className="ima-toolbar"><div className="ima-tools"><button type="button" className="reader-icon" aria-label="论文页目录" aria-pressed={sidebar==='outline'} onClick={()=>setSidebar(sidebar==='outline'?null:'outline')}><List size={18}/></button><button type="button" className="reader-icon" aria-label="搜索双语解读" aria-pressed={sidebar==='search'} onClick={()=>setSidebar(sidebar==='search'?null:'search')}><Search size={18}/></button><button type="button" className="reader-icon" aria-label={'我的标注，共 '+personal.highlights.length+' 条'} aria-pressed={sidebar==='notes'} onClick={()=>setSidebar(sidebar==='notes'?null:'notes')}><Highlighter size={18}/></button></div>
      <div className="reader-pagination" data-guide-chapters={paper.readerFirstPageLabel ? '' : undefined}>
        <button type="button" className="reader-icon" aria-label="上一页" disabled={page<=1} onClick={()=>onPage(page-1)}><ChevronLeft size={18}/></button>
        <label>
          <span className="sr-only">{paper.readerFirstPageLabel ? '研读位置' : '来源页码'}</span>
          <select value={page} onChange={event=>onPage(Number(event.target.value))}>
            {Array.from({length:paper.source.pageCount},(_,i)=><option value={i+1} key={i}>{paper.readerFirstPageLabel ? (i===0 ? paper.readerFirstPageLabel : '附录 '+(i+1)) : i+1}</option>)}
          </select>
          {(!paper.readerFirstPageLabel || page > 1) && <span aria-hidden="true">/ {paper.source.pageCount}</span>}
        </label>
        <button type="button" className="reader-icon" aria-label="下一页" disabled={page>=paper.source.pageCount} onClick={()=>onPage(page+1)}><ChevronRight size={18}/></button>
      </div>
      <span className="reader-guide-kind">双语解读</span><div className="ima-layout" role="group" aria-label="阅读布局">{([['bilingual','中英对照'],['original','英文'],['translation','中文']] as const).map(([value,label])=><button type="button" key={value} aria-pressed={layout===value} onClick={()=>setLayout(value)}>{label}</button>)}</div><button type="button" className="reader-icon reader-sync-button" aria-label="联动滚动" aria-pressed={linked} onClick={()=>setLinked(!linked)}>{linked?<Link2 size={17}/>:<Unlink2 size={17}/>}</button><button type="button" className="ima-deep-action" onClick={onDeep}><BookOpen size={15}/>深读</button>
      <div className="reader-source-actions"><DropdownMenu><DropdownMenuTrigger asChild><button type="button" className="reader-icon" aria-label="来源与阅读记录"><MoreHorizontal size={20}/></button></DropdownMenuTrigger><DropdownMenuContent className="reader-menu-popover" align="end"><DropdownMenuItem asChild><a href={sitePath(paper.originalUrl)} target="_blank" rel="noreferrer"><ExternalLink size={15}/>原文与补充材料</a></DropdownMenuItem><DropdownMenuSeparator/><DropdownMenuItem onSelect={()=>setEditor({kind:'info'})}><Info size={15}/>文献信息</DropdownMenuItem><DropdownMenuItem onSelect={downloadPersonal}><Download size={15}/>导出我的阅读记录</DropdownMenuItem></DropdownMenuContent></DropdownMenu><button type="button" className="reader-icon" aria-label={focused?'退出专注阅读':'专注阅读'} onClick={toggleFocus}>{focused?<Minimize2 size={17}/>:<Maximize2 size={17}/>}</button></div>
    </div>
    <div className="reader-mobile-switch" role="group" aria-label="手机阅读语言"><button type="button" aria-pressed={mobileSide==='original'} onClick={()=>setMobileSide('original')}>英文解读</button><button type="button" aria-pressed={mobileSide==='translation'} onClick={()=>setMobileSide('translation')}>中文解读</button></div>
    {storageError&&<div className="reader-storage-error" role="alert">{storageError}<button type="button" onClick={downloadPersonal}>导出阅读记录</button></div>}
    <div className={'ima-reader-body'+(sidebar?' with-sidebar':'')}>
      {sidebar&&<aside className="ima-sidebar" aria-label={sidebar==='outline'?'来源页目录':sidebar==='search'?'双语搜索':'我的标注'}><header><strong>{sidebar==='outline'?'来源页目录':sidebar==='search'?'双语搜索':'我的标注'}</strong><button type="button" className="reader-icon" aria-label="关闭阅读侧栏" onClick={()=>setSidebar(null)}><X size={16}/></button></header>{sidebar==='search'?<><input autoFocus type="search" value={query} onChange={event=>setQuery(event.target.value)} aria-label="搜索中英解读" placeholder="搜索中英解读"/><p role="status">{query.trim()?hits.length+' 页匹配':'输入关键词搜索解读'}</p>{hits.map(item=><button type="button" className="ima-search-hit" key={item.page} onClick={()=>onPage(item.page)}><strong>PDF p. {item.page}</strong><span>{item.title}</span></button>)}</>:sidebar==='outline'?guide?.pages.map(item=><button type="button" className="ima-page-entry" aria-current={page===item.page?'page':undefined} key={item.page} onClick={()=>onPage(item.page)}><span><strong>{item.page}</strong>{item.title}</span></button>):<>{!personal.highlights.length&&<p>选中文字后，可高亮或添加批注。</p>}{personal.highlights.map(mark=><article key={mark.id} className="reader-saved-highlight"><button type="button" className="reader-highlight-jump" onClick={()=>openHighlight(mark)}><small>PDF p. {mark.page}</small><q>{mark.quote}</q>{mark.note&&<p>{mark.note}</p>}</button><div><button type="button" aria-label="删除这条标注" onClick={()=>persist({...personal,highlights:personal.highlights.filter(item=>item.id!==mark.id)})}><Trash2 size={14}/></button></div></article>)}</>}</aside>}
      <div className="reader-panes" data-mobile-side={mobileSide}>
        {(['original','translation'] as const).map(side => {
          const en = side === 'original';
          const pane = en ? original : translation;
          const label = en ? '英文解读' : '中文解读';
          return (
            <section key={side} className={'reader-pane ' + (en ? 'reader-original' : 'reader-translation')}>
              <header>
                <h2>{label}</h2>
                <ReaderPaneProgress scrollRef={pane} label={label} page={page} refreshKey={page+':'+layout+':'+mobileSide+':'+!!guide}/>
              </header>
              <div className="reader-scroll" ref={pane} tabIndex={0} aria-label={label+'阅读区'} data-guide-side={side}
                onWheelCapture={()=>activate(side)} onPointerDownCapture={()=>activate(side)}
                onTouchStartCapture={()=>activate(side)} onKeyDownCapture={()=>activate(side)}
                onScroll={()=>follow(side)} onPointerUp={()=>choose(side)}>
                <div className={'reader-prose '+(en?'reader-english':'reader-chinese')} lang={en?'en':'zh-CN'}>
                  {!content ? (
                    <div className="reader-load" role="status">
                      <p>{error ? '双语解读暂时无法读取。' : '正在读取双语解读…'}</p>
                      {error && <button type="button" className="button" onClick={()=>setRetry(value=>value+1)}>重试</button>}
                    </div>
                  ) : (
                    <section>
                      <h3>{en ? content.englishTitle : content.title}</h3>
                      <p className="reader-guide-source">
                        <a href={sitePath(content.sourceUrl)} target="_blank" rel="noreferrer">{content.sourceLabel}<ExternalLink size={12}/></a>
                      </p>
                      {content.pairs.map(pair => {
                        const edited = Object.hasOwn(personal.edits,pair.id+'-zh');
                        const marked = personal.highlights.some(item=>item.page===page&&item.side===side&&item.sourceIds.includes(pair.id+'-en'));
                        return (
                          <div key={pair.id} data-guide-pair={pair.id} data-target-id={en?undefined:pair.id+'-zh'}
                            className={'reader-aligned-block'+(selected===pair.id?' is-linked':'')+(marked?' is-marked':'')}
                            tabIndex={0}
                            onClick={()=>{if(!window.getSelection()?.toString().trim())locate(side,pair.id);}}
                            onKeyDown={event=>{if(event.key==='Enter'&&event.target===event.currentTarget)locate(side,pair.id,true);}}>
                            {pair.heading && <h4 className="reader-guide-section-title">{en ? pair.heading.en : pair.heading.zh}</h4>}
                            <p>{en ? pair.en : personal.edits[pair.id+'-zh'] ?? pair.zh}</p>
                            <div className="reader-paragraph-actions">
                              <button type="button" aria-label="定位对应段落" title="对照" onClick={event=>{event.stopPropagation();locate(side,pair.id,true);}}><Link2 size={14}/></button>
                              {!en && <>
                                <button type="button" aria-label="校订中文解读" title="校订中文解读" disabled={!personalReady} onClick={event=>{event.stopPropagation();edit(pair);}}><Pencil size={14}/></button>
                                {edited && <span><Check size={12}/>已校订</span>}
                              </>}
                            </div>
                          </div>
                        );
                      })}
                    </section>
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
    <div className="reader-status" role="status" aria-live="polite">{status}</div>
    {selection&&<div className="reader-selection-tools" role="toolbar" aria-label="所选文字操作" style={{left:selection.x,top:selection.y} as CSSProperties} onPointerDown={event=>event.preventDefault()}><button type="button" onClick={()=>{locate(selection.side,selection.id,true);setSelection(null);window.getSelection()?.removeAllRanges();}}><Link2 size={14}/>对照</button><button type="button" disabled={!personalReady} onClick={()=>mark(selection)}><Highlighter size={14}/>高亮</button><button type="button" disabled={!personalReady} onClick={()=>{setEditor({kind:'note',selection,text:''});setSelection(null);}}><MessageSquare size={14}/>批注</button><button type="button" onClick={copy}><Copy size={14}/>复制</button></div>}
    {editor&&<ReaderDialog title={editor.kind==='info'?'文献信息':editor.kind==='edit'?'校订中文解读':'我的批注'} description={editor.kind==='info'?paper.englishTitle:'修改保存在此浏览器，可从更多菜单导出。'} onClose={()=>setEditor(null)}>{editor.kind==='info'?<div className="reader-document-info"><dl><div><dt>作者</dt><dd>{paper.authors.join(' · ')}</dd></div><div><dt>发表</dt><dd>{paper.journal} · {paper.publishedAt}</dd></div><div><dt>内容</dt><dd>{paper.sourceNotice??'山甲实验室原创双语研读解读，按来源页码组织；非全文译文。'}</dd></div><div><dt>原文</dt><dd><a href={sitePath(paper.originalUrl)} target="_blank" rel="noreferrer">原文与补充材料（{paper.source.pageCount} 页）</a></dd></div></dl></div>:<><blockquote>{editor.kind==='edit'?editor.original:editor.selection.quote}</blockquote><label className="reader-editor-label" htmlFor="reader-guide-editor">{editor.kind==='edit'?'我的中文解读':'批注内容'}</label><textarea id="reader-guide-editor" autoFocus value={editor.text} maxLength={editor.kind==='edit'?100000:20000} onChange={event=>setEditor({...editor,text:event.target.value})} rows={8}/><footer><button type="button" onClick={()=>setEditor(null)}>取消</button><button type="button" className="reader-editor-save" disabled={editor.kind==='edit'&&!editor.text.trim()} onClick={saveEditor}><Check size={15}/>保存</button></footer></>}</ReaderDialog>}
  </section>;
}
