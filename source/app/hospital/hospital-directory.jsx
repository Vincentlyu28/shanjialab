'use client';

import {useSiteLanguage} from '@/components/site-language';
import { useRef, useState } from 'react';
import { Search, CalendarDays, ClipboardList, Layers, Timer, ListChecks, X } from 'lucide-react';
import Directory from './v4/Directory';
import Practice from './v4/Practice';
import Workflows from './v4/Workflows';
import ResearchShowcase from './v4/ResearchShowcase';
import { allDept, allKind, matches } from './v4/directory';
import items from './v4/public-catalog.json';
import { HospitalBanner } from '@/components/hospital-banner';
import styles from './market.module.css';

const icons = { roster:CalendarDays, follow:ClipboardList, 'richard-obgyn':Layers, lesson:Timer, prepare:ListChecks };
const actions = { roster:'试排一周', follow:'体验随访流程', 'richard-obgyn':'查看作品', lesson:'打开计时器', prepare:'打开清单' };

export default function HospitalDirectory() {
  const {locale,tr}=useSiteLanguage();

  const [q, setQ] = useState('');
  const [dept, setDept] = useState(allDept);
  const [kind, setKind] = useState(allKind);
  const [selected, select] = useState(null);
  const [progress, setProgress] = useState({});
  const dialog = useRef(null);
  const trigger = useRef(null);
  const qWords=q.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const filtered = items.filter(item => matches(item,dept,kind,q) || (
    locale==='en' && matches(item,dept,kind,'') &&
    qWords.every(word=>[item.name,item.desc,item.kind,item.dept].map(tr).join(' ').toLocaleLowerCase().includes(word))
  ));
  const reset = () => { setQ(''); setDept(allDept); setKind(allKind); };
  return <>
    <div className={styles.bannerWrap}>
      <HospitalBanner variant="market">
        <form className={styles.bannerSearch} role="search" onSubmit={e=>{
          e.preventDefault();
          const heading=document.getElementById('hospital-directory');
          heading?.focus({preventScroll:true});
          heading?.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
        }}>
          <Search size={21} aria-hidden="true"/>
          <input type="search" aria-label={tr("搜索工具")} placeholder={tr("搜索工具、专科或类别…")} value={q} onChange={e=>setQ(e.target.value)}/>
          <button type="submit">{tr("搜索")}</button>
        </form>
      </HospitalBanner>
    </div>
    <section className={styles.directory} aria-labelledby="hospital-directory">
    <div className={styles.sectionHead}>
      <h2 id="hospital-directory" tabIndex={-1}>{tr("工具广场")}</h2>
      <span className={styles.demoBadge}>{tr("V4 公开演示")}</span>
    </div>
    <Directory items={items} dept={dept} kind={kind} setDept={setDept} setKind={setKind}/>
    <div className={styles.results}><p aria-live="polite">{filtered.length} {tr("个工具")}</p>{(q||dept!==allDept||kind!==allKind)&&<button type="button" onClick={reset}>{tr("清除筛选")}</button>}</div>
    {filtered.length ? <div className={styles.grid}>{filtered.map(item=>{
      const Icon=icons[item.id];
      return <article key={item.id} className={styles.card}>
        <div className={styles.cardMeta}><span className={styles.icon}><Icon size={22} aria-hidden="true"/></span><span>{tr(item.dept)} · {tr(item.kind)}</span></div>
        <h3>{tr(item.name)}</h3>
        <p>{tr(item.desc)}</p>
        <div className={styles.cardFoot}><span>{(item.homepage ? tr("第三方作品") : tr("示例数据"))}</span><button type="button" onClick={e=>{trigger.current=e.currentTarget;select(item);dialog.current?.showModal();}}>{tr(actions[item.id])}</button></div>
      </article>;
    })}</div> : <p className={styles.empty}>{tr("没有符合条件的工具。可以换个关键词或清除筛选。")}</p>}
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="hospital-demo-title" onClose={()=>{select(null);trigger.current?.focus();}} onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close();}}>
      <div className={styles.dialogBody}>
        <header className={styles.dialogHead}><div><p>{tr(selected?.dept)} · {tr(selected?.kind)}</p><h2 id="hospital-demo-title">{tr(selected?.name)}</h2></div><button type="button" aria-label={tr("关闭工具")} onClick={()=>dialog.current?.close()}><X size={20}/></button></header>
        {selected&&(selected.homepage?<ResearchShowcase tool={selected}/>:['roster','follow'].includes(selected.id)?<Workflows key={selected.id} id={selected.id} value={progress[selected.id]} change={value=>setProgress(p=>({...p,[selected.id]:value}))}/>:<Practice id={selected.id}/>)}
      </div>
    </dialog>
  </section></>;
}
