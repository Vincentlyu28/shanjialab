'use client';
import {localizedHref} from '@/lib/language-routes';

import {useEffect,useState} from 'react';
import {Activity, BookOpen, Calculator, Globe2, Microscope, Pause, Play, Search, ShieldCheck, Stethoscope, X} from 'lucide-react';
import {useSiteLanguage} from '@/components/site-language';
import {categories,tools as originals} from './curated-tools';
import {request} from '../community/model';
import {ToolCard,kindOf,dept} from '../community/display';
import ToolPreview from './ToolPreview';
import styles from '../market.module.css';

const icons={education:BookOpen,simulation:Activity,training:BookOpen,calculator:Calculator,workflow:Stethoscope,research:Microscope};
const featureIds=['yinyoujinyou','odontogram','coronary','skin','gaze'];
const featured=featureIds.map(id=>originals.find(t=>t.id===id));
const detailHref=(tool)=>tool.community?'/hospital/tool/?id='+tool.id:'/hospital/tools/'+tool.id+'/';
const specialtyOrder=['跨专科','口腔科','心内科','急诊科','重症医学','皮肤科','眼科','神经内科','精神科','影像科','儿科','新生儿科','全科','内科'];
const specialtyParts=(tool,index)=>tool.community?[tool.specialty[index]]:tool.specialty[index].split(' · ');
function directorySpecialties(tools){
return [...new Set([...specialtyOrder,...tools.filter(t=>t.community).map(t=>t.specialty[0])])].map(zh=>{
 const sample=originals.find(t=>specialtyParts(t,0).includes(zh));
 const en=sample?specialtyParts(sample,1)[specialtyParts(sample,0).indexOf(zh)]:zh;
 return {zh,en,count:tools.filter(t=>specialtyParts(t,0).includes(zh)).length};
});
}
function communityTool(row){
 const pair=value=>[value,value];
 return {...row,source:row,kind:row.kind==='other'?'custom:'+row.customKind:row.kind,community:true,specialty:pair(dept(row)||'其他'),title:pair(row.title),
  desc:pair(row.desc),role:['社区共创','Community']};
}


export default function CuratedTools({q,setQ}){
 const [extra,setExtra]=useState([]);
 const [unavailable,setUnavailable]=useState(false);
 useEffect(()=>{
  let active=true,working=false;
  async function update(){
   if(working)return;
   working=true;
   try{
    const rows=await request('list');
    if(active){setExtra(rows.map(communityTool));setUnavailable(false);}
   }catch{if(active){setExtra([]);setUnavailable(true);}}
   finally{working=false;}
  }
  update();
  const timer=setInterval(()=>{if(!document.hidden)update();},3000);
  window.addEventListener('focus',update);
  return ()=>{active=false;clearInterval(timer);window.removeEventListener('focus',update);};
 },[]);
 const tools=[...extra,...originals];
 const filters={education:['医学教育','Medical education'],...categories};
 for(const tool of extra){
  if(tool.kind.startsWith('custom:'))filters[tool.kind]=[kindOf(tool.source),kindOf(tool.source)];
 }
 const specialties=directorySpecialties(tools);
 const {locale}=useSiteLanguage();
 const en=locale==='en';
 const L=(zh,eng)=>en?eng:zh;
 const val=(pair)=>pair[en?1:0];
 const [kind,setKind]=useState('all');
 useEffect(()=>{if(kind.startsWith('custom:')&&!extra.some(t=>t.kind===kind))setKind('all');},[kind,extra]);
 const [specialty,setSpecialty]=useState('all');
 useEffect(()=>{
   if(!specialtyOrder.includes(specialty)&&!extra.some(t=>t.specialty[0]===specialty))setSpecialty('all');
 },[extra,specialty]);
 const [paused,setPaused]=useState(false);
 const [cardFocused,setCardFocused]=useState(false);
 const [reduced,setReduced]=useState(false);
 const [slide,setSlide]=useState(0);
 useEffect(()=>{
  const mq=window.matchMedia('(prefers-reduced-motion: reduce)');
  const sync=()=>setReduced(mq.matches);
  sync();
  mq.addEventListener('change',sync);
  return ()=>mq.removeEventListener('change',sync);
 },[]);
 useEffect(()=>{
  if(paused||cardFocused||reduced)return undefined;
  let tick;
  const schedule=()=>{
   window.clearTimeout(tick);
   if(!document.hidden)tick=window.setTimeout(()=>setSlide(i=>(i+1)%featured.length),1900);
  };
  schedule();
  document.addEventListener('visibilitychange',schedule);
  return ()=>{window.clearTimeout(tick);document.removeEventListener('visibilitychange',schedule);};
 },[paused,cardFocused,reduced,slide]);
 const words=q.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const found=tools.filter(t=>(kind==='all'||t.kind===kind)&&(specialty==='all'||specialtyParts(t,0).includes(specialty))&&words.every(w=>[t.name,t.author,...t.title,...t.desc,...t.specialty,...t.role,...filters[t.kind]].join(' ').toLowerCase().includes(w)));
 function goDirectory(e){
  e?.preventDefault();
  const node=document.getElementById('hospital-directory');
  node?.focus({preventScroll:true});
  node?.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 }
 return <>
  <section className={styles.editorialHero} aria-labelledby="hospital-masthead">
    <div className={styles.editorialCopy}>
      <h1 id="hospital-masthead">{L('发现临床同行','Discover tools')}<br/><span>{L('做的好工具。','built by clinicians.')}</span></h1>
      <p>{L('看得见工具怎么用，也找得到是谁做的。从三维模拟、专科练习，到牙位记录与生长计算。','See what a tool does and who built it. Explore simulators, specialty training, dental charting and growth calculators.')}</p>
      <div className={styles.editorialActions}><a href="#hospital-directory">{L('浏览 '+tools.length+' 款工具','Browse '+tools.length+' tools')}</a>
        <a href="/hospital/submit/" style={{background:'white',color:'var(--brand-accent)'}}>{L('＋ 提交我的工具','＋ Submit a tool')}</a>
        <a href="/hospital/join/#register" style={{background:'#12334b',borderColor:'#12334b'}}>{L('山甲医生注册','Join Shanjia')}　↗</a>
      </div>
      <form className={styles.editorialSearch} role="search" onSubmit={goDirectory}>
        <Search size={19} aria-hidden="true"/>
        <input type="search" aria-label={L('搜索工具','Search tools')} placeholder={L('搜工具、专科或作者…','Search tools, specialties or makers…')} value={q} onChange={e=>setQ(e.target.value)}/>
        <button type="submit">{L('搜索','Search')}</button>
      </form>
      <a href="/hospital/review/" style={{display:'inline-flex',alignItems:'center',gap:5,marginTop:14,fontSize:13,color:'#486785',fontWeight:600}}><ShieldCheck size={15}/>{L('管理员入口','Admin portal')}</a>
    </div>
    <div className={styles.heroShowcase} aria-label={L('精选工具轮播','Featured tool carousel')}>
      <div className={styles.heroDeck}>
        {featured.map((tool,index)=>{
          const depth=(index-slide+featured.length)%featured.length;
          return <div key={tool.id} className={styles.motionCard} data-feature={tool.id} data-layer={Math.min(depth,3)} aria-hidden={depth>2||undefined}>
            <ToolPreview tool={tool} en={en}/>
            <span className={styles.deckTitle}><span><strong>{val(tool.title)}</strong><small>{tool.author}</small></span><span>{val(tool.specialty)}</span></span>
            {depth===0
              ? <a className={styles.deckTarget} href={localizedHref(detailHref(tool),locale)} aria-label={L('查看详情：','View details: ')+tool.name} onFocus={()=>setCardFocused(true)} onBlur={()=>setCardFocused(false)}/>
              : depth<3 && <button className={styles.deckTarget} type="button" aria-label={L('移到最前：','Bring to front: ')+tool.name} onClick={()=>setSlide(index)}/>}
          </div>;
        })}
      </div>
      <div className={styles.deckDots} role="group" aria-label={L('切换精选封面','Select featured cover')}>
        {featured.map((t,i)=><button key={t.id} type="button" aria-pressed={slide===i} aria-label={L('展示：','Show: ')+t.name} onClick={()=>setSlide(i)}><span/></button>)}
        {!reduced&&<button type="button" className={styles.deckToggle} aria-label={paused?L('继续自动轮播','Resume autoplay'):L('暂停自动轮播','Pause autoplay')} onClick={()=>setPaused(value=>!value)}>{paused?<Play size={15} aria-hidden="true"/>:<Pause size={15} aria-hidden="true"/>}</button>}

      </div>
      <p className={styles.toolkitCredit}><a href="https://clinicaltoolkit.ai/" target="_blank" rel="noopener noreferrer" title={L('设计参考：Clinical Toolkit','Design inspiration: Clinical Toolkit')}>@ClinicalToolkit</a></p>
    </div>
  </section>
  <section className={styles.curated} aria-labelledby="hospital-directory">
    <header className={styles.curatedHeader}><div>
      <p className={styles.curatedKicker}><Globe2 size={15} aria-hidden="true"/>{L('山甲精选与社区共创','PICKS & COMMUNITY')}</p>
      {unavailable&&<p role="status">{L('暂时无法获取社区工具。','Community tools unavailable.')}</p>}
      <h2 id="hospital-directory" tabIndex={-1}>{L('浏览工具','Browse tools')}</h2>
      <p className={styles.curatedIntro}>{L('点开卡片，在站内查看工具用途、适合场景和原站信息。','Open a card to read about the tool and its use cases before visiting the original site.')}</p>
    </div></header>
    <div className={styles.curatedFilters}>
      <nav className={styles.specialtyNav} aria-label={L('按专科浏览','Browse by specialty')}>
        <strong>{L('按专科','Specialties')}</strong>
        <div role="group" aria-label={L('临床专科','Clinical specialties')}>
          <button type="button" aria-pressed={specialty==='all'} onClick={()=>setSpecialty('all')}>{L('全部专科','All specialties')}</button>
          {specialties.map(x=><button key={x.zh} type="button" aria-pressed={specialty===x.zh} onClick={()=>setSpecialty(x.zh)}>{en?x.en:x.zh}<span>{x.count}</span></button>)}
        </div>
      </nav>
      <nav className={`${styles.specialtyNav} ${styles.scenarioNav}`} aria-label={L('按场景浏览','Browse by use case')}>
        <strong>{L('按场景','Use cases')}</strong>
        <div role="group" aria-label={L('工具使用场景','Tool use cases')}>
        {['all',...Object.keys(filters)].map(k=>{const Icon=icons[k];return <button key={k} type="button" aria-pressed={kind===k} onClick={()=>setKind(k)}>{Icon&&<Icon size={16} aria-hidden="true"/>}{k==='all'?L('全部场景','All use cases'):val(filters[k])}<span>{k==='all'?tools.length:tools.filter(t=>t.kind===k).length}</span></button>;})}
        </div>
      </nav>
      <p aria-live="polite"><span>{L('显示','Showing')} {found.length} / {tools.length}</span>{(kind!=='all'||specialty!=='all'||q.trim())&&<button className={styles.curatedReset} type="button" onClick={()=>{setKind('all');setSpecialty('all');setQ('');}}><X size={14} aria-hidden="true"/>{L('清除筛选','Clear filters')}</button>}</p>
    </div>
    {found.length?<div className={styles.curatedGrid}>{found.map(t=>t.community?<ToolCard key={t.id} item={t.source} en={en}/>:<article className={styles.toolCard} key={t.id} data-tool={t.id}>
      <a className={styles.wholeToolCard} href={localizedHref(detailHref(t),locale)} aria-label={L('查看工具详情：','View tool details: ')+t.name}>
        <ToolPreview tool={t} en={en}/>
        <div className={styles.toolBody}>
          <div className={styles.toolTags}><span>{val(categories[t.kind])}</span><span>{val(t.specialty)}</span></div>
          <h3>{t.name}</h3>
          <p className={styles.toolTitle}>{val(t.title)}</p>
          <p className={styles.toolDesc}>{val(t.desc)}</p>
          <p className={styles.toolAuthor}>{t.author}<span> · {val(t.role)}</span></p>
        </div>
        <div className={styles.toolFoot}>
          <div><span>{val(t.access)}</span>{t.note&&<small>{val(t.note)}</small>}</div>
          <span className={styles.cardDetailsAction}>{L('查看详情','View details')}</span>
        </div>
      </a>
    </article>)}</div>:<p className={styles.empty}>{L('没有符合条件的工具。请换个关键词或清除筛选。','No matches. Try another search or clear the filters.')}</p>}
  </section>
 </>;
}
