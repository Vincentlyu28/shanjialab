'use client';
import {useContext,useEffect,useState} from 'react';
import {Plus,X} from 'lucide-react';
import {drugBySlug,medicines,type Drug} from '@/lib/pharma-catalog';
import {drugsFor,forms,sourceFor,trials} from '@/lib/pharma-index';
import {useRx,Selection,Panel,params,update} from './tools';

export default function Compare(){
 const {t,l,url,names}=useRx(),{ids,commit}=useContext(Selection);
 const [draft,set]=useState<string[]>([]),[dialog,open]=useState(''),[q,search]=useState(''),[diff,change]=useState(false),[slot,swap]=useState(-1),[candidate,setCandidate]=useState('');
 const [mobile,narrow]=useState(false),[cols,pair]=useState([0,1]);
 useEffect(()=>{change(params().get('diff')==='1');const m=matchMedia('(max-width:767px)');const sync=()=>narrow(m.matches);sync();m.addEventListener('change',sync);return()=>m.removeEventListener('change',sync)},[]);
 const shown=ids.length===3&&mobile?cols.map(i=>ids[i]):ids;
 function pick(){set(ids);search('');open('pick')}
 function chooseColumn(i:number,kind:'switch'|'replace'){swap(i);setCandidate(kind==='switch'?shown[i]:ids[i]);open(kind)}
 function confirmColumn(){if(dialog==='switch'){const next=ids.indexOf(candidate);if(next>=0)pair(cols.map((n,j)=>slot===j?next:n))}else if(dialog==='replace'&&candidate&&slot>=0){const next=ids.map((id,i)=>i===slot?candidate:id);commit(next)}open('')}
 function save(next:string[]){commit(next);pair([0,1]);open('')}
 function remove(x:string){save(ids.filter(i=>i!==x))}
 const rows:[string,(d:Drug)=>string,boolean?][]=[
 [t('通用名','Generic name'),d=>d.generic[l]],
 [t('药企','Company'),d=>d.company[l]],
 [t('剂型','Form'),d=>forms(l)[d.routeKey]],
 [t('给药途径','Route'),d=>d.route[l]],
 [t('初始 BMI · 条件一','Initial BMI · A'),d=>d.slug==='wegovy'?t('待核对','Pending'):d.slug==='mounjaro'?'≥28 kg/m²':'≥30 kg/m²',true],
 [t('或 · 条件二','Or · B'),d=>d.slug==='wegovy'?t('待核对，暂不引用旧阈值','Pending verification'):(d.slug==='mounjaro'?'≥24 kg/m²':t('≥27 且 ＜30 kg/m²','≥27 and <30 kg/m²'))+t(' 且伴至少一种体重相关合并症',' with at least one weight-related comorbidity'),true],
 [t('药理机制','Mechanism'),d=>d.mechanism[l]],
 [t('批准用途','Approved uses'),d=>d.slug==='mounjaro'?t('长期体重管理 / 成人2型糖尿病 / 肥胖成人中重度OSA','Weight management / adult T2D / moderate–severe OSA in adults with obesity'):d.slug==='muyouda'?t('成人长期体重管理','Adult weight management'):t('体重管理 / 特定心血管风险降低 / MASH（附条件）','Weight management / selected CV risk reduction / MASH (conditional)')],
 [t('体重管理维持剂量','Weight-management maintenance'),d=>d.slug==='mounjaro'?'5 / 10 / 15 mg '+t('每周','weekly'):d.slug==='muyouda'?'5.5 / 9 / 14.5 / 17.2 mg '+t('每日','daily'):'2.4 mg '+t('每周，部分人群可用1.7 mg（归档版本）','weekly; 1.7 mg in selected patients (archived label)')],
 [t('说明书版本','Label version'),d=>d.labelState[l]],
 [t('相关研究','Studies'),d=>String(trials.filter(e=>e.drugs.includes(d)).length)],
 ];
 const drugs=shown.map(s=>drugBySlug(s)!);
 const same=rows.filter(([,read,keep])=>!keep&&new Set(drugs.map(read)).size===1);
 const results=drugsFor(q);
 const title=t('选择药品','Choose medicines');
 return <><div className="line"><h1>{ids.length>1?t('成人长期体重管理　/　中国大陆','Weight management · Mainland China'):names[3]}</h1><div className="tags">{ids.length>0&&<button onClick={()=>open('clear')}>{t('清空','Clear')}</button>}{ids.length>1&&<button className="soft" aria-pressed={diff} onClick={()=>{change(!diff);update({diff:diff?'':'1'})}}>{diff?t('全部字段','All fields'):t('只看差异','Differences only')}</button>}{ids.length>1?<button className="primary" onClick={pick}>{t('调整药品','Edit selection')}</button>:<button className="primary" onClick={pick}>{t('选择药品','Choose medicines')}</button>}</div></div>
 {ids.length<2?<><p>{t('核对中国大陆同一用途下的产品资料，一次选择 2 至 3 款。','Compare 2–3 products for the same use in mainland China.')}</p><div className="slots">{[0,1,2].map(i=>{const d=drugBySlug(ids[i]);return d?<div className="slot" key={i}><b>{d.brand[l]}</b>{d.generic[l]}<button onClick={()=>remove(d.slug)}>{t('移除','Remove')}</button></div>:<button className="slot" key={i} onClick={pick}><Plus/>{t('添加第 '+(i+1)+' 款药品','Add medicine '+(i+1))}</button>})}</div><div className="line"><p role="status">{ids.length?t('已选 1 款，再选 1 款即可对比。','Select one more medicine.'):t('尚未选择药品','No medicines selected')}</p>{ids.length?<button className="primary" onClick={pick}>{t('添加药品','Add medicine')}</button>:<button className="primary" onClick={pick}>{t('选择药品','Choose medicines')}</button>}</div></>:<>
 <p className="notice">{t('中国大陆 · 成人长期体重管理。均需配合控制饮食和增加运动。初始 BMI 两项条件满足其一，能否用药仍需医生评估。','Mainland China · Adult weight management with diet and exercise. Either initial BMI condition applies. Clinical assessment is still needed.')}</p>
 {mobile&&ids.length>2&&<small>{t('点击列头药名，切换第三款。','Tap a column title to switch medicines.')}</small>}
 <table className="comparison"><thead><tr><th>{t('项目','Field')}</th>{drugs.map((d,i)=><th key={d.slug}>{mobile&&ids.length===3?<button className="text" onClick={()=>chooseColumn(i,'switch')}>{d.brand[l]} ⌄</button>:<a href={url(d.slug)}>{d.brand[l]}</a>}{!mobile&&ids.length<3&&<button className="text replace" onClick={()=>chooseColumn(i,'replace')}>{t('替换','Replace')}</button>}<button aria-label={t('移除','Remove ')+d.brand[l]} onClick={()=>remove(d.slug)}><X size={16}/></button></th>)}</tr></thead>
 <tbody>{rows.map(row=>diff&&same.includes(row)?null:<tr key={row[0]}><th scope="row">{row[0]}</th>{drugs.map(d=><td className={row[2]&&d.slug==='wegovy'?'pending':''} key={d.slug} data-name={d.brand[l]}>{row[0]===t('相关研究','Studies')?<a href={url('studies','?drug='+d.slug)}>{row[1](d)} {t('项研究','studies')}</a>:row[1](d)}</td>)}</tr>)}<tr><th>{t('核对依据','Sources')}</th>{drugs.map(d=><td key={d.slug} data-name={d.brand[l]}>{d.slug==='wegovy'?<a href={url('versions')}>{t('查看版本差异','Version history')}</a>:<a href={sourceFor(d,'label').url} target="_blank" rel="noreferrer">{t('查看依据','Source')}</a>}</td>)}</tr></tbody></table>
 {diff&&<p role="status">{same.length?t('已收起相同字段 · ','Hidden fields · ')+same.map(r=>r[0]).join(' / '):t('无可隐藏的相同字段','No identical fields to hide')}</p>}
 {shown.includes('wegovy')&&<p className="warning">{t('诺和盈体重管理条件存在版本差异，相关数值暂不参与比较。','Wegovy thresholds are pending verification and excluded from comparison.')}</p>}
 <small>{t('资料摘要供核对，不提供药品推荐。头对头研究与多款药相关，数量不可直接相加。','For reference only. Shared trials cannot be added across columns.')}</small></>}
 {dialog==='pick'&&<Panel title={title} close={()=>open('')}><input className="picksearch" value={q} aria-label={title} placeholder={t('药名、通用名或药企','Product, ingredient or company')} onChange={e=>search(e.target.value)}/>
 {results.map(d=><label className="option" key={d.slug}><input type="checkbox" checked={draft.includes(d.slug)} disabled={draft.length>=3&&!draft.includes(d.slug)} onChange={()=>set(draft.includes(d.slug)?draft.filter(i=>i!==d.slug):[...draft,d.slug])}/><span><b>{d.brand[l]}</b><br/>{d.generic[l]}</span><small>{d.company[l]}</small></label>)}
 {!results.length&&<button className="text" onClick={()=>search('')}>{t('无匹配，清除搜索词','No match. Reset search')}</button>}
 <p aria-live="polite">{t('已选','Selected')} {draft.length} / 3　{draft.map(i=>drugBySlug(i)!.brand[l]).join('、')}</p>
 <div className="line"><button onClick={()=>set([])}>{t('清空草稿','Reset')}</button><div className="tags"><button onClick={()=>open('')}>{t('取消','Cancel')}</button><button className="primary" disabled={!draft.length} onClick={()=>save(draft)}>{draft.length<2?t('保存','Save'):t('确认并对比','Compare')}</button></div></div></Panel>}
 {dialog==='clear'&&<Panel title={t('清空已选药品？','Clear selection?')} close={()=>open('')}><p>{t('保留目录中的筛选条件。','Directory filters will not change.')}</p><div className="line"><button onClick={()=>open('')}>{t('取消','Cancel')}</button><button className="primary" onClick={()=>save([])}>{t('确认清空','Clear all')}</button></div></Panel>}
 {(dialog==='switch'||dialog==='replace')&&<Panel title={t('替换本列药品','Replace this column')} close={()=>open('')}><p>{dialog==='switch'?t('只切换当前显示列，已选药品不变。','Only switch the displayed column; selection remains unchanged.'):t('确认后只替换当前列，保留其他药品与显示顺序。','Only this column changes after confirmation.')}</p>
 {(dialog==='switch'?ids.map(i=>drugBySlug(i)!):medicines).map(d=>{const blocked=dialog==='switch'?shown.some((x,j)=>j!==slot&&x===d.slug):ids.some((x,j)=>j!==slot&&x===d.slug);return <label key={d.slug} className="option"><input type="radio" name="replace-drug" disabled={blocked} checked={candidate===d.slug} onChange={()=>setCandidate(d.slug)}/><span><b>{d.brand[l]}</b><br/>{d.generic[l]}</span>{blocked&&<small>{t('其他列已显示','Already in another column')}</small>}</label>})}
 <div className="line"><button onClick={()=>open('')}>{t('取消','Cancel')}</button><button className="primary" disabled={!candidate} onClick={confirmColumn}>{t('确认替换','Confirm replacement')}</button></div></Panel>}</>
}
