'use client';
import {useState,useEffect} from 'react';
import {medicines} from '@/lib/pharma-catalog';
import {trials,type LinkedStudy} from '@/lib/pharma-index';
import {clinicalEvidenceCaution} from '@/lib/pharma-monographs';
import {useRx,params,update,session,Back} from './tools';

export function StudyList({items}:{items:LinkedStudy[]}){
 const {l,t,url}=useRx();
 return items.length?<div className="triallist"><div className="trial label"><b>{t('研究 / 注册号','Study / ID')}</b><span>{t('关联成分','Ingredients')}</span><span>{t('随机人数','Randomized')}</span><span>{t('观察期','Period')}</span><span>{t('操作','Action')}</span></div>{items.map(e=><a className="trial" key={e.identifier} href={url('studies', '?id='+e.identifier)}><div><b>{e.name}</b><small>{e.identifier}</small></div><span>{e.drugs.map(d=>d.generic[l]).join(' / ')}</span><span>{e.participants} {t('人','participants')}</span><span>{e.weeks} {t('周','weeks')}</span><span>{t('查看研究','Read study')}</span></a>)}</div>:<p>{t('没有匹配的研究。','No matching studies.')}</p>
}
export default function Studies(){
 const {l,t,url,names}=useRx();
 const [sel,select]=useState(''),[id,set]=useState('');
 useEffect(()=>{const p=params();set(p.get('id')||'');const value=p.get('drug')||'';if(medicines.some(d=>d.slug===value))select(value)},[]);
 const e=trials.find(x=>x.identifier===id);
 const filtered=(slug:string)=>trials.filter(x=>!slug||x.drugs.some(d=>d.slug===slug));
 if(e)return <Study e={e}/>;
 return <><div className="line"><h1>{names[1]}</h1><button className="soft" onClick={()=>{select('');set('');update({drug:'',id:''});session.set('filters:studies','')}}>{t('清除筛选','Reset')}</button></div>
 {id&&<p role="status">{t('找不到该研究，已返回列表。','Record unavailable. Showing studies.')}</p>}
 <div className="tabs">{['',...medicines.map(x=>x.slug)].map((s,i)=><button key={s} aria-pressed={sel===s} onClick={()=>{select(s);update({drug:s,id:''});session.set('filters:studies',location.search)}}>{s?medicines[i-1].generic[l].replace(/注射液|钙片/g,''):t('全部','All')} {filtered(s).length}</button>)}</div>
 <StudyList items={filtered(sel)}/><div className="line"><small>{t('按注册号去重。头对头研究可以同时关联两款药品。','Studies are counted once by registry ID. A head-to-head trial can link to two medicines.')}</small></div></>
}
// JAMA 2024, doi:10.1001/jama.2024.9217. Reported model estimates, in percentage points.
const outcomes=[{n:70,d:-11.3,lo:-14.3,hi:-8.3},{n:71,d:-15.1,lo:-18.2,hi:-12.1}];
function Interval({e}:{e:LinkedStudy}){
 const {l,t}=useRx(),[focus,set]=useState(-1),[over,hover]=useState(-1);
 const active=focus>=0?focus:over;
 const pos=(x:number)=>(x+20)*5+'%';
 return <div className="interval" onClick={ev=>{if(!(ev.target as Element).closest('button')){set(-1);hover(-1)}}} onKeyDown={ev=>{if(ev.key==='Escape'){set(-1);hover(-1)}}}>
 <h3 className="mobile">{t('与安慰剂的变化率之差 · 百分点','Difference from placebo · percentage points')}</h3>
 <p>{t('圆点为估计值，横线为 95% 置信区间。零线表示无差异。安慰剂组 n = 69。','Dots show estimates, lines show 95% confidence intervals. Zero means no difference. Placebo n = 69.')}</p>
 <div className="plot plothead"><b>{t('随机分组','Groups')}</b><b>{t('与安慰剂相比的变化率之差（百分点）','Difference from placebo (pp)')}</b><b>{t('估计值（95% 置信区间）','Estimate (95% CI)')}</b></div>
 {outcomes.map(({n,d,lo,hi},i)=><button className="plot" key={d} onMouseEnter={()=>hover(i)} onMouseLeave={()=>hover(-1)} onFocus={()=>hover(i)} onBlur={()=>hover(-1)} aria-pressed={focus===i} onClick={()=>{set(focus===i?-1:i);hover(-1)}}><span>{e.arms[i].label[l]}<small>n = {n}</small></span><span aria-hidden="true" className="axis"><i style={{left:pos(lo),width:(hi-lo)*5+'%'}}/><em style={{left:pos(d)}}/></span><b>{d} ({lo} {t('至','to')} {hi})</b></button>)}
 <div className="plot ticks" aria-hidden="true"><span/><span>{[-20,-15,-10,-5,0].map(v=><small key={v}>{v}</small>)}</span></div>
 <div className="plot ticks"><span/><span><small>{t('左侧为替尔泊肽组减重更多','Left favors tirzepatide')}</small><small>{t('0 表示无差异','0 = no difference')}</small></span></div>
 {active>=0&&<p className="notice" role="status">{e.arms[active].label[l]} · n = {outcomes[active].n} · {t('相对安慰剂差值','vs placebo')} {outcomes[active].d} {t('个百分点','pp')} · 95% CI [{outcomes[active].lo}, {outcomes[active].hi}]</p>}
 </div>
}
function Study({e}:{e:LinkedStudy}){
 const {l,t,url}=useRx(),cn=e.identifier==='NCT05024032';
 const [table,set]=useState(true),[copied,copy]=useState('');
 useEffect(()=>{if(cn)set(session.get('format')?session.get('format')==='table':innerWidth<768)},[cn]);
 return <><div className="line"><Back fallback="studies"/><small>{e.identifier}　·　{e.date}</small></div>
 <h1>{e.name}</h1><div className="tags">{e.drugs.map(d=><a key={d.slug} href={url(d.slug)}>{d.brand[l]} · {d.generic[l]}</a>)}</div>
 <div className="notice">{e.design[l]}　·　{e.population[l]}　·　{e.participants} {t('人','participants')}　·　{e.weeks} {t('周','weeks')}</div>
 <div className="line"><h2>{cn?t('第 52 周相对基线的体重变化','Weight change from baseline at week 52'):e.endpoint[l]}</h2>{cn&&<button className="soft" onClick={()=>{session.set('format',table?'plot':'table');set(!table)}}>{table?t('查看区间图','Interval plot'):t('切换数据表','Data table')}</button>}</div><small>{e.estimand[l]}</small>
 {cn&&!table?<Interval e={e}/>:<table className="stats"><thead><tr><th>{t('分组','Group')}</th><th>{t('组内结果','Result')}</th><th>95% CI</th>{cn&&<th>{t('较安慰剂差值 · 百分点（95% CI）','vs placebo · pp (95% CI)')}</th>}</tr></thead>
 <tbody>{e.arms.map((a,i)=><tr key={i}><th>{a.label[l]}{cn&&<small>n = {outcomes[i]?.n||69}</small>}</th><td data-name={t('组内结果','Result')}>{a.value}</td><td data-name="95% CI">{a.ci||t('本摘要未列','Not shown in summary')}</td>{cn&&<td data-name={t('与安慰剂差值 · 百分点','vs placebo · pp')}>{outcomes[i]?outcomes[i].d+' ('+outcomes[i].lo+' – '+outcomes[i].hi+')':t('参照组','Reference')}</td>}</tr>)}</tbody></table>}
 {cn&&!table&&<div className="tags summaryband"><b>{t('组内平均变化','Mean change within group')}</b>{e.arms.map(a=><span key={a.label.en}>{a.label[l]}　<b>{a.value}</b></span>)}</div>}
 <p>{e.interpretation[l]}</p><p className="notice">{clinicalEvidenceCaution[l]}</p>
 <a href={'https://doi.org/'+e.doi} target="_blank" rel="noreferrer">DOI · {e.doi}</a><div className="line"><a href={'https://clinicaltrials.gov/study/'+e.identifier} target="_blank" rel="noreferrer">{t('查看注册记录','Study registration')}</a>
 <button className="text" onClick={async()=>{try{await navigator.clipboard.writeText(e.name+' · '+e.identifier+' · https://doi.org/'+e.doi);copy(t('已复制','Copied'))}catch{copy(e.doi)}}}>{copied||t('复制研究引用','Copy reference')}</button></div></>
}
