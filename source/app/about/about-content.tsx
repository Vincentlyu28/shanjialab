'use client';
import './founder-profile.css';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { SiteHeader, SiteFooter } from '@/components/site-header';
import { useSiteLanguage } from '@/components/site-language';
import { aboutCopy } from './copy';
import { WeChatJoin } from './wechat-join';

export default function AboutContent() {
  const {locale}=useSiteLanguage(), c=aboutCopy[locale];
  return <><SiteHeader active="about"/><main id="main" className="sj-about">
    <section className="sj-about-hero" aria-labelledby="about-title">
      <div className="sj-about-shell sj-about-hero-inner">
        <div className="sj-about-hero-copy"><p className="sj-about-kicker">{c.eyebrow}</p>
          <h1 id="about-title">{c.title[0]}<br/><span>{c.title[1]}</span></h1><p className="sj-about-lede">{c.intro}</p>
          <div className="sj-about-actions"><a className="sj-about-button" href="#team">{c.meet}<ArrowDown size={16} aria-hidden="true"/></a><a className="sj-about-textlink" href="#join">{c.join}<ArrowUpRight size={16} aria-hidden="true"/></a></div>
        </div>
        <figure className="sj-about-art">
          <img src="/assets/about/fuji-street.webp" alt={locale==='en'?'Snow-covered Mount Fuji at the end of a city street':'城市街道尽头的雪顶富士山'} width="1440" height="810" fetchPriority="high"/>
          <figcaption><a href="https://unsplash.com/@james_pere" target="_blank" rel="noopener noreferrer">James Pere / Unsplash</a></figcaption>
        </figure>
        <dl className="sj-about-metrics">{c.metrics.map(([n,label])=><div key={n}><dt>{label}</dt><dd>{n}</dd></div>)}</dl>
        <p className="sj-about-metrics-note">{c.metricsNote}</p>
      </div>
    </section>
    <section id="team" className="sj-about-shell sj-about-section" aria-labelledby="about-team">
      <p className="sj-about-kicker">01 / FOUNDERS</p><h2 id="about-team">{c.team}</h2><p className="sj-about-section-intro">{c.teamIntro}</p>
      <div className="sj-about-founders">{c.people.map(p=><article key={p.img} className="sj-about-founder">
        <figure className={'sj-about-portrait '+p.img}><div className="sj-about-portrait-frame"><img src={'/assets/about/'+p.img+'.webp'} alt={p.name} decoding="async"/></div></figure>
        <div className="sj-about-bio"><p className="sj-about-kicker">{p.label}</p><h3>{p.name} <span>{p.roman}</span></h3><p className="sj-about-role">{p.role}</p><p>{p.summary}</p>
          <a className="sj-founder-profile-link" href={(locale==='en'?'/en':'')+'/about/'+p.img+'/'}>{locale==='en'?'View profile':'查看个人主页'}</a><details><summary>{c.read}</summary><div>{p.bio.map(t=><p key={t}>{t}</p>)}<blockquote>{p.quote}</blockquote></div></details>
        </div>
      </article>)}</div>
    </section>
    <section id="join" className="sj-about-join" aria-labelledby="about-join"><div className="sj-about-shell sj-about-section">
      <p className="sj-about-kicker">02 / COMMUNITY</p><h2 id="about-join">{c.joinTitle}</h2><p className="sj-about-section-intro">{c.joinIntro}</p>
      <div className="sj-about-ways">{c.joins.map(([t,d],i)=><article key={t}><span>0{i+1}</span><h3>{t}</h3><p>{d}</p></article>)}</div>
      <div className="sj-about-actions"><WeChatJoin locale={locale} label={c.contact}/><a className="sj-about-textlink" href="/evaluations/">{c.evaluation}<ArrowUpRight size={16} aria-hidden="true"/></a></div>
    </div></section>
  </main><SiteFooter/></>;
}
