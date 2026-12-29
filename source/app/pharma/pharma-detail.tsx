'use client';
import {useEffect,useState} from 'react';
import {ShieldAlert,BookOpenText,FileText,ChevronRight,ExternalLink,Info,CheckCircle2} from 'lucide-react';
import {medicines,type Drug,type PharmaLocale,type Source} from '@/lib/pharma-catalog';
import {monographs,singleMounjaro,labelPages,adverseTables} from '@/lib/pharma-monographs';
import {sourceFor,trials} from '@/lib/pharma-index';
import {Back,Panel,Shell,params,update,useRx} from './tools';
import {pharmaImage,companyImage} from './official-images';

export default function PharmaDetail({drug,locale}:{drug:Drug;locale:PharmaLocale}){
 return <Shell section="drugs" locale={locale}><Reader key={drug.slug} d={drug}/></Shell>
}
function Reader({d}:{d:Drug}){
 const {l,t,url}=useRx(),pic=pharmaImage(d.slug);
 const multi=d.slug==='mounjaro';
 const [single,switchPen]=useState(false),[pos,select]=useState(0);
 const m=multi&&single?singleMounjaro:monographs[d.slug];
 const label=sourceFor(d,multi&&single?'single':'label'),device=multi?sourceFor(d,single?'device-single':'device'):null;
 const pages=labelPages[multi&&single?'mounjaro-single':d.slug];
 const [src,set]=useState<{file:Source;title:string;page?:string}|null>(null),[current,mark]=useState('identity'),[pdf,showPdf]=useState(false);
 const table=adverseTables[d.slug];
 const sections=['identity','indications','presentations','administration','contraindications','safety','warnings','populations','interactions','overdose','pharmacology','clinical','storage','distribution','registration','evidence','sources'].flatMap(id=>{
 const item=m.sections.find(x=>x.id===id);
 const name=item?.title[l]||({presentations:t('规格与装置','Presentations'),evidence:t('相关研究','Studies'),sources:t('说明书原件与版本','Original label & versions')} as Record<string,string>)[id];
 return name?[{id,item,name}]:[]
 });
 useEffect(()=>{
 const p=params();const one=multi&&p.get('device')==='single';switchPen(one);
 const ix=Number(p.get('strength'));if((one?singleMounjaro:monographs[d.slug]).presentations[ix])select(ix);
 const locate=()=>{const top=document.querySelector('.sjrx .chapter-grid')?.getBoundingClientRect().bottom||130;mark(Array.from(document.querySelectorAll<HTMLElement>('.sjrx .record')).filter(x=>x.getBoundingClientRect().top<=top+14).pop()?.id||'identity')};
 const timer=requestAnimationFrame(()=>{document.getElementById(location.hash.slice(1))?.scrollIntoView();locate()});
 window.addEventListener('scroll',locate,{passive:true});return()=>{cancelAnimationFrame(timer);window.removeEventListener('scroll',locate)}
 },[d.slug,multi]);
 const pen=m.presentations[pos]||m.presentations[0];
 const choose=<div className="device-tabs" role="group" aria-label={t('装置版本','Device version')}>{[false,true].map(one=><button key={String(one)} aria-pressed={single===one} onClick={()=>{switchPen(one);select(0);set(null);showPdf(false);update({device:one?'single':'',strength:''})}}>{one?t('单剂量预填充笔','Single-dose pen'):t('多剂量预装笔','Multi-dose pen')}<small>{one?'2026-09-20':'2026-12-12'}</small></button>)}</div>;
 const jump=(id:string)=>requestAnimationFrame(()=>{const n=document.getElementById(id);n?.scrollIntoView();n?.focus({preventScroll:true});history.replaceState(history.state,'','#'+id);mark(id)});
 const reference=(file:Source,title:string,page?:string)=><button className="label-reference" onClick={()=>set({file,title,page})}><BookOpenText size={15}/>{t('出处','Source')} · {file.date}{page?' · '+t('第 ','pp. ')+page+t(' 页',''):''}<ChevronRight size={14}/></button>;
 return <><div className="line"><Back fallback="drugs"/><a className="label-open" href={label.url} target="_blank" rel="noreferrer"><FileText size={16}/>{d.slug==='wegovy'?t('归档说明书原件','Archived label'):t('官方说明书原件','Original label')}<ExternalLink size={14}/></a></div>
 <div className="monograph-head"><div className="monograph-brand"><img src={companyImage(d.companyKey).src} alt={d.company[l]}/><div><div className="mono-badge">{t('中国大陆 · 处方药','Mainland China · Prescription medicine')}</div><h1>{d.brand[l]} <span>{d.generic[l]}</span></h1><p>{d.mechanism[l]} · {d.route[l]}</p></div></div><div className="label-status"><span><CheckCircle2 size={17}/>{d.slug==='wegovy'?t('归档版已核对','Archived label checked'):t('官方原件已核对','Official label checked')}</span><b>{label.date}</b><small>{d.slug==='wegovy'?t('最新版部分条款待确认','Current updates pending'):t('中国说明书修订日','Chinese label revision')}</small></div></div>
 {multi&&choose}
 {d.slug==='wegovy'&&<p className="warning"><Info size={17}/>{t('以下为2026-07-27归档版资料。10月体重管理条件更新尚未取得现行原件，旧BMI阈值暂不展示；其他条款也不得视为已核实的最新版。','Archived 27 Jul 2026 data. October eligibility revisions remain unverified; earlier BMI thresholds are withheld. Other fields are not claimed current.')}</p>}
 <div className="chapter-grid" aria-label={t('说明书章节导航','Label contents')}>{sections.map(({id,name})=><button key={id} aria-current={current===id?'location':undefined} onClick={()=>jump(id)}>{name}</button>)}</div>
 <p className="monograph-note">{t('依据所列中国说明书逐章节整理，可直接查阅药品事实与研究数据。仅供医学信息核对，不替代现行法定说明书或专业处方。','Structured label facts and trial data for medical reference, not a replacement for current authorized labeling or a clinician’s prescription.')}</p>
 {sections.map(({id,item,name})=><section className={'record '+(id==='contraindications'?'risk':'')} key={id} id={id} tabIndex={-1}>
 <div className="record-heading"><h2>{id==='contraindications'&&<ShieldAlert size={19}/>}{name}</h2>{pages[id]&&<small>{t('说明书','Label')} · {t('第 ','pp. ')}{pages[id]}{t(' 页','')}</small>}</div>
 {id==='evidence'?<>{trials.filter(e=>e.drugs.some(drug=>drug.slug===d.slug)).map(e=><a className="entry" key={e.identifier} href={url('studies','?id='+e.identifier)}><b>{e.name}</b><span>{e.endpoint[l]}</span></a>)}<a href={url('studies','?drug='+d.slug)}>{t('查看全部关联研究','All linked studies')}</a></>:item?<>{item.items.map((a,i)=><div className="fact" key={i}><b>{a.label[l]}</b><p>{a.detail[l]}</p></div>)}{item.note&&<small>{item.note[l]}</small>}
 {id==='safety'&&table&&<div className="rx-label-table-wrap"><table className="rx-label-table"><caption>{table.caption[l]}</caption><thead><tr><th>{t('不良反应','Event')}</th>{table.columns.map(x=><th key={x}>{x==='Placebo'?t('安慰剂','Placebo'):x}</th>)}</tr></thead><tbody>{table.rows.map(([name,...rates])=><tr key={name.en}><th scope="row">{name[l]}</th>{rates.map((r,i)=><td key={i}>{r}%</td>)}</tr>)}</tbody></table><small>{t('试验人群、剂量、期限及统计方法不同，发生率不能用于不同药品直接排名。','Populations, doses, durations and methods differ; these rates cannot rank medicines across trials.')}</small></div>}
 {id==='indications'&&d.slug==='wegovy'&&<a className="warning" href={url('versions')}>{t('查看体重管理条件的版本差异','Check the eligibility update')}</a>}
 {reference(item.source==='label'?label:sourceFor(d,item.source),name,pages[id])}</>:id==='presentations'?<>
 <div className="line"><span className="mono-badge">{t('点击各规格查看细节','Select a strength')}</span></div>
 <div className="rx-strengths">{m.presentations.map((p,i)=><button key={p.strength} aria-pressed={i===pos} onClick={()=>{select(i);update({strength:String(i)})}}>{p.dose}</button>)}</div>
 {pen&&<div className="pack"><div className="line"><b>{pen.form[l]} · {pen.strength}</b>{multi&&pen.count==='4'&&<b>{t('4个固定剂量','4 fixed doses')}</b>}</div>
 {multi&&pen.count==='4'&&<div className="parts doses">{[1,2,3,4].map(i=><div key={i}><small>{t('第 '+i+' 剂','Dose '+i)}</small><b>{pen.dose.split('/')[0]}</b><span>{pen.dose.split('/')[1]}</span></div>)}</div>}
 <p>{d.routeKey==='oral'?t('每片','Per tablet'):t('每剂','Per dose')} <b>{pen.dose}</b> {pen.count!=='—'&&pen.count+t(' 剂 / 支',' doses per pen')}</p>
 {pen.registration!=='—'&&<small>{t('批准文号','Registration')} · {pen.registration}</small>}</div>}
 <div className="rx-label-table-wrap"><table className="rx-label-table"><thead><tr><th>{t('整支/单片规格','Presentation')}</th><th>{t('每剂/片','Per dose/tablet')}</th><th>{t('剂数/支','Doses/pen')}</th></tr></thead><tbody>{m.presentations.map(p=><tr key={p.strength}><td>{p.strength}</td><td>{p.dose}</td><td>{p.count}</td></tr>)}</tbody></table></div>
 <p>{m.presentationNote[l]}</p>{device&&<a className="label-open" href={device.url} target="_blank" rel="noreferrer"><BookOpenText size={16}/>{t('装置官方操作指南','Official device instructions')}</a>}{reference(label,name,pages[id])}</>:<>
 <p>{m.scope[l]}</p>
 <div className="label-original-card"><div><FileText size={24}/><div><b>{label.title[l]}</b><small>{label.date} · {label.kind[l]}</small></div></div><div className="tags"><button className="soft" onClick={()=>showPdf(!pdf)}>{pdf?t('收起原件预览','Hide preview'):t('展开原件预览','Preview original')}</button><a className="primary" href={label.url} target="_blank" rel="noreferrer">{t('打开完整说明书 PDF','Open complete label PDF')}</a></div></div>
 {pdf&&<div className="label-preview"><iframe title={label.title[l]} src={label.url} loading="lazy" referrerPolicy="no-referrer"/><small>{t('预览由原始发布方提供。如浏览器不支持嵌入，请打开上方完整PDF。','Preview is served by the source publisher. If embedded viewing is unsupported, open the complete PDF above.')}</small></div>}
 <h3>{t('其他资料与历史版本','Other materials and versions')}</h3>
 {d.sources.filter(a=>a.id!==label.id).map(a=><a className="entry" key={a.id} href={a.url} target="_blank" rel="noreferrer"><b>{a.title[l]}</b><small>{a.date}</small></a>)}
 <details><summary>{t('企业图片资料','Manufacturer media')}</summary><a href={pic.source} target="_blank" rel="noreferrer"><img className="product" src={pic.src} loading="lazy" alt={pic[l]}/>{pic[l]}</a><p>{t('海外包装不代表中国在售规格。','Overseas packs do not represent Chinese presentations.')}</p></details></>}
 </section>)}
 <div className="tags">{medicines.filter(x=>x.slug!==d.slug).map(x=><a key={x.slug} href={url(x.slug)}>{x.brand[l]} · {x.generic[l]}</a>)}</div>
 {src&&<Panel drawer title={t('条款出处','Source')} close={()=>set(null)}><h3>{d.brand[l]} · {src.title}</h3><p>{src.file.title[l]}</p><p>{src.file.kind[l]} · {src.file.date}{src.page?' · '+t('第 ','pp. ')+src.page+t(' 页',''):''}</p><p className="notice">{t('条款按资料版本整理；核对完整原文及适用条件。','Facts are organized by source version; verify the full original and conditions.')}</p><a className="primary" target="_blank" rel="noreferrer" href={src.file.url+(src.page&&!src.file.url.includes('#')&&src.file.url.endsWith('.pdf')?'#page='+src.page.match(/\d+/)?.[0]:'')}>{t('打开对应出处','Open source')}</a></Panel>}</>
}
