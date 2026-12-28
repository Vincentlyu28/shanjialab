'use client';
import {localizedHref} from '@/lib/language-routes';
import {useSiteLanguage} from '@/components/site-language';
import {sitePath} from '@/lib/site-path';


import {blogDate,blogHref,blogPosts,topReadBlogPosts} from '@/lib/blog';
import {BlogViewBadge} from './blog-view-badge';
import {useBlogViews} from './blog-views';
import {useEffect,useRef,useState} from 'react';
import {papers,paperHref,type Paper} from '@/lib/papers';
import './home-page.css';
import {HospitalBanner} from './hospital-banner';
import {PatientChartEnglishKey} from './patient-chart-english-key';
import './home-editorial.css';

const chartSrc='/assets/home-patient-eval-original.png';
type ShelfItem={id:string; title:string; series:string; theme:string; source:string; credit:string; url:string; figure?:string;alt?:string;license?:true;labels?:readonly string[]};
const featuredShelf:readonly ShelfItem[] = [
  {id:'openevidence-clinician-use-2026',title:'医生如何用 OpenEvidence？',series:'临床 AI 使用',theme:'clinical',source:'Patel 等 · JAMA',credit:'据论文数据重绘',url:'https://doi.org/10.1001/jama.2026.21868'},
  {id:'rare-phenix-2026',title:'怎样从病历提取罕见病线索？',series:'罕见病表型',theme:'rare',source:'Shyr 等 · npj Digital Medicine',credit:'Shyr 等 · 原文图 1',url:'https://doi.org/10.1038/s41746-026-03275-0',figure:'/assets/paper-covers/rare-phenix-fig1.webp',alt:'RARE-PHENIX 的表型提取、标准化与排序三步流程',license:true},
  {id:'code4detail-tot-icd-2026',title:'AI 能沿着 ICD 树完成病历编码吗？',series:'病历编码',theme:'coding',source:'Xu 等 · Findings of ACL 2026',credit:'Xu 等 · 原文图 2 局部',url:'https://aclanthology.org/2026.findings-acl.191/',figure:'/assets/paper-covers/code4detail-fig2-detail.webp',alt:'ICD 编码智能体的工具、检索与编码树流程局部',license:true},
  {id:'flu-risk-communication-2026',title:'风险提示能改变接种行为吗？',series:'风险沟通',theme:'flu',source:'Rosenbaum 等 · Nature Human Behaviour',credit:'据三项试验数据重绘',url:'https://doi.org/10.1038/s41562-026-02603-4'},
] as const;

const bookDesign:Record<string,{title:string;series:string;theme:string;labels:readonly string[]}>={
  'oaip-healthcare-ai-sandbox-2026':{title:'医疗 AI 沙盒怎样积累安全证据？',series:'医疗 AI 监管',theme:'policy',labels:['临床参照','分阶段监督','上线后监测']},
  'healthbench-professional':{title:'怎样测真实临床对话？',series:'专业医疗评测',theme:'clinical-flow',labels:['照护咨询','文书写作','医学研究']},
  'kurate-2610-07306':{title:'怎样判断一篇研究的质量？',series:'文献证据质量',theme:'evidence',labels:['论文','研究注册','试验方案']},
  'meddistract-2610-08585':{title:'背景噪声如何干扰 AI 写病历？',series:'临床文书与推理',theme:'noise',labels:['患者信息','杂谈与背景讲话','临床笔记']},
  'meddistractqa-2504-01201':{title:'医学问答会被无关线索带偏吗？',series:'医学问答',theme:'question',labels:['原始问题','加入无关线索','比较是否答对']},
  'agentbench-2308-03688':{title:'怎样测 Agent 的行动能力？',series:'智能体评测',theme:'agent',labels:['初始环境','动作与反馈','目标验收']},
  'checklist-2005-04118':{title:'除了准确率，还能怎样测模型？',series:'行为测试',theme:'check',labels:['基本能力','无关变化','关键变化']},
  'patientagentbench-2607-25485':{title:'医疗 Agent 能安全替患者办事吗？',series:'患者端智能体',theme:'patients',labels:['任务完成','操作准确','行动前分诊']},
  'ddi-uncertainty-2026':{title:'药物相互作用不确定时，AI 会停下吗？',series:'用药安全',theme:'medicine',labels:['识别相互作用','校准不确定性','暂缓与复核']},
};
function makeBook(paper:Paper):ShelfItem{
  const design=bookDesign[paper.id]??{title:paper.title,series:paper.journal,theme:'evidence',labels:paper.tags.slice(0,3)};
  const author=paper.authors[0]?.split(' ').at(-1);
  return {id:paper.id,...design,source:author?author+' 等 · '+paper.journal:paper.journal,
    credit:'山甲阅读导图（非原图）',
    url:paper.doi?'https://doi.org/'+paper.doi:(paper.originalUrl??paper.sources.find(source=>source.url)?.url??paperHref(paper.id))};
}
const readyPapers=papers.filter(p=>p.readerReview?.status==='ready');
const shelf=[...featuredShelf,...readyPapers.filter(p=>!featuredShelf.some(book=>book.id===p.id)).map(makeBook)];

function CoverVisual({item}:{item:ShelfItem}){
  if (item.figure) return <img className="pl-figure-paper" src={sitePath(item.figure)} alt={item.alt} loading="lazy" decoding="async"/>;
  if(item.theme==='flu') return <div className="pl-figure-flu">
    <p>高风险提示 vs 未发研究短信</p>
    <div className="pl-figure-bars" aria-label="三项试验分别增加 1.7、2.6 和 3.5 个百分点">
      {[1.7,2.6,3.5].map((v,i)=><div key={v}><b>+{v}</b><i style={{height:v*27}}/><span>试验 {i+1}</span></div>)}
    </div><small>接种率差值 · 百分点</small>
  </div>;
  if(item.labels) return <div className="pl-figure-map">
    <svg viewBox="0 0 260 145" preserveAspectRatio="none" fill="none" aria-hidden="true"><path d="M12 104C59 98 87 26 125 35s56 54 124 23M12 113C59 108 89 35 127 44s54 52 122 23M12 122c50-6 81-73 117-69s53 51 120 22" stroke="currentColor" strokeWidth="1.4"/><circle cx="28" cy="97" r="20" stroke="currentColor"/><circle cx="211" cy="67" r="31" stroke="currentColor"/><circle cx="211" cy="67" r="39" stroke="currentColor" strokeDasharray="2 6"/></svg>
    <ul>{item.labels.map(label=><li key={label}>{label}</li>)}</ul>
  </div>;
  return <div className="pl-figure-clinical">
    <p>医生最常问什么？</p>
    <div><b>33.1%</b><span>治疗与管理</span><i style={{width:'66.2%'}}/></div>
    <div><b>13.9%</b><span>诊断</span><i style={{width:'27.8%'}}/></div>
    <small>占医生查询的比例 · 横条满格为 50%</small>
  </div>;
}

const wrapPhase=(n:number,size:number)=>((n%size)+size)%size;
function PaperShelf(){
  const track=useRef<HTMLUListElement>(null);
  const phase=useRef(1.5);
  const draw=useRef<()=>void>(()=>{});
  const [arc,setArc]=useState(false);
  const [playing,setPlaying]=useState(false);
  const [inView,setInView]=useState(false);
  const [focused,setFocused]=useState(false);
  const [hover,setHover]=useState(false);

  useEffect(()=>{
    const row=track.current;if(!row)return;
    const media=window.matchMedia('(min-width: 740px) and (prefers-reduced-motion: no-preference)');
    const sync=()=>{setArc(media.matches);setPlaying(media.matches);};
    sync();media.addEventListener('change',sync);
    const observer=new IntersectionObserver(([entry])=>setInView(entry.isIntersecting),{threshold:.1});
    observer.observe(row);
    return()=>{observer.disconnect();media.removeEventListener('change',sync);};
  },[]);

  useEffect(()=>{
    const row=track.current;if(!row||!arc)return;
    const cards=Array.from(row.children) as HTMLElement[];
    const count=cards.length;
    let width=0;let cardWidth=0;let pitch=0;
    function render(){
      if(!width||!cardWidth||!count)return;
      const half=count/2;
      cards.forEach((card,i)=>{
        const slot=wrapPhase(i-phase.current+half,count)-half;
        const delta=slot*pitch;
        const y=12+Math.min(145,104*Math.pow(Math.abs(delta)/Math.max(width/2,1),2.5));
        card.style.transform='translate3d('+(width/2+delta-cardWidth/2).toFixed(2)+'px,'+y.toFixed(2)+'px,0)';
      });
    }
    const layout=()=>{width=row.clientWidth;cardWidth=cards[0]?.offsetWidth??0;pitch=cardWidth+Math.max(18,Math.min(40,width*.027));render();};
    draw.current=render;
    layout();const resize=new ResizeObserver(layout);resize.observe(row);
    return()=>{resize.disconnect();draw.current=()=>{};cards.forEach(card=>card.style.removeProperty('transform'));};
  },[arc]);

  useEffect(()=>{
    if(!arc||!playing||!inView||focused||hover)return;
    let frame=0;let previous=0;
    const tick=(now:number)=>{
      if(previous&&!document.hidden){
        phase.current=wrapPhase(phase.current-Math.min(now-previous,40)*.0001,shelf.length);
        draw.current();
      }
      previous=now;frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return()=>cancelAnimationFrame(frame);
  },[arc,playing,inView,focused,hover]);

  return <section className="pl-home-section pl-home-shelf pl-carousel-shelf pl-arc-shelf" aria-labelledby="research-title">
    <div className="pl-arc-stage" data-arc={arc?'true':undefined}>
      <ul ref={track} id="home-paper-track" className="pl-shelf-track pl-figure-shelf" aria-label="全部论文书架"
        onPointerEnter={e=>{if(e.pointerType==='mouse')setHover(true);}} onPointerLeave={()=>setHover(false)}
        onFocusCapture={e=>{
          setFocused(true);
          if(arc&&e.target.matches(':focus-visible')){
            const card=e.target.closest('[data-paper-index]') as HTMLElement|null;
            if(card){phase.current=Number(card.dataset.paperIndex);draw.current();}
          }
        }}
        onBlurCapture={e=>{if(!(e.relatedTarget instanceof Node)||!e.currentTarget.contains(e.relatedTarget))setFocused(false);}}
        onKeyDown={e=>{
          if(!arc||(e.key!=='ArrowLeft'&&e.key!=='ArrowRight'))return;
          e.preventDefault();const card=e.target instanceof HTMLElement?e.target.closest('[data-paper-index]') as HTMLElement|null:null;
          const i=card?Number(card.dataset.paperIndex):Math.round(phase.current);
          const next=wrapPhase(i+(e.key==='ArrowLeft'?-1:1),shelf.length);
          (track.current?.children[next] as HTMLElement|undefined)?.querySelector('a')?.focus({preventScroll:true});
        }}>
        {shelf.map((item,i)=>{
          const paper=readyPapers.find(p=>p.id===item.id);if(!paper)return null;
          return <li key={paper.id} data-paper-index={i}><a className="pl-home-book pl-figure-cover" data-cover={item.theme} href={sitePath('/papers/'+encodeURIComponent(paper.id)+'/')} aria-label={item.title+' 阅读：'+paper.title}>
            <div className="pl-figure-art"><CoverVisual item={item}/></div>
            <div className="pl-figure-title"><span className="pl-book-series">{item.series}</span><h3>{item.title}</h3><span className="pl-book-journal" title={item.source}>{item.credit}</span></div>
          </a></li>;
        })}
      </ul>
    </div>
    <div className="pl-arc-caption">
      <h2 id="research-title">论文精读</h2>
      <p>点开封面，查看研究问题、主要发现与中英研读入口。</p>
      <div className="pl-arc-links"><a className="pl-home-link" href={sitePath("/papers/")}>全部 {shelf.length} 篇论文</a>
        {arc&&<button type="button" className="pl-arc-motion" aria-controls="home-paper-track" onClick={()=>setPlaying(value=>!value)}>{playing?'暂停滚动':'继续滚动'}</button>}
      </div>
    </div>
  </section>;
}

export function ResearchHome(){
  const {locale,tr}=useSiteLanguage();
  const counts=useBlogViews();
  const featuredBlogPosts=topReadBlogPosts(blogPosts,counts);
  useEffect(()=>{document.title=locale==='en'?'PangolinLab | Independent Healthcare AI Evaluation & Research':'山甲实验室｜独立医疗 AI 测评与研究';},[locale]);

  return <div className="research-home pl-editorial-home">
    <div className="white-home-stage">
      <section className="white-home-intro" aria-labelledby="home-title">
        <h1 id="home-title" className="white-home-motto"><span className="white-home-motto-mark">{locale==='en'?'PangolinLab:':'穿三甲：'}</span><span className="white-home-motto-line">{locale==='en'?'Break down barriers, discover pathways between AI and healthcare.':'打破壁垒，探寻 AI 和医疗的通路。'}</span></h1>
        <a className="white-home-action" href={localizedHref("/evaluations/",locale)}>{tr("查看山甲测评")}</a>
      </section>
      <figure className="white-home-photo pl-hero-photo">
        <img src={sitePath("/assets/fuji-kumiko-shimizu.jpg")} alt={tr("樱花掩映下的富士山雪峰")} width="2048" height="1365" fetchPriority="high" decoding="async"/>
        <figcaption><span>{tr("富士山")}</span><a href="https://unsplash.com/@shimikumi32" target="_blank" rel="noopener noreferrer">@Kumiko SHIMIZU</a></figcaption>
      </figure>
    </div>

    <section className="pl-home-section pl-home-eval pl-patient-eval" aria-labelledby="home-shanjia-title">
      <div className="pl-home-heading"><div><h2 id="home-shanjia-title">{tr("医疗 AI 实测")}</h2><p>{tr("患者端测评得分 · 通用与垂直产品对照")}</p></div><a className="pl-home-link" href={localizedHref("/evaluations/",locale)}>{tr("浏览山甲测评档案")}</a></div>
      <figure className="pl-patient-chart">
        <a href={sitePath(chartSrc)} target="_blank" rel="noopener noreferrer" aria-label={tr("打开患者端测评得分原图（新标签页）")}>
          <img src={sitePath(chartSrc)} width="2048" height="704" loading="lazy" decoding="async" alt={tr("山甲实验室患者端测评得分。对照通用与垂直产品及不同使用入口；图内标明每项得分。")}/>
        </a>
        <figcaption><span>{tr("山甲实验室 · 患者端测评")}</span><a className="pl-home-link" href={sitePath(chartSrc)} target="_blank" rel="noopener noreferrer">{tr("查看原图")}</a></figcaption>
      </figure>
      {locale==='en'&&<PatientChartEnglishKey/>}
    </section>

    <section className="pl-home-section pl-home-hospital" aria-labelledby="home-hospital-title">
      <div className="pl-home-heading"><h2 id="home-hospital-title">{tr("山甲医院")}</h2></div>
      <HospitalBanner variant="home"><a className="pl-home-hospital-action" href={localizedHref("/hospital/",locale)}>{tr("进入工具广场")}</a></HospitalBanner>
    </section>

    {featuredBlogPosts.length>0&&<section className="pl-home-section pl-home-posts" aria-labelledby="home-blog-title">
      <div className="pl-home-heading"><h2 id="home-blog-title">{tr("博客精选")}</h2><a className="pl-home-link" href={localizedHref("/blog/",locale)}>{tr("全部博客")}</a></div>
      <div className="pl-post-grid">
        {featuredBlogPosts.map(post=><article className="pl-home-post" key={post.slug}>
          <a href={localizedHref(blogHref(post.slug),locale)}>
            <div className="pl-post-cover"><img src={sitePath(post.cover)} alt={locale==='en'?`Cover illustration for ${tr(post.title)}`:`${tr(post.title)}的封面插图`} width={post.coverWidth} height={post.coverHeight} loading="lazy" decoding="async"/></div>
            <div className="pl-post-copy"><div className="pl-post-meta"><span>{tr(post.series)}</span><time dateTime={post.publishedAt}>{locale==='en'?new Intl.DateTimeFormat('en-US',{dateStyle:'long',timeZone:'UTC'}).format(new Date(post.publishedAt)):blogDate(post.publishedAt)}</time><BlogViewBadge total={counts?counts[post.slug]||0:null} locale={locale}/></div><h3>{tr(post.title)}</h3><p>{tr(post.excerpt)}</p></div>
          </a>
        </article>)}
      </div>
    </section>}

    <PaperShelf/>
  </div>;
}
