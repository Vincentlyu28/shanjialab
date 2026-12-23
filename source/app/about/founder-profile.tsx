import {SiteHeader,SiteFooter} from '@/components/site-header';
import {founderRecord,founderIds,founderPath,type FounderId,type FounderLocale} from '@/lib/founders';
import {blogArticles} from '@/lib/blog-content';
import {blogHref} from '@/lib/blog';
import {translate} from '@/lib/site-language-strings';
import {localizedHref} from '@/lib/language-routes';
import './founder-profile.css';
export default function FounderProfile({id,locale}:{id:FounderId;locale:FounderLocale}){
 const f=founderRecord(id,locale),p=f.bio,en=locale==='en',L=(zh:string,eng:string)=>en?eng:zh;
 const articles=blogArticles.filter(a=>a.author===f.zh||a.author===f.en);
 return <><SiteHeader active="about"/><main className="founder-profile" id="main" lang={en?'en':'zh-CN'}>
 <nav className="founder-crumb"><a href={localizedHref('/about/',locale)}>{L('关于山甲实验室','About PangolinLab')}</a><span>/</span><span>{en?f.en:f.zh}</span></nav>
 <section className="founder-hero">
  <div className="founder-head"><p className="founder-eyebrow">{L('山甲实验室 · 创始团队','PANGOLINLAB / FOUNDING TEAM')}</p>
   <h1>{en?f.en:f.zh}<span>{en?f.zh:f.en}</span></h1><p className="founder-role">{f.role[locale]}</p><p className="founder-intro">{p.summary}</p>
   <div className="founder-topics">{f.topics[locale].map(t=><span key={t}>{t}</span>)}</div>
   <div className="founder-links">{f.profiles.map(l=><a href={l.url} key={l.url} rel="noopener noreferrer me" target="_blank">{l[locale]}</a>)}</div>
  </div>
  <figure className={'founder-portrait '+id}><img src={'/assets/about/'+id+'.webp'} alt={en?f.en:f.zh} fetchPriority="high" decoding="async"/></figure>
 </section>
 <section className="founder-section"><p className="founder-eyebrow">01 / BIOGRAPHY</p><h2>{L('关于我','About me')}</h2><div className="founder-text">{p.bio.map(t=><p key={t}>{t}</p>)}<blockquote>{p.quote}</blockquote></div></section>
 {articles.length>0&&<section className="founder-section"><p className="founder-eyebrow">02 / WRITING</p><h2>{L('山甲署名文章','Selected writing')}</h2><ul className="founder-list">{articles.map(a=><li key={a.slug}><a href={localizedHref(blogHref(a.slug),locale)}><time dateTime={a.publishedAt}>{a.publishedAt}</time><strong>{translate(locale,a.title)}</strong><span>{translate(locale,a.excerpt)}</span></a></li>)}</ul></section>}
 <section className="founder-section"><p className="founder-eyebrow">PUBLIC SOURCES</p><h2>{id==='vincent-lyu'?L('公开报道与访谈','Public interviews and coverage'):L('公开研究与工程实践','Public project and engineering notes')}</h2><ul className="founder-list">{f.press.map(r=><li key={r.url}><a href={r.url} target="_blank" rel="noopener noreferrer">{r.date&&<time dateTime={r.date}>{r.date}</time>}<strong>{r[locale]}</strong></a></li>)}</ul></section>
 <section className="founder-bottom"><div><p className="founder-eyebrow">PANGOLINLAB</p><h2>{L('一起定义真正好的医疗AI','Help define better healthcare AI')}</h2><p>{L('了解山甲实验室的研究实践与医生共创计划。','Explore our research and clinician collaboration.')}</p><a className="button" href={localizedHref('/about/',locale)}>{L('认识山甲实验室','About PangolinLab')}</a></div><div><p className="founder-eyebrow">{L('另外一位创始人','Meet the other founder')}</p>{founderIds.filter(x=>x!==id).map(x=>{const other=founderRecord(x,locale);return <a key={x} className="founder-other" href={founderPath(x,locale)}><img src={'/assets/about/'+x+'.webp'} alt={en?other.en:other.zh}/><span><strong>{en?other.en:other.zh}</strong><small>{other.role[locale]}</small></span></a>})}</div></section>
 </main><SiteFooter/></>;
}
