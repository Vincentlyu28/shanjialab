'use client';
import {useSiteLanguage} from '@/components/site-language';
import {SiteLanguageSwitch} from './site-language';
import {sitePath} from '@/lib/site-path';


import { useEffect, useRef, useState } from 'react';
import { LibraryBig, FileText, QrCode, X } from 'lucide-react';

export type SiteHeaderProps = { active?: 'home'|'blog'|'research'|'learning'|'papers'|'evaluations'|'hospital'|'none' };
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
  const section = active === 'evaluations' ? 'evaluations' : active === 'blog' ? 'blog' : active === 'home' ? 'home' : active === 'papers' ? 'papers' : active === 'hospital' ? 'hospital' : active === 'none' ? 'none' : active === 'research' || active === 'learning' ? 'learning' : 'none';
  return <>
    <a className="skip-link" href="#main">{tr("跳到主要内容")}</a>
    <header ref={headerRef} className="site-header" data-brand="research">
      <div className="site-header-inner">
        <a className="site-brand" href={sitePath("/")} aria-label={tr("山甲实验室，返回首页")}>
          <img src={sitePath("/assets/shanjia-logo.png")} width="90" height="58" alt={tr("山甲实验室标志")}/>
          <span className="brand-wordmark">{tr("山甲实验室")}</span>
        </a>
        <nav className="site-nav" aria-label={tr("主导航")}>
          <a href={sitePath("/evaluations/")} aria-current={section === 'evaluations' ? 'page' : undefined}>{tr("山甲测评")}</a>
          <a href={sitePath("/hospital/")} aria-current={section === 'hospital' ? 'page' : undefined}>{tr("山甲医院")}</a>
          <a href={sitePath("/blog/")} aria-current={section === 'blog' ? 'page' : undefined}>{tr("山甲博客")}</a>
          <a href={sitePath("/papers/")} aria-current={section === 'papers' ? 'page' : undefined}>{tr("论文精读")}</a>
        </nav>
        <div className="header-account"><SiteLanguageSwitch/></div>
      </div>
    </header>
  </>;
}
const footerResources = [
  { href: '/evaluations/', label: '山甲测评' },
  { href: '/papers/', label: '论文研读' },
  { href: '/blog/', label: '博客' },
  { href: '/hospital/', label: '山甲医院' },
] as const;

export function SiteFooter({home=false}:{home?:boolean}={}) {
  const {locale,tr}=useSiteLanguage();

  return (
    <footer className="site-footer lab-footer" data-theme="monochrome">
      <div className="lab-footer-grid">
        <section className="lab-footer-brand" aria-labelledby="footer-brand-title">
          <p className="lab-footer-kicker">PANGOLIN LAB</p>
          <h2 id="footer-brand-title">{(home ? tr("让每一次判断，都能回到证据。") : tr("山甲实验室"))}</h2>
          <p className="lab-footer-summary">独立医疗 AI 评测与研究。看测评、读论文，也看清结论的边界。</p>
          <a className="lab-footer-cta" href={sitePath("/evaluations/")}><LibraryBig size={17} strokeWidth={1.7} aria-hidden="true"/>查看山甲测评</a>
        </section>
        <nav className="lab-footer-resources" aria-labelledby="footer-resources-title">
          <h2 id="footer-resources-title">{tr("研究入口")}</h2>
          <ul>{footerResources.map(({href, label}) => <li key={href}><a href={sitePath(href)}>{label}</a></li>)}</ul>
        </nav>
        <section className="lab-footer-contact" id="contact" aria-labelledby="footer-contact-title">
          <h2 id="footer-contact-title">{tr("联系山甲")}</h2>
          <div className="lab-footer-contact-card">
            <div className="lab-footer-person">
              <p className="lab-footer-name">{tr("吕坤")} <span>Vincent</span></p>
              <nav className="lab-footer-social" aria-label={tr("社交平台")}>
                <a href="https://mp.weixin.qq.com/s/8LKQrwdqJ7cQAg5C8cLGuA" target="_blank" rel="noopener noreferrer" aria-label={tr("公众号文章：和三甲医院医生聊了聊AI医疗")}>{tr("公众号文章")}</a>
                <a href="https://weixin.qq.com/sph/A00Tx28MYf" target="_blank" rel="noopener noreferrer">{tr("视频号")}</a>
                <a href="https://xhslink.com/o/8ktLWDa8sCw" target="_blank" rel="noopener noreferrer">{tr("小红书")}</a>
                <a href="https://www.zhihu.com/people/7e2396a56887c8889d89085b291f2ea8" target="_blank" rel="noopener noreferrer">{tr("知乎")}</a>
                <a href="https://x.com/LyuVincent/status/2128011475201691672?a=gMXDpQkb-bl9bcX2sv0&amp;s=20" target="_blank" rel="noopener noreferrer">X</a>
              </nav>
            </div>
          </div>
        </section>
      </div>
      <div className="lab-footer-strip">
        <span>{tr("山甲实验室 · 医疗 AI 评测与研究")}</span>
        <span>{tr("公开资料 · 个人学习")}</span>
      </div>
    </footer>
  );
}
