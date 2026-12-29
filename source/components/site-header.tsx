'use client';
import {localizedHref} from '@/lib/language-routes';
import {useSiteLanguage} from '@/components/site-language';
import {SiteLanguageSwitch} from './site-language';
import {sitePath} from '@/lib/site-path';


import { useEffect, useRef, useState } from 'react';
import { LibraryBig, FileText, QrCode, X } from 'lucide-react';

export type SiteHeaderProps = { active?: 'home'|'blog'|'research'|'learning'|'papers'|'evaluations'|'doctors'|'hospital'|'pharma'|'about'|'none' };
export function ScaleMark({className = ''}: {className?: string}) {
  return <span className={'scale-mark ' + className} aria-hidden="true"><i/><i/><i/></span>;
}
export function SiteHeader({ active = 'home' }: SiteHeaderProps) {
  const {locale,tr}=useSiteLanguage();

  const headerRef=useRef<HTMLElement>(null);
  useEffect(()=>{
    const header=headerRef.current;if(!header)return;
    let frame=0;
    const update=()=>{frame=0;const value=String(window.scrollY>(header.dataset.scrolled==='true'?24:64));if(header.dataset.scrolled!==value)header.dataset.scrolled=value;};
    const onScroll=()=>{if(!frame)frame=requestAnimationFrame(update);};
    const measure=()=>document.documentElement.style.setProperty('--site-header-height',header.getBoundingClientRect().height+'px');
    const observer=new ResizeObserver(measure);observer.observe(header);measure();update();
    window.addEventListener('scroll',onScroll,{passive:true});
    return()=>{observer.disconnect();window.removeEventListener('scroll',onScroll);if(frame)cancelAnimationFrame(frame);};
  },[]);
  const section = active === 'evaluations' ? 'evaluations' : active === 'blog' ? 'blog' : active === 'home' ? 'home' : active === 'papers' ? 'papers' : active === 'doctors' ? 'doctors' : active === 'hospital' ? 'hospital' : active === 'pharma' ? 'pharma' : active === 'about' ? 'about' : active === 'none' ? 'none' : active === 'research' || active === 'learning' ? 'learning' : 'none';
  return <>
    <a className="skip-link" href="#main">{tr("跳到主要内容")}</a>
    <header ref={headerRef} className="site-header" data-brand="research">
      <div className="site-header-inner">
        <a className="site-brand" href={localizedHref("/",locale)} aria-label={tr("山甲实验室，返回首页")}>
          <img src={sitePath("/assets/shanjia-logo.png")} width="90" height="58" alt={tr("山甲实验室标志")}/>
          <span className="brand-wordmark">{tr("山甲实验室")}</span>
        </a>
        <nav className="site-nav" aria-label={tr("主导航")}>
          <a href={localizedHref("/evaluations/",locale)} aria-current={section === 'evaluations' ? 'page' : undefined}>{tr("山甲测评")}</a>
          <a href={localizedHref("/doctors/",locale)} aria-current={section === 'doctors' ? 'page' : undefined}>{locale==='en'?'Doctors':'山甲医生'}</a>
          <a href={localizedHref("/hospital/",locale)} aria-current={section === 'hospital' ? 'page' : undefined}>{tr("山甲医院")}</a>
          <a href={localizedHref("/pharma/",locale)} aria-current={section === 'pharma' ? 'page' : undefined}>{tr("山甲医药")}</a>
          <a href={localizedHref("/blog/",locale)} aria-current={section === 'blog' ? 'page' : undefined}>{tr("山甲博客")}</a>
          <a href={localizedHref("/about/",locale)} aria-current={section === 'about' ? 'page' : undefined}>{tr("关于我们")}</a>
        </nav>
        <div className="header-account"><SiteLanguageSwitch/></div>
      </div>
    </header>
  </>;
}
const footerResources = [
  { href: '/evaluations/', label: '山甲测评' },
  { href: '/blog/', label: '博客' },
  { href: '/hospital/', label: '山甲医院' },
  { href: '/pharma/', label: '山甲医药' },
  { href: '/about/', label: '关于我们' },
] as const;

export function SiteFooter(_props: {home?:boolean} = {}) {
  const {locale,tr}=useSiteLanguage();

  return (
    <footer className="site-footer lab-footer" data-theme="monochrome">
      <svg className="lab-footer-fuji" viewBox="0 0 440 128" fill="none" aria-hidden="true" focusable="false">
        <path className="lab-fuji-ridge" d="M4 119c15-2 24-4 39-7 19-5 29-9 43-17l20-12c12-10 20-16 34-31l12-16c10-12 20-23 34-26 10-3 16 0 26-1l12 1 12-1c11 2 20 14 30 26l18 22c15 16 22 19 35 27 22 13 48 20 72 27l19 4 24 3"/>
        <path className="lab-fuji-trace" d="M9 121c39-7 66-17 106-42m11-9c22-21 38-49 60-57l12-1 22 1 16-1c8 2 14 8 20 15m13 14c17 22 28 29 44 40 21 14 41 19 63 25m10 3c18 5 29 6 43 9"/>
        <path className="lab-fuji-snow" d="M163 27c5 2 9 1 14 5l6-2 8-6 8 6 8 10 6-2 8-8 4 3 8 2 7-4 7-6m-94 16 12-7 8-1m65-2 8 3 6-1 8 4"/>
        <path className="lab-fuji-hatch" d="M160 42l-17 15m24-14-25 27m34-28-16 20m28-21-14 17m25-13-7 10m45-13 13 16m-4-17 15 22m-8-22 23 27m-10-13 18 17m-3-7 14 10m-170-8-17 10m-10 5-18 11m208-12 15 9m12 2 26 10"/>
        <path className="lab-fuji-ground" d="M13 124c26-1 44-5 71-12m14-4 17-7m204 5 25 7m13 3c24 6 39 7 60 8"/>
      </svg>
      <div className="lab-footer-grid">
        <section className="lab-footer-brand" aria-labelledby="footer-brand-title">
          <p className="lab-footer-kicker">PangolinLab</p>
          <h2 id="footer-brand-title">{tr("穿三甲：打破壁垒，探寻AI与医疗的通路。")}</h2>
          <a className="lab-footer-cta" href={localizedHref("/evaluations/",locale)}><LibraryBig size={17} strokeWidth={1.7} aria-hidden="true"/>{tr("查看山甲测评")}</a>
        </section>
        <nav className="lab-footer-resources" aria-labelledby="footer-resources-title">
          <h2 id="footer-resources-title">{tr("研究入口")}</h2>
          <ul>{footerResources.map(({href, label}) => <li key={href}><a href={localizedHref(sitePath(href),locale)}>{tr(label)}</a></li>)}</ul>
        </nav>
        <section className="lab-footer-contact" id="contact" aria-labelledby="footer-contact-title">
          <h2 id="footer-contact-title">{tr("联系山甲")}</h2>
          <div className="lab-footer-contact-card">
            <div className="lab-footer-person">
              <p className="lab-footer-name">{tr("吕坤")} <span>Vincent</span></p>
              <nav className="lab-footer-social" aria-label={tr("社交平台")}>
                <a href="https://mp.weixin.qq.com/s/8LKQrwdqJ7cQAg5C8cLGuA" target="_blank" rel="noopener noreferrer" aria-label={tr("微信公众号：和三甲医院医生聊了聊AI医疗")}>{tr("微信公众号")}</a>
                <a href="https://weixin.qq.com/sph/A00Tx28MYf" target="_blank" rel="noopener noreferrer">{tr("视频号")}</a>
                <a href="https://xhslink.com/o/8ktLWDa8sCw" target="_blank" rel="noopener noreferrer">{tr("小红书")}</a>
                <a href="https://www.zhihu.com/people/7e2396a56887c8889d89085b291f2ea8" target="_blank" rel="noopener noreferrer">{tr("知乎")}</a>
                <a href="https://x.com/LyuVincent" target="_blank" rel="noopener noreferrer">X</a>
              </nav>
            </div>
          </div>
        </section>
      </div>
    </footer>
  );
}
