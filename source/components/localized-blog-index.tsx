'use client';
import {localizedHref} from '@/lib/language-routes';


import {useSiteLanguage} from '@/components/site-language';
import {sitePath} from '@/lib/site-path';

import {ArrowUpRight} from 'lucide-react';
import {SiteHeader,SiteFooter} from '@/components/site-header';
import {BlogFeature} from '@/components/blog-feature';
import {BlogViewBadge} from '@/components/blog-view-badge';
import {useBlogViews} from '@/components/blog-views';
import {blogPosts,topReadBlogPosts,blogDate,blogHref} from '@/lib/blog';
import '@/components/blog.css';

export default function BlogPage(){
  const {locale,tr}=useSiteLanguage();

  const counts=useBlogViews();
  const featured=topReadBlogPosts(blogPosts,counts);
  const viewsFor=(slug:string)=>counts?counts[slug]||0:null;
  return <><SiteHeader active="blog"/><main id="main" className="blog-index" tabIndex={-1}>
    <header className="blog-heading"><div><p className="blog-eyebrow">SHANJIA LAB / BLOG</p><h1>{tr("博客")}</h1></div><p>{tr("山甲实验室的文章与思考。")}<br/>{tr("从医疗实践出发，记录 AI 与人的边界。")}</p></header>
    {featured.length>0&&<section aria-labelledby="blog-featured-title"><div className="blog-featured-heading"><h2 id="blog-featured-title">{tr("精选文章")}</h2>{counts&&<span>{locale==='en'?'Top 3 by views':'按阅读量排名 · 前三篇'}</span>}</div><BlogFeature post={featured[0]} views={viewsFor(featured[0].slug)}/>{featured.length>1&&<div className="blog-feature-grid">{featured.slice(1).map(post=><BlogFeature key={post.slug} post={post} views={viewsFor(post.slug)} compact/>)}</div>}</section>}
    <section className="blog-archive" id="company-profiles" aria-labelledby="company-profiles-title">
      <div className="blog-archive-heading"><div><p className="blog-eyebrow">COMPANY PROFILES</p><h2 id="company-profiles-title">{tr("企业志")}</h2></div><span>{blogPosts.filter(post=>post.category==='企业志').length} {tr("篇文章")}</span></div>
      <p>{tr("沿着产品、战略与商业模式，观察医疗 AI 企业的成长。")}</p>
      <ul className="blog-archive-list">{blogPosts.filter(post=>post.category==='企业志').map(post=><li key={post.slug}><a href={localizedHref(blogHref(post.slug),locale)}><time dateTime={post.publishedAt}>{locale==="en"?new Intl.DateTimeFormat("en-US",{dateStyle:"long",timeZone:"UTC"}).format(new Date(post.publishedAt)):blogDate(post.publishedAt)}</time><span className="blog-archive-category">{tr("企业志")}</span><div><h3>{tr(post.title)}</h3><p>{tr(post.excerpt)}</p><BlogViewBadge total={viewsFor(post.slug)} locale={locale}/></div></a></li>)}</ul>
    </section>
    <section className="blog-archive" aria-labelledby="blog-archive-title"><div className="blog-archive-heading"><h2 id="blog-archive-title">{tr("所有文章")}</h2><span>{blogPosts.length} {tr("篇文章")}</span></div><div className="blog-table-label" aria-hidden="true"><span>{tr("日期")}</span><span>{tr("类别")}</span><span>{tr("文章")}</span></div><ul className="blog-archive-list">{blogPosts.map(post=><li key={post.slug}><a href={localizedHref(blogHref(post.slug),locale)}><time dateTime={post.publishedAt}>{locale==="en"?new Intl.DateTimeFormat("en-US",{dateStyle:"long",timeZone:"UTC"}).format(new Date(post.publishedAt)):blogDate(post.publishedAt)}</time><span className="blog-archive-category">{tr(post.category)}</span><div><h3>{tr(post.series)}｜{tr(post.title)}</h3><p className="blog-archive-byline">{tr(post.author)}<BlogViewBadge total={viewsFor(post.slug)} locale={locale}/></p></div><ArrowUpRight size={20} aria-hidden="true"/></a></li>)}</ul></section>
  </main><SiteFooter/></>;
}
