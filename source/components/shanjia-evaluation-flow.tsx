'use client';
import {useSiteLanguage} from '@/components/site-language';
import {sitePath} from '@/lib/site-path';

import {useEffect,useState} from 'react';
import {Pause,Play,ArrowDownToLine} from 'lucide-react';
import styles from './shanjia-evaluation-flow.module.css';

type FlowProps={className?:string;initialStage?:1|2|3|4;autoPlay?:boolean};

// An illustrative scene, independent of the scoring system and evaluation results.
function Pangolin(){
 return <g className={styles.pangolin}>
  <path className={styles.tail} d="M56 173C35 188 13 180 10 165C7 151 18 139 28 144C35 148 34 155 28 158"/>
  <path className={styles.foot} d="M67 173L61 185Q65 190 72 186L81 175M108 173L109 185Q115 189 121 183L126 169"/>
  <path className={styles.body} d="M45 173C26 160 29 129 49 108C67 88 93 87 113 102C131 116 131 132 148 142L162 149Q166 153 160 156L142 160C133 173 118 179 101 179H63Q52 179 45 173Z"/>
  <g className={styles.scales}><path d="M59 105l7 9 8-10M77 98l8 10 9-9M97 103l8 10 8-8M45 121l8 10 9-11M64 117l9 11 10-12M85 113l9 12 10-11M106 118l8 10 8-8M39 140l9 10 10-12M61 137l9 11 11-11M84 133l9 11 11-11M107 137l8 10 10-10M46 157l9 10 10-12M71 155l9 11 11-11M96 152l9 11 10-10"/></g>
  <path className={styles.cheek} d="M120 158q9 7 17-1"/>
  <g className={styles.eye}><circle cx="142" cy="146" r="1.8"/></g><path className={styles.nose} d="M160 150l3 2-3 1"/>
  <path className={styles.paw} d="M119 168q13 1 19 10M132 175l3-3"/>
 </g>;
}
export default function ShanjiaEvaluationFlow({className='',autoPlay=true}:FlowProps){
  const {locale,tr}=useSiteLanguage();

 const [playing,setPlaying]=useState(false),[reducedMotion,setReducedMotion]=useState(false);
 useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)');const update=()=>{setReducedMotion(media.matches);setPlaying(autoPlay&&!media.matches);};update();media.addEventListener('change',update);return()=>media.removeEventListener('change',update);},[autoPlay]);
 return <section id="evaluation-flow" className={styles.root+' '+className} data-flow-playing={playing&&!reducedMotion} aria-label={tr("山甲与回答互动的创意动效")}>
  <svg className={styles.scene} viewBox="0 0 360 255" aria-hidden="true" focusable="false">
   <ellipse className={styles.shadow} cx="81" cy="199" rx="58" ry="3"/>
   <g className={styles.question}><text x="93" y="66">?</text><circle cx="122" cy="44" r="2"/></g>
   <path className={styles.flightPath} d="M165 151C192 149 176 76 219 82C257 87 222 169 278 169"/>
   <g className={styles.answer}>
    <text className={styles.quote} x="207" y="88">“</text>
    <path className={styles.lineOne} d="M233 105H323"/><path className={styles.lineTwo} d="M217 126H313"/><path className={styles.lineThree} d="M217 147H327"/><path className={styles.lineFour} d="M217 168H268"/>
    <path className={styles.editMark} d="M232 153q34 3 64-1"/>
    <g className={styles.spark}><path d="M327 69v12M321 75h12"/><circle cx="340" cy="90" r="1.5"/></g>
    <circle className={styles.period} cx="278" cy="168" r="3"/>
    <g className={styles.check}><path d="m302 188 5 5 10-13"/></g>
   </g>
   <Pangolin/>
   <circle className={styles.traveller} r="3.2"/>
   <g className={styles.smallDots}><circle cx="182" cy="170" r="1.4"/><circle cx="188" cy="174" r="1"/></g>
  </svg>
  <p className={styles.caption}>{tr("让每一次回答，经得起细看。")}</p>
  <div className={styles.signature}><span>SHANJIA · A CLOSER LOOK</span><div className={styles.tools}><button type="button" className={styles.playButton} disabled={reducedMotion} onClick={()=>setPlaying(v=>!v)} aria-label={(reducedMotion ? tr("已按系统偏好使用静态模式") : (playing ? tr("暂停动画") : tr("播放动画")))}>{playing&&!reducedMotion?<Pause size={11}/>:<Play size={11}/>}</button><a className={styles.download} href={sitePath("/assets/shanjia-evaluation-flow.gif")} download="山甲测评动效.gif" aria-label={tr("下载山甲动图")}><ArrowDownToLine size={11}/></a></div></div>
 </section>;
}
