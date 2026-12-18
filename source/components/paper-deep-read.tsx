'use client';
import {sitePath,originalSources} from '@/lib/site-path';


import {useEffect,useRef,useState} from 'react';
import {BookOpen,ChartNoAxesCombined,Download,ExternalLink,FileText,Layers,Network,Search,ShieldCheck,X} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {NativeSelect} from '@/components/ui/native-select';
import {Slider} from '@/components/ui/slider';
import {Tabs,TabsContent,TabsList,TabsTrigger} from '@/components/ui/tabs';
import {Sheet,SheetClose,SheetContent,SheetDescription,SheetHeader,SheetTitle} from '@/components/ui/sheet';
import {paperMarkdown,type Comparison,type Paper,type PaperEvidence} from '@/lib/papers';
import './paper-deep-read.css';
import './paper-source-access.css';

type Section='results'|'design'|'limits'|'evidence'|'practice';
type Citation={title:string;pages:number[]};
const defaultSections:{id:Section;label:string;description:string;icon:typeof BookOpen}[]=[
  {id:'results',label:'试验结果',description:'效应、对照与不确定性',icon:ChartNoAxesCombined},
  {id:'design',label:'研究设计',description:'人群、方法与结局',icon:Layers},
  {id:'limits',label:'结论边界',description:'局限与原文校勘',icon:ShieldCheck},
  {id:'evidence',label:'证据索引',description:'搜索并核对原文',icon:Search},
  {id:'practice',label:'评测启发',description:'连接 Bench 与笔记',icon:Network},
];
const kinds={finding:'研究发现',method:'研究方法',limitation:'局限与校勘'};
const policyKinds={finding:'框架主张',method:'证据方法',limitation:'适用边界'};
const signed=(n:number)=>(n>0?'+':'')+n.toFixed(1);
const pValue=(value:string)=>'P'+(value.startsWith('<')?'':'=')+value;
function saveFile(name:string,text:string,type='text/markdown;charset=utf-8'){
  const url=URL.createObjectURL(new Blob([text],{type}));const link=document.createElement('a');
  link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function EffectRange({result}:{result:Comparison}){
  const min=Math.min(-.5,result.low-.5),max=Math.max(5,result.high+.5);
  const x=(value:number)=>40+(value-min)/(max-min)*500;
  return <figure className="deep-range"><svg viewBox="0 0 580 90" role="img" aria-label={`效应 ${signed(result.estimate)} 个百分点，95% 置信区间 ${result.low.toFixed(1)} 至 ${result.high.toFixed(1)} 个百分点，虚线为零效应。`}>
    <line x1="40" x2="540" y1="44" y2="44" stroke="#dbe3e7" strokeWidth="2"/>
    <line x1={x(0)} x2={x(0)} y1="10" y2="67" stroke="#6f6a5f" strokeDasharray="4 4"/>
    <line x1={x(result.low)} x2={x(result.high)} y1="44" y2="44" stroke="#a77d62" strokeWidth="6" strokeLinecap="round"/>
    {[result.low,result.high].map((value,i)=><line key={i} x1={x(value)} x2={x(value)} y1="34" y2="54" stroke="#a77d62" strokeWidth="2"/>)}
    <circle cx={x(result.estimate)} cy="44" r="7" fill="#302b24" stroke="#fff" strokeWidth="2"/>
    {[0,1,2,3,4,5].filter(value=>value>=min&&value<=max).map(value=><text key={value} x={x(value)} y="83" textAnchor="middle" fill="#536773" fontSize="14">{value}</text>)}
  </svg><figcaption><span>圆点：效应估计 · 横线：95% CI</span><span>单位：百分点</span></figcaption></figure>;
}
function EvidenceCard({evidence,onInspect,policy=false}:{evidence:PaperEvidence;onInspect:(title:string,pages:number[])=>void;policy?:boolean}){return <article className="deep-evidence-card"><div className="deep-card-meta"><span>{(policy?policyKinds:kinds)[evidence.kind]}</span><span>{evidence.sourceLabel??('PDF p. '+evidence.pages.join('、'))}</span></div><h3>{evidence.title}</h3><p>{evidence.text}</p>{evidence.sourceUrl?<a className="button deep-cite" href={sitePath(evidence.sourceUrl)} target="_blank" rel="noreferrer"><ExternalLink size={16}/>前往期刊核对</a>:<Button variant="outline" className="deep-cite" onClick={()=>onInspect(evidence.title,evidence.pages)}><FileText size={16}/>核对原文</Button>}</article>;}

export function PaperDeepRead({paper,onRead,onGraph,restoreRequest=0}:{paper:Paper;onRead:(page:number,title:string)=>void;onGraph:()=>void;restoreRequest?:number}){
  const isPolicy=paper.documentType==='policy';
  const isBenchmark=paper.documentType==='benchmark';
  const isResearch=paper.documentType==='research';
  const isNarrative=isBenchmark||isResearch;
  const sections=defaultSections.map(item=>isNarrative?({...item,...({results:{label:'核心解读',description:'研究发现与评价方法'},design:{label:'研究设计',description:'任务、数据与评分单位'},limits:{label:'结论边界',description:'覆盖范围与外推限制'},practice:{label:'测评关联',description:'从论文走向评测实践'}} as Partial<Record<Section,{label:string;description:string}>>)[item.id]}):isPolicy?({...item,...({results:{label:'证据框架',description:'三项假设与分阶段监督'},design:{label:'评测方法',description:'参照、指标与统计门槛'},limits:{label:'适用边界',description:'文件性质与证据限度'}} as Partial<Record<Section,{label:string;description:string}>>)[item.id]}):item);
  const [section,setSection]=useState<Section>('results');
  const [mobile,setMobile]=useState(false);
  const [studyId,setStudyId]=useState(paper.studies[1]?.id??paper.studies[0]?.id??'');
  const [choices,setChoices]=useState<Record<string,string>>(()=>Object.fromEntries(paper.studies.map(study=>[study.id,study.comparisons.find(c=>c.id==='active')?.id??study.comparisons[0]?.id??''])));
  const [scale,setScale]=useState(1000);
  const [query,setQuery]=useState('');
  const [kind,setKind]=useState('all');
  const [citation,setCitation]=useState<Citation|null>(null);
  const [sourcePage,setSourcePage]=useState(1);
  const [sourceError,setSourceError]=useState(false);
  const [sourceRetry,setSourceRetry]=useState(0);
  const panel=useRef<HTMLDivElement>(null);
  const navigation=useRef<HTMLDivElement>(null);
  const lastSection=useRef(section);
  const citationTrigger=useRef<HTMLElement|null>(null);
  const study=paper.studies.find(item=>item.id===studyId);
  const result=study?.comparisons.find(item=>item.id===choices[studyId]);
  const methods=paper.evidence.filter(e=>e.kind==='method');
  const limits=paper.evidence.filter(e=>e.kind==='limitation');
  const filtered=paper.evidence.filter(e=>(kind==='all'||e.kind===kind)&&(!query.trim()||(e.title+' '+e.text).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())));
  const activeSection=sections.find(item=>item.id===section)!;
  useEffect(()=>{const media=matchMedia('(max-width:850px)');const update=()=>setMobile(media.matches);update();media.addEventListener('change',update);return()=>media.removeEventListener('change',update);},[]);
  useEffect(()=>{if(lastSection.current===section)return;lastSection.current=section;requestAnimationFrame(()=>panel.current?.scrollIntoView({block:'start',behavior:'instant'}));},[section]);
  useEffect(()=>{setSourceError(false);},[sourcePage,sourceRetry,citation]);
  useEffect(()=>{if(!mobile)return;const list=navigation.current;const active=list?.querySelector<HTMLElement>('[data-state=active]');if(list&&active)list.scrollTo({left:list.scrollLeft+active.getBoundingClientRect().left-list.getBoundingClientRect().left-2,behavior:'instant'});},[mobile,section]);
  useEffect(()=>{if(!restoreRequest)return;requestAnimationFrame(()=>{const target=citationTrigger.current?.isConnected?citationTrigger.current:panel.current?.querySelector<HTMLElement>('[role=tab][data-state=active]');if(target){target.focus({preventScroll:true});target.scrollIntoView({block:'center',behavior:'instant'});}else{panel.current?.focus({preventScroll:true});panel.current?.scrollIntoView({block:'start',behavior:'instant'});}});},[restoreRequest]);
  function inspect(title:string,pages:number[]){citationTrigger.current=document.activeElement as HTMLElement;setSourcePage(pages[0]??1);setSourceError(false);setCitation({title,pages});}
  const task={format:'shanjia-paper-bench-draft',schemaVersion:1,status:'unvalidated-research-draft',paperId:paper.id,doi:paper.doi,sourceSha256:paper.source.sha256,prompt:paper.practice?.prompt??('围绕这篇论文的研究问题建立评测任务，并核对原文依据：'+paper.question),criteria:paper.practice?.criteria??['保持原始任务和评分定义','逐条引用原文页码','区分论文报告与整理启发','说明覆盖范围和外推限制'],note:'研究草案；尚未经过专家审校、权重设计或模型实测，不自动加入官方 Bench。'};
  return <section className="deep-workspace deep-studio" aria-label="辅助深度阅读">
    <header className="deep-overview"><div><p className="eyebrow">{isPolicy?'文件深读 · 政策与评测方法':'论文深读 · 研究导读'}</p><h1>{isBenchmark?'读懂基准，也看清边界':isPolicy?'从证据走向持续质量保障':'读懂结果，也看清边界'}</h1><p>{paper.oneLine}</p></div></header>
    <Tabs value={section} onValueChange={value=>setSection(value as Section)} orientation={mobile?'horizontal':'vertical'} className="deep-layout">
      <aside className="deep-navigation"><p className="deep-nav-label">阅读目录</p><TabsList ref={navigation} className="deep-nav-list" aria-label="深读章节">{sections.map(item=><TabsTrigger value={item.id} key={item.id}><item.icon size={18}/><span><strong>{item.label}</strong><small>{item.description}</small></span></TabsTrigger>)}</TabsList><div className="deep-nav-foot"><span>{isBenchmark?'基准研究':isPolicy?'政策与方法文件':isResearch?(paper.researchLabel??'研究论文'):paper.studies.length+' 项试验'} · {paper.evidence.length} 条证据</span><span>导读与原文分别展示</span></div></aside>
      <div className="deep-paper" data-reading-root data-reading-label={activeSection.label} ref={panel} tabIndex={-1}><header className="deep-panel-header"><div><p className="eyebrow">{String(sections.findIndex(item=>item.id===section)+1).padStart(2,'0')} / {String(sections.length).padStart(2,'0')}</p><h2>{activeSection.label}</h2></div><span>{activeSection.description}</span></header>
        <TabsContent value="results" className="deep-panel-body">{isNarrative?<><p className="deep-section-intro">{paper.publicationNote}</p><ul className="deep-framework-summary">{paper.summary.map(text=><li key={text}>{text}</li>)}</ul>{paper.resultTable&&<figure className="deep-result-table"><div role="region" aria-label={paper.resultTable.caption} tabIndex={0}><table><caption>{paper.resultTable.caption}</caption><thead><tr>{paper.resultTable.columns.map(column=><th scope="col" key={column}>{column}</th>)}</tr></thead><tbody>{paper.resultTable.rows.map((row,index)=><tr key={index}>{row.map((cell,i)=>i===0?<th scope="row" key={i}>{cell}</th>:<td key={i}>{cell}</td>)}</tr>)}</tbody></table></div><figcaption>{paper.resultTable.note}</figcaption></figure>}<div className="deep-evidence-stack">{paper.evidence.filter(e=>e.kind==='finding').map(e=><EvidenceCard key={e.id} evidence={e} onInspect={inspect}/>)}</div></>:isPolicy?<><p className="deep-section-intro">{paper.publicationNote}</p><ul className="deep-framework-summary">{paper.summary.map(text=><li key={text}>{text}</li>)}</ul><div className="deep-evidence-stack">{paper.evidence.filter(e=>e.kind==='finding').map(e=><EvidenceCard policy={isPolicy} key={e.id} evidence={e} onInspect={inspect}/>)}</div>{paper.framework&&<><h3 className="deep-framework-heading">建议的三阶段试点</h3><div className="deep-evidence-stack">{paper.framework.stages.map(stage=><article className="deep-evidence-card" key={stage.title}><h3>{stage.title}</h3><p>{stage.text}</p><Button variant="outline" className="deep-cite" onClick={()=>inspect(stage.title,stage.pages)}><FileText size={16}/>核对原文 p. {stage.pages.join('、')}</Button></article>)}</div></>}</>:<><p className="deep-section-intro">选择试验与对照，查看同一研究中的效应、置信区间和原文说明。</p>
          {study?<Tabs value={studyId} onValueChange={setStudyId} className="deep-study-tabs"><TabsList aria-label="选择试验" className="deep-trial-list">{paper.studies.map((item,i)=><TabsTrigger key={item.id} value={item.id}><strong>研究 {i+1}</strong><small>{item.season}</small></TabsTrigger>)}</TabsList><TabsContent value={studyId}><div className="deep-study-header"><h3>{study.title}</h3><label>选择对照<NativeSelect aria-label="选择对照" value={choices[studyId]} onChange={e=>setChoices(value=>({...value,[studyId]:e.target.value}))}>{study.comparisons.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</NativeSelect></label></div><dl className="deep-study-facts"><div><dt>分析单位</dt><dd>{study.analyzed.toLocaleString()} 条患者–季观察</dd></div><div><dt>风险人群</dt><dd>{study.risk}</dd></div><div><dt>观察窗口</dt><dd>{study.windowDays} 天</dd></div></dl>
            {result?<section className="deep-result" aria-label="当前对照结果"><p className="deep-result-label">{result.label}</p><div className="deep-effect"><strong>{signed(result.estimate)}<small> 个百分点</small></strong><div><span>95% CI {result.low.toFixed(1)}–{result.high.toFixed(1)}</span><span>{pValue(result.pvalue)}</span></div></div><EffectRange result={result}/><p className="deep-result-detail">{result.detail}</p><Button variant="outline" className="deep-cite" onClick={()=>inspect(result.label,result.pages)}><FileText size={16}/>核对原文 p. {result.pages.join('、')}</Button></section>:<p className="deep-missing">当前试验未提供这项对照结果。</p>}
            {!study.comparisons.some(item=>item.id==='active')&&<p className="deep-context-note">本研究没有普通提醒的主动对照，无法分离提醒本身与风险信息的作用。</p>}
            {result&&<details className="deep-subsection"><summary>按观察次数解释效应</summary><div className="deep-scale"><label htmlFor="deep-scale">按 <strong>{scale.toLocaleString()}</strong> 次患者–季观察换算</label><Slider id="deep-scale" aria-label="观察次数换算" min={1000} max={10000} step={1000} value={[scale]} onValueChange={value=>setScale(value[0])}/><p aria-live="polite">约增加 <strong>{Math.round(scale*result.estimate/100)}</strong> 次接种记录；区间约 {Math.round(scale*result.low/100)}–{Math.round(scale*result.high/100)} 次。</p><small>用于解释原试验效应，不能预测新人群；跨季观察可能包含同一患者。</small></div></details>}
            <details className="deep-subsection"><summary>观察时间与试验细节</summary><p>{study.window}</p>{study.notes.map((note,i)=><p key={i}>{note}</p>)}</details>
            {study.enrolledNote&&<aside className="deep-correction"><strong>原文校勘 · 入组人数</strong><p>{study.enrolledNote}</p><Button variant="outline" className="deep-cite" onClick={()=>inspect('入组人数校勘',[2,9,23])}><FileText size={16}/>核对相关页</Button></aside>}
          </TabsContent></Tabs>:<p className="deep-missing">这篇论文尚未提供结构化试验资料。</p>}</>}
        </TabsContent>
        <TabsContent value="design" className="deep-panel-body"><div className="deep-research-question"><span>{isPolicy?'框架问题':'研究问题'}</span><p>{paper.question}</p></div><dl className="deep-design-facts">{[[isPolicy?'方法':'设计',paper.design],[isPolicy?'范围':isNarrative?'研究范围':'人群',paper.population],[isPolicy?'指标':isNarrative?'结果指标':'结局',paper.outcome]].map(([label,text])=><div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}</dl>{paper.agentEvaluation&&<div className="deep-agent-methods"><h3>Agent 测评的完整流程</h3><ol className="deep-criteria">{paper.agentEvaluation.steps.map((step,i)=><li key={step.title}><span>{String(i+1).padStart(2,'0')}</span><div><h4>{step.title}</h4><p>{step.text}</p></div></li>)}</ol><h3>八类环境与验收依据</h3><p className="deep-section-intro">测试任务数按原文 Table 2 的标准子集；每个环境保留自己的 GT 和评分单位。</p><div className="deep-agent-table-scroll" role="region" aria-label="八类环境与验收依据" tabIndex={0}><table><thead><tr><th scope="col">环境</th><th scope="col">测试任务</th><th scope="col">可见反馈</th><th scope="col">GT / 验收依据</th><th scope="col">主指标</th></tr></thead><tbody>{paper.agentEvaluation.environments.map(env=><tr key={env.code}><th scope="row">{env.code}<br/>{env.name}</th><td>{env.testCount}</td><td>{env.observation}</td><td>{env.gt}</td><td>{env.metric}</td></tr>)}</tbody></table></div><Button variant="outline" className="deep-cite" onClick={()=>inspect('八类环境与标准测试规模',[6])}><FileText size={16}/>核对 Table 2 · p. 6</Button><h3>{paper.agentEvaluation.example.title}</h3><p className="deep-section-intro">{paper.agentEvaluation.example.note}</p><ol className="deep-criteria">{paper.agentEvaluation.example.turns.map((turn,i)=><li key={turn.action}><span>{String(i+1).padStart(2,'0')}</span><div><code>{turn.action}</code><p>{turn.feedback}</p></div></li>)}</ol><p>{paper.agentEvaluation.example.check}</p><Button variant="outline" className="deep-cite" onClick={()=>inspect(paper.agentEvaluation!.example.title,paper.agentEvaluation!.example.pages)}><FileText size={16}/>核对原文 p. {paper.agentEvaluation.example.pages.join('、')}</Button></div>}<div className="deep-evidence-stack">{methods.map(e=><EvidenceCard policy={isPolicy} key={e.id} evidence={e} onInspect={inspect}/>)}</div></TabsContent>
        <TabsContent value="limits" className="deep-panel-body"><p className="deep-section-intro">{isNarrative?'明确评分单位、任务覆盖、验证方法与外推边界。':isPolicy?'核对文件效力、参照标准、观察窗口与真实患者结局。':'把效应放回研究的人群、对照、时间与结局中理解。'}</p><div className="deep-evidence-stack">{limits.map(e=><EvidenceCard policy={isPolicy} key={e.id} evidence={e} onInspect={inspect}/>)}</div><details className="deep-subsection"><summary>全部解释边界</summary><ul>{paper.limitations.map(text=><li key={text}>{text}</li>)}</ul></details></TabsContent>
        <TabsContent value="evidence" className="deep-panel-body"><div className="deep-evidence-controls"><label className="deep-search"><Search size={18}/><input type="search" aria-label="搜索研究证据" value={query} onChange={e=>setQuery(e.target.value)} placeholder={isNarrative?'搜索任务、数据、指标、模型与结果…':isPolicy?'搜索 GT、独立参照、非劣效、监督阶段…':'搜索算法披露、接种、风险原因…'}/>{query&&<Button variant="ghost" size="icon" aria-label="清空证据搜索" onClick={()=>setQuery('')}><X size={16}/></Button>}</label><NativeSelect aria-label="证据类型" value={kind} onChange={e=>setKind(e.target.value)}><option value="all">全部证据</option>{Object.entries(isPolicy?policyKinds:kinds).map(([id,label])=><option value={id} key={id}>{label}</option>)}</NativeSelect></div><p className="deep-result-count" aria-live="polite">{filtered.length} / {paper.evidence.length} 条证据</p>{filtered.length?<div className="deep-evidence-stack">{filtered.map(e=><EvidenceCard policy={isPolicy} key={e.id} evidence={e} onInspect={inspect}/>)}</div>:<div className="deep-empty"><Search size={28}/><h3>没有匹配的证据</h3><p>可以缩短关键词，或查看全部证据。</p><Button variant="outline" onClick={()=>{setQuery('');setKind('all');}}>重置搜索与筛选</Button></div>}</TabsContent>
        <TabsContent value="practice" className="deep-panel-body"><div className="deep-draft-label">研究草案 · 尚未验证</div><h3>把阅读转成评测问题</h3><p className="deep-section-intro">{task.prompt}</p><ol className="deep-criteria">{task.criteria.map((text,i)=><li key={text}><span>{String(i+1).padStart(2,'0')}</span><p>{text}</p></li>)}</ol><p className="deep-context-note">{task.note}</p><div className="deep-actions"><Button variant="outline" onClick={onGraph}><Network size={16}/>查看相关 Bench</Button><Button variant="outline" onClick={()=>saveFile(paper.id+'-bench-draft.json',JSON.stringify(task,null,2),'application/json;charset=utf-8')}><Download size={16}/>导出草案</Button></div></TabsContent>
        <footer className="deep-paper-footer" data-reading-end><Button variant="ghost" onClick={()=>saveFile(paper.id+'-研读.md',paperMarkdown(paper))}><Download size={16}/>导出复盘</Button><a href={sitePath(paper.doi?`https://doi.org/${paper.doi}`:'/papers/assets/'+encodeURIComponent(paper.id)+'/original.pdf')} target="_blank" rel="noreferrer">{paper.doi?'出版方页面':'原始文件'}<ExternalLink size={14}/></a></footer>
      </div>
    </Tabs>
    <Sheet open={!!citation} onOpenChange={open=>{if(!open)setCitation(null);}}><SheetContent data-brand="research" className="deep-source-sheet" showCloseButton={false} onCloseAutoFocus={event=>{event.preventDefault();if(citationTrigger.current?.isConnected&&citationTrigger.current.offsetParent!==null)citationTrigger.current.focus({preventScroll:true});}}><SheetHeader><div className="deep-sheet-topline"><span className="eyebrow">原始证据 · {paper.source.filename}</span><SheetClose asChild><Button variant="ghost" size="icon" aria-label="关闭原文核对"><X size={20}/></Button></SheetClose></div><SheetTitle>{citation?.title}</SheetTitle><SheetDescription>逐页核对引用内容，关闭后继续当前深读。</SheetDescription></SheetHeader><div className="deep-source-pages" role="group" aria-label="引用页码">{citation?.pages.map(page=><Button variant={sourcePage===page?'default':'outline'} aria-pressed={sourcePage===page} key={page} onClick={()=>setSourcePage(page)}>第 {page} 页</Button>)}</div><div className="deep-source-scroll">{originalSources[paper.id]?<a href={originalSources[paper.id]} target="_blank" rel="noreferrer">访问发布方核对原文</a>:sourceError?<div className="deep-empty" role="alert"><p>原文页面暂时未能读取。</p><Button variant="outline" onClick={()=>setSourceRetry(value=>value+1)}>重新加载原文页</Button></div>:<img key={sourcePage+':'+sourceRetry} src={sitePath('/papers/assets/'+encodeURIComponent(paper.id)+'/pages/'+sourcePage+'.webp')} alt={`${paper.source.filename} 原文第 ${sourcePage} 页`} onError={()=>setSourceError(true)}/>}</div><div className="deep-sheet-footer"><Button onClick={()=>{setCitation(null);onRead(sourcePage,citation?.title??'原文证据');}}><BookOpen size={16}/>进入对照阅读</Button><a href={sitePath('/papers/assets/'+encodeURIComponent(paper.id)+'/original.pdf#page='+sourcePage)} target="_blank" rel="noreferrer"><ExternalLink size={16}/>打开 PDF</a></div></SheetContent></Sheet>
  </section>;
}
