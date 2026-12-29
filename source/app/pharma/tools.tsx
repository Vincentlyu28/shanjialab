'use client';
import {createContext, useContext, useEffect, useRef, useState, type ReactNode} from 'react';
import {Search, X, Menu, History, BookOpenText, ChevronRight} from 'lucide-react';
import {type PharmaLocale, pharmaPath, medicines, drugBySlug} from '@/lib/pharma-catalog';
import {translate, drugsFor, trialsFor, trials} from '@/lib/pharma-index';
import {modules} from './shared';
import {companyImage} from './official-images';
function SiteLanguageSwitch({returnTo}:{returnTo:string}){
 const {l}=useRx();
 const path=(returnTo||'/pharma/').replace(/^\/en(?=\/)/,'');
 return <div className="site-language-switch" role="group" aria-label="语言">
 {(['zh','en'] as const).map(code=><a key={code} lang={code} aria-label={code==='zh'?'中文':'English'} aria-current={l===code?'true':undefined}
 href={(code==='en'?'/en':'')+path}
 onClick={e=>{const dest=(code==='en'?'/en':'')+location.pathname.replace(/^\/en(?=\/)/,'')+location.search+location.hash;e.currentTarget.href=dest}}>{code==='zh'?'中':'EN'}</a>)}</div>
}

export const session={
 get(key:string){try{return sessionStorage.getItem('pharma:'+key)||''}catch{return ''}},
 set(key:string,val:string){try{sessionStorage.setItem('pharma:'+key,val)}catch{}}
};
export function params(){return new URLSearchParams(location.search)}
export function update(o:Record<string,string>){
 const u=new URL(location.href);
 for(const [k,v] of Object.entries(o)) v?u.searchParams.set(k,v):u.searchParams.delete(k);
 history.replaceState(history.state,'',u);
}
export function valid(data:string){return [...new Set(data.split(',').filter(x=>drugBySlug(x)))].slice(0,3)}
export function useMounted(){const [ready,set]=useState(false);useEffect(()=>set(true),[]);return ready}
export const Locale=createContext<PharmaLocale>('zh');
export function useRx(){
 const l=useContext(Locale),t=translate(l);
 const url=(slug='',tail='')=>pharmaPath(l,slug)+tail;
 const names=[t('药品目录','Medicines'),t('临床研究','Studies'),t('医药测评','AI evaluations'),t('药品对比','Compare'),t('版本记录','Updates')];
 return {l,t,url,names}
}
export const Selection=createContext<{ids:string[],commit:(ids:string[])=>void}>({ids:[],commit:()=>{}});
export function Panel({title,close,children,drawer=false}:{title:string;close:()=>void;children:ReactNode;drawer?:boolean}){
 const ref=useRef<HTMLDialogElement>(null),{t}=useRx();
 useEffect(()=>{const d=ref.current!;const target=document.activeElement as HTMLElement|null;d.showModal();d.querySelector('input')?.focus();return()=>{d.close();target?.focus({preventScroll:true})}},[]);
 return <dialog className={drawer?"drawer":undefined} ref={ref} aria-label={title} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}>
 <div className="panel"><div className="line"><h2>{title}</h2><button aria-label={t('关闭','Close')} onClick={close}><X/></button></div>{children}</div></dialog>
}
export function ImageMark({i}:{i:number}){return <img alt="" className="mark" src={'/assets/pharma/ui/'+modules[i]+'.svg'}/>}
export function studyUrl(id:string){return '?id='+encodeURIComponent(id)}
export function Finder({initial='',section=''}:{initial?:string,section?:string}){
 const {l,t,url}=useRx(),[val,set]=useState(initial),[term,delay]=useState(''),[ime,compose]=useState(false),[open,show]=useState(false),[idx,select]=useState(-1);
 const input=useRef<HTMLInputElement>(null);
 const [compact,setCompact]=useState(false);
 useEffect(()=>{
   const mq=window.matchMedia('(max-width: 767px)');
   const sync=()=>setCompact(mq.matches);
   sync();
   mq.addEventListener('change',sync);
   return ()=>mq.removeEventListener('change',sync);
 },[]);
 useEffect(()=>{if(ime)return;const timer=setTimeout(()=>{delay(val.trim());select(-1)},180);return()=>clearTimeout(timer)},[ime,val]);
 const filled=!!term&&val.trim()===term&&!ime;
 const items=filled?[...drugsFor(term).slice(0,4).map(d=>[d.brand[l],d.generic[l],url(d.slug),t('药品','Drug')]),...trialsFor(term).slice(0,4).map(e=>[e.name,e.identifier,url('studies',studyUrl(e.identifier)),t('研究','Study')])]:[];
 const submit=()=>{
 if(ime)return;
 if(idx>=0&&items[idx]){location.assign(items[idx][2]);return}
 const q=val.trim();
 if(!q){location.assign(url(modules.includes(section)?section:'drugs'));return}
 const k=crypto.randomUUID();session.set(k,q);location.assign(url('search','?s='+k));
 };
 return <div className="finder" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))show(false)}} onKeyDown={e=>{if(ime||e.nativeEvent.isComposing)return;
 if(e.key==='Escape'){show(false);select(-1)}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();show(true);select(i=>e.key==='ArrowDown'?Math.min(i+1,items.length-1):Math.max(-1,i-1))}
 if(e.key==='Enter'&&e.target===input.current){e.preventDefault();submit()}
 }}>
 <div className="field"><Search size={21}/><input aria-label={t('搜索药品或研究','Find a drug or study')} type="text" ref={input} value={val} autoComplete="off" role="combobox" aria-autocomplete="list" aria-controls="rx-options" aria-expanded={open} aria-activedescendant={idx>=0&&items[idx]?'rxopt'+idx:undefined} placeholder={compact?t('药名或研究','Drug or trial'):t('搜索商品名、通用名、研究名称或注册号','Drug, ingredient, trial or registry ID')} onFocus={()=>show(true)} onCompositionStart={()=>compose(true)} onCompositionEnd={()=>compose(false)} onChange={e=>{set(e.target.value);select(-1);show(true)}}/>
 {val&&<button aria-label={t('清空输入','Clear')} onClick={()=>{set('');input.current?.focus()}}><X size={18}/></button>}<button className="primary" onClick={submit}>{t('搜索','Search')}</button></div>
 {open&&<div className="suggest" id="rx-options" role="listbox" onMouseDown={e=>e.preventDefault()}>
 {!val.trim()?<div className="tags"><small>{t('常用检索','Quick links')}</small><a href={url('mounjaro')}>{t('穆峰达','Mounjaro')}</a><a href={url('studies','?id=NCT05024032')}>SURMOUNT-CN</a></div>:!filled?<small>{t('正在检索…','Searching…')}</small>:<>
 <small aria-live="polite">{t('匹配结果','Results')} · {items.length}</small>
 {items.map(([name,extra,href,type],i)=><div key={href}>{(i===0||items[i-1][3]!==type)&&<div className="suggest-group">{type} · {items.filter(row=>row[3]===type).length}</div>}<a role="option" id={'rxopt'+i} aria-selected={i===idx} href={href}><b>{name}</b><span>{extra}</span></a></div>)}
 <div className="suggest-group">{t('医药测评','AI evaluations')}</div><a className="method-link" href={url('evaluations','#methods')}><b>{t('测评方法','Methods')}</b><span>{t('暂无公开报告','No published reports')}</span></a>
 {!items.length&&<p>{t('没有匹配项，试试通用名或研究注册号。','No matches. Try an ingredient or trial ID.')}</p>}
 <button className="text" onClick={()=>{select(-1);const k=crypto.randomUUID();session.set(k,val.trim());location.assign(url('search','?s='+k))}}>{t('查看全部匹配结果','View all matches')}</button></>}</div>}</div>
}
export function Shell({locale,section,children,home=false,initial=''}:{locale:PharmaLocale,section:string,children:ReactNode,home?:boolean,initial?:string}){
 return <Locale.Provider value={locale}><Layout section={section} home={home} initial={initial}>{children}</Layout></Locale.Provider>
}
function Layout({section,home,initial,children}:{section:string,home:boolean,initial:string,children:ReactNode}){
 const {t,names,url,l}=useRx(),[panel,set]=useState(''),[ids,idsSet]=useState<string[]>([]);
 function commit(next:string[]){idsSet(next);session.set('chosen',next.join(','));if(section==='compare')update({ids:next.join(',')})}
 useEffect(()=>{
 function sync(){const p=params();const x=valid(section==='compare'&&p.has('ids')?p.get('ids')||'':section==='compare'?session.get('chosen'):'');idsSet(section==='compare'?x:[]);if(section==='compare')session.set('chosen',x.join(','))}
 sync();window.addEventListener('pageshow',sync);
 const save=()=>session.set('scroll:'+location.pathname+location.search,''+scrollY);
 const restore=()=>{
   if(!location.hash&&session.get('restore')===location.pathname+location.search){
    session.set('restore','');
    const y=Number(session.get('scroll:'+location.pathname+location.search));
    if(y>0)requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo(0,y)));
   }
 };
 restore();window.addEventListener('pageshow',restore);
 const handle=(event:MouseEvent)=>{const a=(event.target as Element)?.closest?.('a');if(event.defaultPrevented||!a||a.origin!==location.origin||a.pathname===location.pathname||event.ctrlKey||event.metaKey)return;save();session.set('from:'+a.pathname.replace(/\/?$/,'/'),location.pathname+location.search+location.hash);session.set('restore','')};
 document.addEventListener('click',handle);window.addEventListener('pagehide',save);
 return()=>{document.removeEventListener('click',handle);window.removeEventListener('pagehide',save);window.removeEventListener('pageshow',sync);window.removeEventListener('pageshow',restore)}
 },[section]);
 const [find,setFind]=useState(false);
 const [route,setRoute]=useState('');
 const ready=useMounted();
 useEffect(()=>{setRoute(location.pathname+location.search+location.hash)},[section,ids]);
 useEffect(()=>{if(find)document.querySelector<HTMLInputElement>('.rxbar .field input')?.focus()},[find]);
 const nav=<nav aria-label={t('山甲医药导航','Pharma navigation')}><a href={url()} className="back">{t('医药首页','Pharma home')}</a>
 {modules.slice(0,4).map((key,i)=><a href={url(key,ready&&(key==='drugs'||key==='studies')?session.get('filters:'+key):'')} className="navlink" key={key} aria-current={section===key?'page':undefined}><ImageMark i={i}/>{names[i]}</a>)}
 <div className="navmore"><a href={url('versions')} aria-current={section==='versions'?'page':undefined}><History size={18}/>{names[4]}</a><button onClick={()=>set('policy')}><BookOpenText size={18}/>{t('收录与来源','Sources')}</button></div></nav>;
 return <Selection.Provider value={{ids,commit}}><div className="sjrx" lang={l==='zh'?'zh-CN':'en'}>
 {!home&&<div className={'rxbar'+(find?' searching':'')}>
 <div className="brandrow"><a href={url()}>{t('山甲医药','Pangolin Pharma')}</a><ChevronRight size={15}/><span>{section==='search'?t('检索结果','Results'):names[modules.indexOf(section)]}</span></div>
 <button className="mobile" aria-label={t('切换栏目','Sections')} onClick={()=>set('menu')}><Menu size={22}/></button>
 <a href={url()} className="mobile sectionname">{section==='search'?t('检索结果','Results'):names[modules.indexOf(section)]}</a>
 <button className="mobile" aria-label={t('打开搜索','Open search')} aria-expanded={find} onClick={()=>setFind(!find)}>{find?<X size={21}/>:<Search size={21}/>}</button>
 <Finder key={initial} initial={initial} section={section}/>
 </div>}
 {home?<>{children}<div className="mobilelinks rx-home-links"><a href={url('versions')}>{names[4]}</a><button className="text" onClick={()=>set('policy')}>{t('收录说明','Sources')}</button></div></>:<div className="workspace"><aside>{nav}</aside><div className="desk">{children}</div></div>}
 {panel==='menu'&&<Panel title={t('切换栏目','Sections')} close={()=>set('')}>{nav}<div className="line"><a href={l==='en'?'/en/':'/'}>{t('返回山甲实验室','PangolinLab')}</a><SiteLanguageSwitch returnTo={route}/></div></Panel>}
 {panel==='policy'&&<Panel title={t('收录与来源','Scope and sources')} close={()=>set('')}><p>{t('收录中国大陆药品公开资料、企业公告与研究论文。药品按产品、剂型和具体版本核对，研究按注册号去重。资料更新与原件有差异时，相关字段暂停引用。','We distinguish Chinese drug product versions, manufacturer announcements and research, deduplicated by registry ID. Conflicting fields are withheld.')}</p><p>{t('摘要供资料核对，不能替代现行说明书和医生意见。未发布的测评结果不展示。','For reference only. Consult current labels and clinicians. Unpublished evaluations are excluded.')}</p><a href={url('versions')}>{names[4]}</a></Panel>}
 </div></Selection.Provider>
}
export function Back({fallback}:{fallback:string}){
 const {t,url}=useRx();
 const [href,set]=useState(url(fallback));
 useEffect(()=>{const prev=session.get('from:'+location.pathname.replace(/\/?$/,'/'));if(/^\/(en\/)?pharma(?:[/?#]|$)/.test(prev))set(prev)},[]);
 return <a className="text" href={href} onClick={e=>{if(session.get('from:'+location.pathname.replace(/\/?$/,'/'))===href&&document.referrer.startsWith(location.origin+'/')&&history.length>1){e.preventDefault();session.set('restore',href);history.back()}}}>{fallback==='drugs'&&href.includes('/drugs')?t('返回药品目录','Back to medicines'):t('返回','Back')}</a>
}
export function Landing(){
 const {l,t,url,names}=useRx();
 const desc=[t('查说明书与规格','Labels and strengths'),t('查试验与原文','Trials and papers'),t('看 AI 用药回答表现','AI drug answers'),t('并排核对 2–3 款药','Compare 2–3 drugs')];
 return <><section className="mast"><div className="intro"><div className="rx-kicker">PangolinLab / {t('山甲医药','Pharma')}</div><h1>{t('山甲医药','Pangolin Pharma')}</h1><p>{t('从药品事实出发，连接临床证据与 AI 医药测评。','Connect medicine facts, clinical evidence and AI evaluation.')}</p><Finder/><div className="hot"><span>{t('常用检索','Popular')}</span><a href={url('mounjaro')}>{t('穆峰达','Mounjaro')}</a><a href={url('studies','?drug=mounjaro')}>{t('替尔泊肽','Tirzepatide')}</a><a href={url('studies','?id=NCT05024032')}>SURMOUNT-CN</a></div></div><div className="rx-hero-evidence"><span>{t('首期专题','First collection')}</span><strong>{t('体重管理','Weight management')}</strong><div className="rx-hero-meta"><span><b>{medicines.length}</b>{t('款药品','medicines')}</span><span><b>{trials.length}</b>{t('项临床研究','clinical studies')}</span></div><div className="rx-hero-companies"><img src={companyImage('novo').src} alt={t('诺和诺德','Novo Nordisk')}/><img src={companyImage('lilly').src} alt={t('礼来','Lilly')}/></div></div></section>
 <div className="rx-section-heading"><h2>{t('医药资料库','Pharma library')}</h2><small>{t('按需查找、阅读及对比','Find, read and compare')}</small></div>
 <div className="gates">{modules.slice(0,4).map((key,i)=><a className={'gate g'+i} key={key} href={url(key)}><ImageMark i={i}/><div><b>{names[i]}</b><small>{desc[i]}</small></div><ChevronRight size={17}/></a>)}</div>
 <section className="phonehot"><h2>{t('常用检索','Quick searches')}</h2><div className="entry"><a href={url('mounjaro')}>{t('穆峰达','Mounjaro')}</a>·<a href={url('studies','?drug=mounjaro')}>{t('替尔泊肽','Tirzepatide')}</a></div><a className="entry" href={url('studies','?id=NCT05024032')}>SURMOUNT-CN</a></section>
 <div className="front"><section className="rx-front-card"><div className="line"><h2>{t('成人体重管理','Adult weight management')}</h2><a href={url('drugs')}>{t('全部药品','All medicines')}</a></div>
 {medicines.map(d=><a key={d.slug} className="entry" href={url(d.slug)}><img className="rx-company" src={companyImage(d.companyKey).src} alt=""/><div className="rx-drug-copy"><b>{d.brand[l]}</b><span>{d.generic[l]}</span></div><ChevronRight size={17}/></a>)}</section>
 <section className="rx-front-card"><div className="line"><h2>{t('近期资料更新','Recent updates')}</h2><a href={url('versions')}>{names[4]}</a></div>
 {[[t('12 月 12 日','Dec 12'),t('穆峰达 · 多剂量笔说明书更新','Mounjaro · Multi-dose label update'),url('mounjaro')],[t('10 月 21 日','Oct 21'),t('诺和盈 · 体重管理条件待核对','Wegovy · Weight criteria pending'),url('versions')],[t('10 月 19 日','Oct 19'),t('诺和盈 · 配送条件更新','Wegovy · Distribution update'),url('versions','#delivery')],[t('研究原文','Research'),t('SURMOUNT-CN 中国成人研究','SURMOUNT-CN trial'),url('studies','?id=NCT05024032')]].map(([date,title,href])=><a className="entry" key={href} href={href}><span>{date}</span><b>{title}</b></a>)}</section></div></>
}
