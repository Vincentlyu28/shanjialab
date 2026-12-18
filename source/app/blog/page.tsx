import {siteUrl} from '@/lib/seo';

import {sitePath} from '@/lib/site-path';
import type {Metadata} from 'next';
import {ArrowUpRight} from 'lucide-react';
import {SiteHeader,SiteFooter} from '@/components/site-header';
import {BlogFeature} from '@/components/blog-feature';
import {blogPosts,featuredBlogPosts,blogDate,blogHref} from '@/lib/blog';
import '@/components/blog.css';

export const metadata:Metadata={alternates: {canonical: siteUrl('/blog/')}, title:'博客',description:'山甲实验室的官方文章、访谈与思考。记录医疗 AI 的实践、判断与边界。'};
export default function BlogPage(){
  const featured=featuredBlogPosts[0]||blogPosts[0];
  return <><SiteHeader active="blog"/><main id="main" className="blog-index" tabIndex={-1}>
    <header className="blog-heading"><div><p className="blog-eyebrow">SHANJIA LAB / BLOG</p><h1>博客</h1></div><p>山甲实验室的文章与思考。<br/>从医疗实践出发，记录 AI 与人的边界。</p></header>
    {featured&&<section aria-label="精选文章"><BlogFeature post={featured}/>{featuredBlogPosts.length>1&&<div className="blog-feature-grid">{featuredBlogPosts.slice(1).map(post=><BlogFeature key={post.slug} post={post} compact/>)}</div>}</section>}
    <section className="blog-archive" id="company-profiles" aria-labelledby="company-profiles-title">
      <div className="blog-archive-heading"><div><p className="blog-eyebrow">COMPANY PROFILES</p><h2 id="company-profiles-title">企业志</h2></div><span>{blogPosts.filter(post=>post.category==='企业志').length} 篇文章</span></div>
      <p>沿着产品、战略与商业模式，观察医疗 AI 企业的成长。</p>
      <ul className="blog-archive-list">{blogPosts.filter(post=>post.category==='企业志').map(post=><li key={post.slug}><a href={sitePath(blogHref(post.slug))}><time dateTime={post.publishedAt}>{blogDate(post.publishedAt)}</time><span className="blog-archive-category">企业志</span><div><h3>{post.title}</h3><p>{post.excerpt}</p></div></a></li>)}</ul>
    </section>
    <section className="blog-archive" aria-labelledby="blog-archive-title"><div className="blog-archive-heading"><h2 id="blog-archive-title">所有文章</h2><span>{blogPosts.length} 篇文章</span></div><div className="blog-table-label" aria-hidden="true"><span>日期</span><span>类别</span><span>文章</span></div><ul className="blog-archive-list">{blogPosts.map(post=><li key={post.slug}><a href={sitePath(blogHref(post.slug))}><time dateTime={post.publishedAt}>{blogDate(post.publishedAt)}</time><span className="blog-archive-category">{post.category}</span><div><h3>{post.series}｜{post.title}</h3><p>{post.author}</p></div><ArrowUpRight size={20} aria-hidden="true"/></a></li>)}</ul></section>
  </main><SiteFooter/></>;
}
