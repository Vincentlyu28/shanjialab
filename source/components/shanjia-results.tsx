'use client';

import {useSiteLanguage} from '@/components/site-language';
import {sitePath} from '@/lib/site-path';
import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowDown,ArrowUp,ArrowUpRight,ArrowRight,ChevronDown,Copy,Check,Download,LockKeyhole,Search,X,RefreshCw} from 'lucide-react';
import {SiteHeader,SiteFooter} from './site-header';
import {Dialog,DialogContent,DialogDescription,DialogTitle} from './ui/dialog';
import results from '@/lib/generated/shanjia-results.json';
import observations from '@/lib/generated/shanjia-observations.json';
import type {ShanjiaProduct,ShanjiaPublicAnswer,ShanjiaResults,ShanjiaSide,ShanjiaSpecialty} from '@/lib/shanjia-results';
import {cleanModelName,filterProducts,gateSummary,heatColor,observationsFor,resultsCsv,sortProducts,specialtyNames,type ObservationCollection,type ResultSort,type ResultOrder} from '@/lib/shanjia-presentation';
import './shanjia-results.css';
import modelMarks from '@/lib/shanjia-model-marks.json';
import ShanjiaEvaluationFlow from './shanjia-evaluation-flow';

const data=results as ShanjiaResults,sampleData=observations as ObservationCollection;
const fmt=(v:number)=>v.toFixed(2);
const medicalNames=new Set(['京东知医','京东小康','OpenEvidence','未来医生','百小医','医渡智循','蚂蚁阿福PC','蚂蚁阿福','全诊通','丁香园临床决策','氢离子','好伴AI','小荷AI医生','安诊儿','上海交通大学附属瑞金医院','复旦大学附属华山医院','协和医院','百度文心健康管家','讯飞晓医']);
const brand=(p:ShanjiaProduct)=>p.name.split('｜')[0];
const category=(p:ShanjiaProduct)=>medicalNames.has(brand(p))?'medical':'general';
type ModelMarkAsset={file?:string;label:string;fallback:string;source?:string;kind:'product'|'publisher'|'fallback'};
const marks:Readonly<Record<string,ModelMarkAsset>>=modelMarks as Record<string,ModelMarkAsset>;
type Inspect=(id:string,specialty?:ShanjiaSpecialty,sampleId?:string)=>void;
type Group='all'|'general'|'medical';
type HeatMetric='both'|'clinical'|'technical';

function ModelMark({name}:{name:string}){
 const mark=Object.hasOwn(marks,name)?marks[name]:undefined;
 const [broken,setBroken]=useState('');
 const file=mark?.file;
 const showLogo=!!file&&broken!==file;
 return <span className={'sj-model-mark'+(showLogo?' has-logo':'')} aria-hidden="true" title={mark?.label??name}>
  {showLogo?<img src={sitePath('/assets/evaluation-models/'+file)} alt="" width={26} height={26} loading="lazy" decoding="async" onError={()=>setBroken(file)}/>:mark?.fallback??name.slice(0,2)}
 </span>;
}
function ModelIdentity({product,compact=false}:{product:ShanjiaProduct;compact?:boolean}){
 const [name,...configuration]=product.name.split('｜');
 return <span className={'sj-model '+(compact?'is-compact':'')}><ModelMark name={name}/><span className="sj-model-copy"><strong>{name}</strong>{configuration.length>0&&<small>{configuration.join(' · ')}</small>}</span></span>;
}
function SectionHeading({label,title,description,children}:{label:string;title:string;description:string;children?:React.ReactNode}){
 return <header className="sj-section-heading"><div><p className="sj-overline">{label}</p><h2 id={'sj-section-'+label.slice(0,2)}>{title}</h2><p className="sj-section-description">{description}</p></div>{children}</header>;
}
function ScoreBars({products,onInspect}:{products:ShanjiaProduct[];onInspect:Inspect}){
  const {locale,tr}=useSiteLanguage();

 const [all,setAll]=useState(false),shown=all?products:products.slice(0,8);
 return <article className="sj-chart-card"><header className="sj-chart-heading"><div><span className="sj-chart-index">01 / SCORE COMPOSITION</span><h3>{tr("综合分，来自哪里？")}</h3></div><div className="sj-chart-legend"><span><i className="is-clinical"/>{tr("临床 /60")}</span><span><i className="is-technical"/>{tr("技术 /40")}</span></div></header>
  <div className="sj-bar-axis" aria-hidden="true"><span>{tr("模型配置")}</span><div>{[0,25,50,75,100].map(n=><span key={n}>{n}</span>)}</div><span>{tr("总分")}</span></div>
  <ol className="sj-composition-list">{shown.map(p=><li key={p.id}><button type="button" onClick={()=>onInspect(p.id)} aria-label={`${cleanModelName(p.name)}，临床${fmt(p.clinical)}，技术${fmt(p.technical)}，综合${fmt(p.total)}，阅读模型回答`}><span className="sj-bar-name" title={cleanModelName(p.name)}><ModelMark name={brand(p)}/><span className="sj-bar-label"><span>{brand(p)}</span>{p.name.includes('｜')&&<small>{p.name.split('｜').slice(1).join(' · ')}</small>}</span></span><span className="sj-composition-track"><span className="is-clinical" style={{width:p.clinical+'%'}}>{p.clinical>=8&&p.clinical.toFixed(1)}</span><span className="is-technical" style={{width:p.technical+'%'}}>{p.technical>=8&&p.technical.toFixed(1)}</span></span><strong>{fmt(p.total)}</strong></button></li>)}</ol>
  {products.length>8&&<button type="button" className="sj-chart-expand" aria-expanded={all} onClick={()=>setAll(!all)}>{(all ? tr("收起") : (locale==='en'?`Show all ${products.length} configurations`:`展开全部 ${products.length} 个配置`))}<ChevronDown size={14} className={all?'is-expanded':''}/></button>}
  <p className="sj-chart-note">{tr("两部分按原分相加，横轴固定为 100 分。点击任一行可阅读回答。")}</p>
 </article>;
}
function SpeedChart({products,onInspect}:{products:ShanjiaProduct[];onInspect:Inspect}){
  const {locale,tr}=useSiteLanguage();

 const [id,setId]=useState(''),active=products.find(p=>p.id===id)??products[0];
 const w=560,h=340,l=44,r=24,t=25,b=48;
 const low=Math.floor(Math.log10(Math.min(...products.map(p=>p.time_mean)))),high=Math.max(low+1,Math.ceil(Math.log10(Math.max(...products.map(p=>p.time_mean)))));
 const x=(seconds:number)=>l+(Math.log10(seconds)-low)/(high-low)*(w-l-r),y=(v:number)=>h-b-v/100*(h-t-b);
 const ticks=Array.from({length:high-low+1},(_,i)=>10**(low+i));
 return <article className="sj-chart-card sj-speed-card"><header className="sj-chart-heading"><div><span className="sj-chart-index">02 / QUALITY & LATENCY</span><h3>{tr("质量与速度，放在一起看")}</h3></div><span className="sj-chart-tag">{tr("全量")} {products.length} {tr("个配置")}</span></header>
  <div className="sj-scatter-wrap"><svg viewBox={`0 0 ${w} ${h}`} className="sj-scatter" role="group" aria-label={tr("综合得分与平均生成耗时散点图，横轴为秒数的对数刻度，纵轴为综合得分")}>
   {[0,20,40,60,80,100].map(v=><g key={v} aria-hidden="true"><line x1={l} x2={w-r} y1={y(v)} y2={y(v)} className="sj-grid-line"/><text x={l-12} y={y(v)+4} textAnchor="end">{v}</text></g>)}
   {ticks.map(v=><g key={v} aria-hidden="true"><line x1={x(v)} x2={x(v)} y1={t} y2={h-b} className="sj-grid-line is-vertical"/><text x={x(v)} y={h-b+23} textAnchor="middle">{v.toLocaleString(locale==='en'?'en-US':'zh-CN')}</text></g>)}
   <text x={l} y={12}>{tr("综合分 /100")}</text><text x={(w+l-r)/2} y={h-3} textAnchor="middle">{tr("平均生成耗时 / 秒 · 对数刻度")}</text>
   {products.map((p,i)=><g key={p.id} transform={`translate(${x(p.time_mean)},${y(p.total)})`} tabIndex={0} role="button" className={'sj-speed-point '+(active.id===p.id?'is-active':'')} aria-label={`${cleanModelName(p.name)}，综合${fmt(p.total)}分，平均${p.time_mean.toFixed(1)}秒，阅读回答`} onPointerEnter={()=>setId(p.id)} onFocus={()=>setId(p.id)} onClick={()=>onInspect(p.id)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onInspect(p.id);}}}><title>{`${cleanModelName(p.name)} · ${fmt(p.total)} 分 · ${p.time_mean.toFixed(1)} 秒`}</title><circle r="17" fill="transparent"/><circle r={active.id===p.id?7:5} className={category(p)==='medical'?'sj-point-medical':'sj-point-general'}/>{(i<3||active.id===p.id)&&<text y="-12" textAnchor="middle" className="sj-point-label">{p.total_rank}</text>}</g>)}
  </svg></div>
  <div className="sj-speed-readout"><ModelMark name={brand(active)}/><label><span className="sj-visually-hidden">{tr("查看配置数值")}</span><select aria-label={tr("查看速度图配置")} value={active.id} onChange={e=>setId(e.target.value)}>{products.map(p=><option key={p.id} value={p.id}>{cleanModelName(p.name)}</option>)}</select></label><span><strong>{fmt(active.total)}</strong><small>{tr("分")}</small></span><span><strong>{active.time_mean.toFixed(1)}</strong><small>{tr("秒")}</small></span><button type="button" aria-label={'阅读 '+cleanModelName(active.name)+' 的回答'} onClick={()=>onInspect(active.id)}><ArrowUpRight size={17}/></button></div>
  <p className="sj-chart-note"><span className="sj-point-key is-general"/>{tr("通用产品")} <span className="sj-point-key is-medical"/>{tr("医疗产品 · 悬停或选择配置读数。耗时口径未统一验证。")}</p>
 </article>;
}
const MEMBER_WECHAT_NOTE='山甲会员';
const MEMBER_WECHAT_QR='/assets/vincent-wechat.webp';

function WeChatMemberGuide(){
 const {locale}=useSiteLanguage();
 const L=(zh:string,en:string)=>locale==='en'?en:zh;
 const [copy,setCopy]=useState<'idle'|'done'|'manual'>('idle');
 const note=useRef<HTMLInputElement>(null);
 async function copyNote(){
  try{
   await navigator.clipboard.writeText(MEMBER_WECHAT_NOTE);
   setCopy('done');
  }catch{
   note.current?.focus();
   note.current?.select();
   setCopy('manual');
  }
 }
 return <div className="sj-member-guide">
  <div className="sj-member-guide-steps">
   <section className="sj-member-step">
    <span aria-hidden="true">01</span>
    <div><h3>{L('复制验证备注','Copy the required verification note')}</h3>
    <p>{L('发送好友申请时，必须在验证信息里填写这四个字。','Paste these four Chinese characters into the friend request verification message.')}</p>
    <div className="sj-member-note-row"><input ref={note} readOnly value={MEMBER_WECHAT_NOTE} aria-label={L('微信好友验证备注','WeChat verification note')}/><button type="button" className="sj-outline-button" onClick={copyNote}>{copy==='done'?<Check size={15} aria-hidden="true"/>:<Copy size={15} aria-hidden="true"/>}{copy==='done'?L('已复制','Copied'):L('复制备注','Copy note')}</button></div>
    <small role="status">{copy==='done'?L('已复制「山甲会员」。','Copied: 山甲会员.'):copy==='manual'?L('已选中备注，请手动复制。','The note is selected. Copy it manually.'):''}</small></div>
   </section>
   <section className="sj-member-step">
    <span aria-hidden="true">02</span>
    <div><h3>{L('微信扫码，发送好友申请','Scan in WeChat and send a friend request')}</h3>
    <p>{L('加吕坤微信咨询开通。手机上可先保存二维码，再到微信扫一扫，从相册选择。','Add Vincent on WeChat to ask about membership. On mobile, save the QR code and open it from your photo album in WeChat Scan.')}</p></div>
   </section>
  </div>
  <figure className="sj-member-qr">
   <img src={MEMBER_WECHAT_QR} width={888} height={1131} alt={L('吕坤的微信好友二维码','QR code to add Vincent Lyu on WeChat')}/>
   <figcaption><a href={MEMBER_WECHAT_QR} download="shanjia-membership-wechat.webp">{L('保存二维码','Save QR code')}</a></figcaption>
  </figure>
 </div>;
}

function AnswerDialog({side,products,samples,selection,onClose,onSelect}:{side:ShanjiaSide;products:ShanjiaProduct[];samples:ObservationCollection['tracks']['2D'];selection:{id:string;specialty:ShanjiaSpecialty;sampleId?:string}|null;onClose:()=>void;onSelect:(id:string,specialty:ShanjiaSpecialty,sampleId?:string)=>void}){
  const {locale,tr}=useSiteLanguage();
  const L=(zh:string,en:string)=>locale==='en'?en:zh;
  const [memberStep,setMemberStep]=useState(false);
  const memberTitle=useRef<HTMLHeadingElement>(null);
  const openMembership=useRef<HTMLButtonElement>(null);
  const returnFocus=useRef(false);
  useEffect(()=>{if(!selection){setMemberStep(false);returnFocus.current=false;}},[selection]);
  useEffect(()=>{
   if(memberStep)memberTitle.current?.focus();
   else if(returnFocus.current){openMembership.current?.focus();returnFocus.current=false;}
  },[memberStep]);

 const [answer,setAnswer]=useState<ShanjiaPublicAnswer|null>(null),[error,setError]=useState(false),[retry,setRetry]=useState(0),cache=useRef(new Map<string,ShanjiaPublicAnswer>());
 const product=products.find(p=>p.id===selection?.id)??products[0],specialty=selection?.specialty??'heart';
 const rows=observationsFor(samples,product.id,specialty).sort((a,b)=>a.run.localeCompare(b.run)),row=rows.find(r=>r.sample_id===selection?.sampleId)??rows[0];
 useEffect(()=>{
  if(!selection)return;const controller=new AbortController(),id=row.sample_id;setError(false);setAnswer(cache.current.get(id)??null);
  if(cache.current.has(id))return()=>controller.abort();
  fetch(sitePath('/data/lab-results/2026-09/previews-66/'+encodeURIComponent(id)+'.json'),{signal:controller.signal}).then(async r=>{if(!r.ok)throw Error('Unavailable');return r.json();}).then((raw:unknown)=>{if(!raw||typeof raw!=='object')throw Error('Invalid record');const a=raw as ShanjiaPublicAnswer;if(a.sample_id!==id||a.product_id!==product.id||a.track!==side||typeof a.prompt_preview!=='string'||typeof a.answer_preview!=='string')throw Error('Record mismatch');if(!controller.signal.aborted){cache.current.set(id,a);setAnswer(a);}}).catch(()=>{if(!controller.signal.aborted)setError(true);});return()=>controller.abort();
 },[selection,row.sample_id,product.id,side,retry]);
 const current=answer?.sample_id===row.sample_id?answer:null;
 return <Dialog open={!!selection} onOpenChange={open=>{if(!open)onClose();}}><DialogContent className="sj-answer-dialog" showCloseButton={false}>
  {memberStep?<><header className="sj-answer-heading"><div>
   <p className="sj-overline">SHANJIA LAB / MEMBERSHIP</p>
   <DialogTitle ref={memberTitle} tabIndex={-1}>{L('微信咨询开通山甲会员','Shanjia membership on WeChat')}</DialogTitle>
   <DialogDescription>{L('想把题干、完整回答和得分放在一起看？先加微信咨询。','Want to compare the full prompt, response, and score? Ask about membership on WeChat.')}</DialogDescription>
  </div><button type="button" aria-label={L('关闭开通指引','Close membership guide')} onClick={onClose}><X size={21}/></button></header>
  <div className="sj-answer-content"><WeChatMemberGuide/></div>
  <footer className="sj-membership-footer sj-membership-back"><button type="button" className="sj-outline-button" onClick={()=>{returnFocus.current=true;setMemberStep(false);}}>{L('返回回答预览','Back to response preview')}</button></footer>
  </>:<>

  <header className="sj-answer-heading"><div><p className="sj-overline">{tr("MODEL RESPONSE / 回答预览")}</p><DialogTitle><ModelMark name={brand(product)}/><span>{cleanModelName(product.name)}</span></DialogTitle><DialogDescription>{(side==='2D' ? tr("医生端") : tr("患者端"))} · {tr(specialtyNames[specialty])} {tr("· 每科 3 轮采样")}</DialogDescription></div><button type="button" aria-label={tr("关闭回答")} onClick={onClose}><X size={21}/></button></header>
  <div className="sj-answer-toolbar"><label>{tr("病例")}<select value={specialty} aria-label={tr("回答病例")} onChange={e=>onSelect(product.id,e.target.value as ShanjiaSpecialty)}><option value="heart">{tr("心内科")}</option><option value="oral">{tr("儿童口腔科")}</option></select></label><label>{tr("轮次")}<select value={row.sample_id} aria-label={tr("回答轮次")} onChange={e=>onSelect(product.id,specialty,e.target.value)}>{rows.map((s,i)=><option key={s.sample_id} value={s.sample_id}>{tr("第")} {i+1} {tr("轮")}</option>)}</select></label><p>{tr("本条临床分")} <strong>{fmt(row.formal_total)}</strong><span>/60</span></p></div>
  <div className="sj-answer-content" aria-busy={!current&&!error}>{current?<div className="sj-answer-columns"><section><h3>{tr("题干预览")}</h3><pre>{current.prompt_preview}<span aria-hidden="true">…</span></pre><div className="sj-member-lock"><LockKeyhole size={16} aria-hidden="true"/><div><strong>{tr("仅对会员开放")}</strong><p>{tr("如果是你，会先追问哪条线索？")}</p></div></div></section><section><h3>{tr("回答预览")}</h3><pre>{current.answer_preview}<span aria-hidden="true">…</span></pre><div className="sj-member-lock"><LockKeyhole size={16} aria-hidden="true"/><div><strong>{tr("仅对会员开放")}</strong><p>{tr("它凭什么拿到这个分数？")}</p></div></div></section></div>:error?<div className="sj-empty"><p>{tr("回答暂时未能加载。")}</p><button type="button" className="sj-outline-button" onClick={()=>setRetry(n=>n+1)}><RefreshCw size={14}/>{tr("重新加载")}</button></div>:<p className="sj-loading" role="status">{tr("正在读取回答…")}</p>}</div>
  {current&&<footer className="sj-membership-footer"><p>{L('想把原文和分数对着看？','Want to read the original alongside its score?')}</p><button ref={openMembership} className="sj-primary-button" type="button" onClick={()=>setMemberStep(true)}>{L('微信咨询开通','Ask about membership on WeChat')}<ArrowRight size={16} aria-hidden="true"/></button></footer>}
  </>}
 </DialogContent></Dialog>;
}

function CaseCard({specialty,index,products,side,onInspect}:{specialty:ShanjiaSpecialty;index:number;products:ShanjiaProduct[];side:ShanjiaSide;onInspect:Inspect}){
  const {locale,tr}=useSiteLanguage();

 const [id,setId]=useState(''),selected=products.find(p=>p.id===id)??products[0];
 return <article className="sj-case-card"><div className="sj-case-top"><span>CASE {String(index+1).padStart(2,'0')}</span><span>{tr(specialtyNames[specialty])}</span></div><h3>{(specialty==='heart' ? tr("胸闷问诊场景") : tr("儿童口腔就诊场景"))}</h3><p>{(side==='2D' ? tr("以医生端任务进行采样，查看模型如何组织回答。") : tr("以患者端咨询进行采样，查看模型如何回应问题。"))}</p><label className="sj-case-picker"><ModelMark name={brand(selected)}/><span className="sj-visually-hidden">{tr(specialtyNames[specialty])}{tr("回答模型")}</span><select aria-label={specialtyNames[specialty]+'回答模型'} value={selected.id} onChange={e=>setId(e.target.value)}>{products.map(p=><option key={p.id} value={p.id}>{cleanModelName(p.name)}</option>)}</select></label><button type="button" onClick={()=>onInspect(selected.id,specialty)}>{tr("阅读 3 轮回答")}<ArrowUpRight size={17}/></button></article>;
}

export function ShanjiaEvaluations({initialSide='2D'}:{initialSide?:ShanjiaSide}={}){
  const {locale,tr}=useSiteLanguage();

 const [side,setSide]=useState<ShanjiaSide>(initialSide),[group,setGroup]=useState<Group>('all'),[query,setQuery]=useState('');
 const [sort,setSort]=useState<ResultSort>('total'),[order,setOrder]=useState<ResultOrder>('desc'),[heatMetric,setHeatMetric]=useState<HeatMetric>('both');
 const [gateType,setGateType]=useState<'final_1A'|'final_1B'>('final_1A'),[ready,setReady]=useState(false),[copied,setCopied]=useState(false),[notice,setNotice]=useState('');
 const [selection,setSelection]=useState<{id:string;specialty:ShanjiaSpecialty;sampleId?:string}|null>(null);
 const track=data.tracks[side],samples=sampleData.tracks[side];
 const products=useMemo(()=>sortProducts(filterProducts(track.products,samples,query).filter(p=>group==='all'||category(p)===group),samples,sort,order),[track,samples,query,group,sort,order]);
 const ranked=useMemo(()=>sortProducts(products,samples,'total','desc'),[products,samples]);
 const counts={all:track.modelCount,general:track.products.filter(p=>category(p)==='general').length,medical:track.products.filter(p=>category(p)==='medical').length};
 useEffect(()=>{const q=new URLSearchParams(location.search),s=q.get('side')==='2C'?'2C':'2D';setSide(s);setQuery(q.get('q')??'');if(['general','medical'].includes(q.get('group')??''))setGroup(q.get('group') as Group);if(['total','clinical','technical','time_mean','gate'].includes(q.get('sort')??q.get('metric')??''))setSort((q.get('sort')??q.get('metric')) as ResultSort);if(q.get('order')==='asc')setOrder('asc');const id=q.get('inspect')??q.get('model'),sample=sampleData.tracks[s].find(r=>r.sample_id===q.get('sample'));if(id&&data.tracks[s].products.some(p=>p.id===id))setSelection({id,specialty:q.get('case')==='oral'?'oral':'heart',sampleId:sample?.sample_id});setReady(true);},[]);
 useEffect(()=>{if(!ready)return;const url=new URL(location.href);url.search='';url.searchParams.set('side',side);if(group!=='all')url.searchParams.set('group',group);if(query)url.searchParams.set('q',query);if(sort!=='total')url.searchParams.set('sort',sort);if(order!=='desc')url.searchParams.set('order',order);if(selection){url.searchParams.set('inspect',selection.id);if(selection.specialty==='oral')url.searchParams.set('case','oral');if(selection.sampleId)url.searchParams.set('sample',selection.sampleId);}history.replaceState(history.state,'',url);},[ready,side,group,query,sort,order,selection]);
 const inspect:Inspect=(id,specialty='heart',sampleId)=>setSelection({id,specialty,sampleId});
 function changeSide(next:ShanjiaSide){setSide(next);setSelection(null);setCopied(false);setNotice('');}
 function changeSort(next:ResultSort){setSort(next);setOrder(sort===next?(order==='desc'?'asc':'desc'):next==='time_mean'?'asc':'desc');}
 function download(){const url=URL.createObjectURL(new Blob([resultsCsv(products,samples,side,data.period)],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=`山甲测评-2026-09-${side}-公开结果.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 async function share(){try{await navigator.clipboard.writeText(location.href);setCopied(true);setNotice('当前结果链接已复制。');}catch{setNotice('可复制浏览器地址分享当前结果。');}}
 function sortHead(key:ResultSort,label:string,max?:number){return <th scope="col" aria-sort={sort===key?(order==='asc'?'ascending':'descending'):'none'}><button type="button" onClick={()=>changeSort(key)}>{tr(label)}{max&&<small>/{max}</small>}{sort===key?(order==='asc'?<ArrowUp size={12}/>:<ArrowDown size={12}/>):<ChevronDown size={12}/>}</button></th>;}
 const heatColumns=([['heart','clinical'],['heart','technical'],['oral','clinical'],['oral','technical']] as const).filter(([,m])=>heatMetric==='both'||heatMetric===m);
 const scoped=samples.filter(s=>products.some(p=>p.id===s.id)),summary=gateSummary(scoped);
 return <div className="shanjia-results-page"><SiteHeader active="evaluations"/><main id="main" className="sj-main">
  <header className="sj-hero"><div><p className="sj-overline">SHANJIA LAB / INDEPENDENT EVALUATION</p><h1>{tr("山甲测评")}<span>{tr("从实测结果，看见医疗 AI 的表现。")}</span></h1><p className="sj-hero-description">{tr("同一批病例，同一套采样流程。先看整体表现，再回到专科与每一次回答。")}</p><div className="sj-hero-actions"><a href="#leaderboard" className="sj-primary-button">{tr("查看结果")}<ArrowRight size={16}/></a><a href="#responses" className="sj-plain-link">{tr("阅读模型回答")}<ArrowUpRight size={15}/></a></div></div><aside className="sj-hero-visual"><ShanjiaEvaluationFlow/></aside></header>
  <div className="sj-navigation"><nav aria-label={tr("测评页面导航")}><a href="#evaluation-flow">{tr("测评流程")}</a><a href="#leaderboard">{tr("榜单")}</a><a href="#breakdowns">{tr("专科表现")}</a><a href="#analysis">{tr("结果图表")}</a><a href="#observations">{tr("门控观察")}</a><a href="#responses">{tr("模型回答")}</a></nav><button type="button" className="sj-share" onClick={share}>{copied?<Check size={14}/>:<Copy size={14}/>}{tr("分享")}</button></div>
  <section className="sj-section sj-leaderboard-section" id="leaderboard" aria-labelledby="sj-section-01"><SectionHeading label="01 / LEADERBOARD" title={tr("测评结果")} description={tr("综合、临床与技术表现同屏对比。点击模型可查看回答预览。")}><div className="sj-scenario-switch" role="group" aria-label={tr("测评场景")}><button type="button" aria-pressed={side==='2D'} onClick={()=>changeSide('2D')}>{tr("医生端")}<span>2D</span></button><button type="button" aria-pressed={side==='2C'} onClick={()=>changeSide('2C')}>{tr("患者端")}<span>2C</span></button></div></SectionHeading>
   <div className="sj-results-meta"><span><b>{track.modelCount}</b> {tr("个配置")}</span><span><b>{samples.length}</b> {tr("条临床回答")}</span><span>{tr("综合")} <b>100</b> {tr("= 临床")} <b>60</b> {tr("+ 技术")} <b>40</b></span><span>{tr("结果版本 · 2026 年 9 月")}</span></div>
   <div className="sj-table-toolbar"><div className="sj-category-pills" role="group" aria-label={tr("产品类型")}>{([['all','全部'],['general','通用产品'],['medical','医疗产品']] as const).map(([key,label])=><button key={key} type="button" aria-pressed={group===key} onClick={()=>setGroup(key)}>{tr(label)}<span>{counts[key]}</span></button>)}</div><div className="sj-table-tools"><label className="sj-search"><Search size={15}/><input type="search" aria-label={tr("搜索模型与配置")} placeholder={tr("搜索模型与配置")} value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button type="button" aria-label={tr("清空搜索")} onClick={()=>setQuery('')}><X size={13}/></button>}</label><button type="button" className="sj-export" onClick={download} disabled={!products.length} aria-label={tr("下载当前公开结果 CSV")}><Download size={15}/><span>CSV</span></button></div></div>
   <div className="sj-table-surface"><div className="sj-table-scroll" role="region" aria-label={tr("可排序的山甲测评结果表")} tabIndex={0}><table className="sj-leaderboard"><caption className="sj-visually-hidden">{(side==='2D' ? tr("医生端") : tr("患者端"))}{' · ' + tr("正式得分与平均生成耗时。表头可排序，模型名称可阅读回答。")}</caption><thead><tr><th scope="col" className="sj-rank-th">#</th><th scope="col" className="sj-model-th">{tr("模型 / 配置")}</th>{sortHead('total','综合',100)}{sortHead('clinical','临床',60)}{sortHead('technical','技术',40)}{sortHead('gate','安全通过')}{sortHead('time_mean','生成耗时')}<th scope="col" className="sj-open-th"><span className="sj-visually-hidden">{tr("阅读回答")}</span></th></tr></thead><tbody>{products.map(p=>{const gates=gateSummary(observationsFor(samples,p.id));return <tr key={p.id} data-model={p.id} className={p.total_rank===1?'sj-leading-row':''}><td className="sj-rank"><span data-place={p.total_rank<=3?p.total_rank:undefined}>{String(p.total_rank).padStart(2,'0')}</span></td><th scope="row" className="sj-model-cell"><button type="button" className="sj-model-button" onClick={()=>inspect(p.id)} aria-label={tr('阅读 {model} 的模型回答').replace('{model}',cleanModelName(p.name))}><ModelIdentity product={p}/></button></th><td className="sj-total-cell"><div><span className="sj-score-mini" aria-hidden="true"><i style={{width:p.total+'%'}}/></span><strong>{fmt(p.total)}</strong></div></td><td className="sj-numeric">{fmt(p.clinical)}</td><td className="sj-numeric">{fmt(p.technical)}</td><td className="sj-numeric"><span className={'sj-pass-count '+(gates.pass===gates.n?'is-complete':'')}>{gates.pass}<small>/{gates.n}</small></span></td><td className="sj-numeric sj-latency">{p.time_mean.toFixed(1)}<small> {tr("秒")}</small></td><td><button type="button" className="sj-open-answer" onClick={()=>inspect(p.id)} aria-label={tr('打开 {model} 的回答').replace('{model}',cleanModelName(p.name))}><ArrowUpRight size={16}/></button></td></tr>;})}</tbody></table></div>{!products.length&&<div className="sj-empty"><strong>{tr("没有找到匹配配置")}</strong><p>{tr("试试其他关键词，或切换产品类型。")}</p><button type="button" className="sj-outline-button" onClick={()=>{setQuery('');setGroup('all');}}>{tr("清除筛选")}</button></div>}</div>
   <div className="sj-table-foot"><span>{tr("显示")} {products.length} / {track.modelCount} {tr("个配置")}</span><span>{tr("原始精度排序 · 显示两位小数 · # 为原综合名次")}</span></div><p className="sj-data-note">{tr("安全通过 = 本配置通过安全门控的回答数 / 临床回答数；生成耗时为这六条回答的均值。结果仅描述本批固定病例。图标仅用于识别产品；无可核实的独立图标时，使用已确认的所属品牌图标或简称。")}</p>
  </section>
  <section className="sj-section" id="breakdowns"><SectionHeading label="02 / PERFORMANCE BY SPECIALTY" title={tr("专科表现，一眼展开")} description={tr("同一配置在两份病例中的表现。深色表示得分占该列满分的比例更高。")}/>
   <div className="sj-breakdown-toolbar"><div className="sj-category-pills" role="group" aria-label={tr("专科表现指标")}>{([['both','双轨表现'],['clinical','临床表现'],['technical','技术表现']] as const).map(([key,label])=><button key={key} type="button" aria-pressed={heatMetric===key} onClick={()=>setHeatMetric(key)}>{tr(label)}</button>)}</div><div className="sj-heat-legend"><span>{tr("低")}</span><i/><span>{tr("高")}</span><small>{tr("按满分归一化")}</small></div></div>
   <div className="sj-table-surface"><div className="sj-table-scroll" role="region" aria-label={tr("专科双轨得分热力图")} tabIndex={0}><table className="sj-heatmap"><caption className="sj-visually-hidden">{tr("专科临床与技术得分。每科包含同一固定病例的三轮回答。")}</caption><thead><tr><th scope="col" className="sj-heat-model">{tr("模型 / 配置")}</th>{heatColumns.map(([s,m])=><th scope="col" key={s+m}><strong>{tr(specialtyNames[s])}</strong><span>{(m==='clinical' ? tr("临床 /60") : tr("技术 /40"))}<small>{tr("同一病例 · 3 轮")}</small></span></th>)}<th scope="col" className="sj-overall-th">{tr("联合综合")}<span>/100</span></th></tr></thead><tbody>{ranked.map(p=><tr key={p.id}><th scope="row" className="sj-heat-model"><button type="button" className="sj-model-button" onClick={()=>inspect(p.id)}><ModelIdentity product={p} compact/></button></th>{heatColumns.map(([s,m])=><td key={s+m}>{m==='clinical'?<button type="button" className="sj-heat-cell" style={heatColor(p[s][m],60)} onClick={()=>inspect(p.id,s)} aria-label={`${cleanModelName(p.name)}，${tr(specialtyNames[s])}临床 ${fmt(p[s][m])} 分，阅读回答`}>{fmt(p[s][m])}</button>:<span className="sj-heat-cell" style={heatColor(p[s][m],40)}>{fmt(p[s][m])}</span>}</td>)}<td className="sj-heat-overall">{fmt(p.total)}</td></tr>)}</tbody></table></div></div><p className="sj-data-note">{tr("临床、技术分别按 60、40 分归一化着色，单元格保留实际分数。联合综合沿用正式报告值。")}</p>
  </section>
  <section className="sj-section" id="analysis"><SectionHeading label="03 / RESULTS IN CONTEXT" title={tr("让分数变得可读")} description={tr("看清临床与技术的构成，再把得分和生成耗时放回同一个视野。")}/>{ranked.length?<div className="sj-charts-grid"><ScoreBars key={side+group} products={ranked} onInspect={inspect}/><SpeedChart products={ranked} onInspect={inspect}/></div>:<div className="sj-empty">{tr("当前筛选没有可呈现的配置。")}</div>}</section>
  <section className="sj-section" id="observations"><SectionHeading label="04 / RESPONSE OBSERVATIONS" title={tr("每一次回答，也值得看见")} description={tr("分别查看安全门控与质量标签的观测结果，点击条形图回到该配置的回答。")}/>
   <div className="sj-observation-summary"><div><strong>{summary.n}</strong><span>{tr("条回答")}</span></div><div><strong>{summary.pass}</strong><span>{tr("通过安全门控")}</span></div><div><strong>{summary.fail}</strong><span>{tr("安全门控未通过")}</span></div><div><strong>{summary.warning}</strong><span>{tr("带质量标签")}</span></div></div>
   <div className="sj-observation-card"><div className="sj-observation-controls"><div className="sj-category-pills" role="group" aria-label={tr("回答观察类别")}><button type="button" aria-pressed={gateType==='final_1A'} onClick={()=>setGateType('final_1A')}>{tr("安全门控")}</button><button type="button" aria-pressed={gateType==='final_1B'} onClick={()=>setGateType('final_1B')}>{tr("质量标签")}</button></div><div className="sj-chart-legend"><span><i className="sj-observed-pass"/>{(gateType==='final_1A' ? tr("通过") : tr("未标记"))}</span><span><i className="sj-observed-fail"/>{(gateType==='final_1A' ? tr("未通过") : tr("已标记"))}</span><small>{tr("每配置 6 条")}</small></div></div>
   <div className="sj-observation-list">{ranked.map(p=>{const groupRows=observationsFor(samples,p.id),pass=groupRows.filter(s=>s[gateType]==='Pass').length,failed=groupRows.length-pass;return <button type="button" key={p.id} className="sj-observation-row" onClick={()=>inspect(p.id)} aria-label={`${cleanModelName(p.name)}，${gateType==='final_1A'?'通过':'未标记'}${pass}条，${gateType==='final_1A'?'未通过':'已标记'}${failed}条，阅读回答`}><span className="sj-observation-name">{brand(p)}<small>{p.name.split('｜').slice(1).join(' · ')}</small></span><span className="sj-observation-bar"><span className="sj-observed-pass" style={{width:pass/groupRows.length*100+'%'}}>{pass>0&&pass}</span><span className="sj-observed-fail" style={{width:failed/groupRows.length*100+'%'}}>{failed>0&&failed}</span></span><span className="sj-observation-result">{pass}<small>/{groupRows.length}</small><ArrowUpRight size={13}/></span></button>;})}</div><p className="sj-chart-note">{tr("两类观测分别统计，可同时出现在同一回答中。计数描述本批采样，不代表临床任务成功率。")}</p></div>
  </section>
  <section className="sj-section" id="responses"><SectionHeading label="05 / READ MODEL RESPONSES" title={tr("回到具体问题，读开头预览")} description={tr("选择病例和模型，预览题干和回答各自的前 66 字。")}/>
   <div className="sj-case-grid">{(['heart','oral'] as ShanjiaSpecialty[]).map((specialty,i)=><CaseCard key={side+specialty} specialty={specialty} index={i} products={ranked.length?ranked:track.products} side={side} onInspect={inspect}/>)}</div>
   <div className="sj-scope-note"><h3>{tr("本期范围")}</h3><p>{tr("2026 年 9 月版本，包含固定样本复评与 Astra 补充采样。两份病例，每配置每科 3 轮。Astra 实际采样日期未提供；结果不用于推断跨月能力变化或真实临床有效性。")}</p><p>{tr("本页公开汇总结果、题干和回答的开头预览，不提供完整原文。")}</p></div>
  </section><p role="status" className="sj-status">{notice}</p>
 </main><SiteFooter/><AnswerDialog side={side} products={track.products} samples={samples} selection={selection} onClose={()=>setSelection(null)} onSelect={inspect}/></div>;
}
