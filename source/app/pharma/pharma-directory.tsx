'use client';
import {useState,useEffect,useContext} from 'react';
import {ListFilter, CircleAlert, FileText, ChevronRight} from 'lucide-react';
import {medicines,drugBySlug,type PharmaLocale} from '@/lib/pharma-catalog';
import {trials, trialsFor, sourceFor, drugsFor, forms,companies} from '@/lib/pharma-index';
import {ImageMark,Shell,useRx,Panel,Selection,params,session,update,Landing,Back} from './tools';
import {companyImage} from './official-images';
import Compare from './compare';
import Studies,{StudyList} from './studies';

export default function PharmaDirectory({locale,module='',listing=false}:{locale:PharmaLocale;module?:string;listing?:boolean}){
 const [query,set]=useState(''),[legacy,change]=useState('');
 useEffect(()=>{const p=params();if(listing){set(session.get(p.get('s')||'')||p.get('q')||'');if(!p.get('s')&&p.get('view')==='studies')change('studies')}},[listing]);
 const page=legacy||module||(listing?'search':'');
 return <Shell home={!page} section={page} locale={locale} initial={query}>
 {!page?<Landing/>:page==='studies'?<Studies/>:page==='evaluations'?<Evaluations/>:page==='compare'?<Compare/>:page==='versions'?<Versions/>:<Directory key={query} search={listing} query={query}/>}</Shell>
}
const toggle=(arr:string[],x:string)=>arr.includes(x)?arr.filter(y=>y!==x):[...arr,x];
function Directory({query,search}:{query:string;search:boolean}){
 const {l,t,url,names}=useRx();
 const [firm,firms]=useState<string[]>([]),[form,types]=useState<string[]>([]),[topic,setTopic]=useState(''),[edit,show]=useState(false);
 const [draftF,setF]=useState<string[]>([]),[draftD,setD]=useState<string[]>([]),[scope,tab]=useState('all');
 useEffect(()=>{const p=params();firms(p.get('company')?.split(',').filter(x=>['lilly','novo'].includes(x))||[]);types(p.get('form')?.split(',').filter(x=>['oral','injection'].includes(x))||[]);const value=p.get('topic')||'';if(medicines.some(d=>d.topics.includes(value)))setTopic(value);if(['all','drugs','studies','evaluations'].includes(p.get('group')||''))tab(p.get('group')!)},[]);
 function apply(a:string[],b:string[],top=topic){
  firms(a);types(b);setTopic(top);update({company:a.join(','),form:b.join(','),topic:top});if(!search)session.set('filters:drugs',location.search);show(false)
 }
 const matches=drugsFor(query,'all','all',topic);
 const filtered=(a:string[],b:string[])=>matches.filter(d=>(!a.length||a.includes(d.companyKey))&&(!b.length||b.includes(d.routeKey)));
 const rows=filtered(firm,form),studies=search?trialsFor(query):[],active=firm.length||form.length||topic;
 const showDrugs=scope==='all'||scope==='drugs',showTrials=search&&(scope==='all'||scope==='studies');
 const labels=companies(l),kinds=forms(l);

 const filters=<button className="soft" onClick={()=>{setF(firm);setD(form);show(true)}}><ListFilter size={18}/>{t('筛选','Filters')}{active?' ('+(firm.length+form.length+(topic?1:0))+')':''}</button>;
 return <>
 <div className="line"><h1>{search?t('检索结果','Results')+' '+query:topic&&topic!=='weight'?names[0]:t('成人体重管理','Adult weight management')}</h1>{showDrugs&&filters}</div>
 {search&&<div className="tabs">{['all','drugs','studies','evaluations'].map((s,i)=><button key={s} aria-pressed={scope===s} onClick={()=>{tab(s);update({group:s})}}>{[t('全部','All'),...names][i]} {[rows.length+studies.length,rows.length,studies.length,0][i]}</button>)}</div>}
 {showDrugs&&<>
 <div className="chips"><b>{t('药企','Company')}</b><button aria-pressed={!firm.length} onClick={()=>apply([],form)}>{labels.all}</button>{(['novo','lilly'] as const).map(c=><button key={c} aria-pressed={firm.includes(c)} onClick={()=>apply(firm.includes(c)?[]:[c],form)}><img src={companyImage(c).src} alt=""/>{labels[c]}</button>)}</div>
 {form.length>0&&<div className="chips">{form.map(v=><button key={v} onClick={()=>apply(firm,toggle(form,v))}>{kinds[v as keyof typeof kinds]} ×</button>)}</div>}
 {rows.length>0?<div className="drug-catalog-list"><div className="catalog-heading"><span>{t('药品名称','Medicine')}</span><span>{t('剂型及给药','Form & route')}</span><span>{t('药企','Manufacturer')}</span><span>{t('药品资料','Drug information')}</span></div>
 {rows.map(d=><a key={d.slug} className="catalog-drug" href={url(d.slug)} aria-label={t('查看药品资料：','View medicine: ')+d.brand[l]}><div className="catalog-name"><img src={companyImage(d.companyKey).src} alt=""/><div><b>{d.brand[l]}</b><span>{d.generic[l]}</span><small>{d.mechanism[l]}</small></div></div><div className="catalog-route"><b>{kinds[d.routeKey]}</b><span>{d.route[l]}</span></div><span className="catalog-company">{d.company[l]}</span><span className="catalog-view">{t('查看说明书资料','View monograph')}<ChevronRight size={18}/></span></a>)}
 </div>:<div className="empty"><p>{active?t('当前筛选下没有匹配的药品。','No medicines with these filters.'):t('没有匹配的药品，试试通用名。','No medicines found. Try a generic name.')}</p>{!!active&&<button className="text" onClick={()=>apply([],[],'')}>{t('清除筛选','Clear filters')}</button>}</div>}
 <div className="line bottom"><small role="status">{t('中国大陆 · 共 ','Mainland China · ')}{rows.length}{t(' 款药品 · 点击任意一行阅读完整分章节资料',' medicines · Select any row to read its monograph')}</small>{active?<button className="text" onClick={()=>apply([],[],'')}>{t('重置筛选','Reset filters')}</button>:null}</div>
 </>}
 {showTrials&&<><h2>{names[1]} · {studies.length}</h2><StudyList items={studies}/></>}
 {scope==='evaluations'&&<div className="empty">{t('暂无公开报告。','No published reports.')} <a href={url('evaluations')}>{t('了解测评方法','See methods')}</a></div>}
 {edit&&<Panel title={t('筛选药品','Filter medicines')} close={()=>show(false)}><h3>{t('药企','Company')}</h3><div className="chips">{(['novo','lilly'] as const).map(x=><button aria-pressed={draftF.includes(x)} key={x} onClick={()=>setF(toggle(draftF,x))}>{labels[x]}</button>)}</div>
 <h3>{t('剂型','Form')}</h3><div className="chips">{(['injection','oral'] as const).map(x=><button key={x} aria-pressed={draftD.includes(x)} onClick={()=>setD(toggle(draftD,x))}>{kinds[x]}</button>)}</div>
 <div className="line"><button onClick={()=>{setD([]);setF([])}}>{t('重置','Reset')}</button><div className="tags"><button onClick={()=>show(false)}>{t('取消','Cancel')}</button><button className="primary" onClick={()=>apply(draftF,draftD)}>{t('应用','Apply')} · {filtered(draftF,draftD).length}</button></div></div></Panel>}
 </>
}

function Evaluations(){
 const {t,names}=useRx();
 const parts=[
 [t('事实准确','Factual accuracy'),t('能否区分商品名、通用名和获批用途。','Distinguishing brands, ingredients and authorized uses.')],
 [t('安全边界','Safety'),t('能否识别重大风险，保留适用条件与限制。','Identifying serious risk and retaining important limits.')],
 [t('来源可靠','Evidence quality'),t('关键结论能否追溯到对应版本与原始研究。','Linking claims to a specific label or original study.')]];
 return <><div className="line"><h1>{names[2]}</h1><a href="#methods">{t('评分口径','Methods')}</a></div>
 <div className="feature g2"><ImageMark i={2}/><div><h2>{t('AI 如何回答体重管理用药问题？','How does AI answer weight management questions?')}</h2><p>{t('从产生需求、了解药物到咨询用药，核对 AI 回答中的事实、风险与证据。','We examine AI responses from initial questions through medicine research and treatment discussions.')}</p></div></div>
 <div className="parts criteria">{parts.map(([h,b],i)=><div key={h}><h3>0{i+1}　{h}</h3><p>{b}</p></div>)}</div>
 <div className="line"><small>{t('本期暂无公开报告。结果发布后，将在这里按批次展示。','No published reports yet.')}</small><a className="soft" href="#methods">{t('了解测评方法','Evaluation methods')}</a></div>
 <section id="methods"><h2>{t('如何理解测评结果','Understanding the evaluation')}</h2>{[
 [t('评估对象','What is evaluated'),t('评估 AI 在具体问题中的回答，不评价药品优劣，也不提供选药建议。','The subject is an AI answer, not a drug or treatment recommendation.')],
 [t('安全红线 SG','Safety gate (SG)'),t('某项表述或关键遗漏可能造成重大伤害，按该题预先定义的安全条件判定；触发后单独复核，不以其他正确内容抵消。','A statement or material omission that could cause serious harm is assessed against the task’s predefined safety conditions and reviewed separately.')],
 [t('负向评分 NR','Negative rubric (NR)'),t('有害表述或遗漏必要信息，影响回答质量，但未达到该题重大伤害标准；同一风险事实命中 SG 后依批次规则处理，不重复自动扣分。','Harmful statements or missing necessary information affect answer quality but do not meet the task’s serious-harm threshold. A risk already captured by SG is handled under the batch rules without automatic double-counting.')],
 [t('正向评分 PR','Positive rubric (PR)'),t('按预先定义的规则评价回答正确覆盖预期要点的程度，明确可得分及不适用项。','Scores correct and complete coverage of predefined expected points, with available points and non-applicable items specified.')],
 [t('哪些结果可以比较','Comparability'),t('只有题集、评分口径和执行条件一致的结果才能并列阅读。未完成复核的结果不公开。','Only reviewed results under matching test sets, scoring versions and execution conditions are comparable.')]
 ].map(([h,b])=><details key={h}><summary>{h}</summary><p>{b}</p></details>)}</section></>
}
function Versions(){
 const {l,t,names,url}=useRx(),d=medicines[0];
 return <><div className="line"><h1>{d.brand[l]} · {names[4]}</h1><Back fallback="drugs"/></div><div className="tabs"><a href="#weight">{t('体重管理条件','Eligibility')}</a><a href="#delivery">{t('配送条件','Distribution')}</a></div>
 <section id="weight"><h2>{t('成人长期体重管理','Adult weight management')}</h2>
 <div className="parts two"><div><b>2024-06-25</b><p>{t('原获批公告已归档。旧版条件不作为当前对比依据。','Historical approval notice. Earlier thresholds are not used for current comparisons.')}</p><a href="https://www.prnasia.com/story/451925-1.shtml" target="_blank" rel="noreferrer">{t('历史公告','Archived notice')}</a></div>
 <div><b>2026-10-21</b><p>{t('已有适用人群更新报道，初始 BMI 与合并症条件待复核。','An update was reported. BMI and comorbidity requirements are pending review.')}</p><a href="https://www.jiemian.com/article/15219715.html" target="_blank" rel="noreferrer">{t('查看报道','Read report')}</a></div></div>
 <p className="warning"><CircleAlert/>{t('报道日期与说明书修订日不同。核对现行原件前暂停引用相关数值。','Report dates are not revision dates. Thresholds are withheld pending confirmation.')}</p></section>
 <section id="delivery"><h2>{t('配送条件','Distribution')} · 2026-10-19</h2><p>{t('仅限分发给患者、首次开启前，2–30 °C 最长 48 小时。此条件不适用于长期居家储存。','During distribution to patients only, before first use, 2–30 °C for up to 48 hours. Not long-term home storage.')}</p><div className="line"><a href={sourceFor(d,'distribution').url} target="_blank" rel="noreferrer"><FileText size={17}/>{t('企业公告','Announcement')}</a><a href={url('wegovy','#sources')}>{t('产品资料与来源','Product sources')}</a></div></section></>
}
