
import {sitePath} from '@/lib/site-path';
import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {ArrowLeft,ArrowUp} from 'lucide-react';
import {SiteHeader,SiteFooter} from '@/components/site-header';
import {blogDate,blogHref} from '@/lib/blog';
import {blogArticles,findBlogArticle,type BlogArticle} from '@/lib/blog-content';
import '@/components/blog.css';

type Props={params:Promise<{slug:string}>};
import {SITE_ORIGIN as origin,SITE_NAME} from '@/lib/seo';
export function generateStaticParams(){return blogArticles.map(post=>({slug:post.slug}));}
export async function generateMetadata({params}:Props):Promise<Metadata>{
  const post=findBlogArticle((await params).slug);if(!post)return{title:'文章未找到'};
  return {title:post.series+'｜'+post.title,description:post.excerpt,alternates:{canonical:origin+blogHref(post.slug)},openGraph:{type:'article',siteName:SITE_NAME,locale:'zh_CN',title:post.series+'｜'+post.title,description:post.excerpt,url:origin+blogHref(post.slug),publishedTime:post.publishedAt,modifiedTime:post.updatedAt,authors:[post.author],images:[{url:origin+post.cover,width:post.coverWidth,height:post.coverHeight,alt:post.coverAlt}]}};
}
function Contents({post}:{post:BlogArticle}){
  if(post.sections)return <>{post.sections.map(section=><a href={'#'+section.id} key={section.id}>{section.title}</a>)}</>;
  return <><a href="#opening">引言</a>{post.voices.length>0&&<><a href="#voices">他们的原话</a><ol>{post.voices.map((voice,i)=><li key={voice.id}><a href={'#'+voice.id}><span aria-hidden="true">{String(i+1).padStart(2,'0')}</span>{voice.name}</a></li>)}</ol></>}{post.reflection.length>0&&<a href="#reflection">什么应该留下？</a>}</>;
}
export default async function BlogArticlePage({params}:Props){
  const post=findBlogArticle((await params).slug);if(!post)notFound();
  return <><SiteHeader active="blog"/><main id="main" className="blog-article" tabIndex={-1}>
    <a className="blog-back" href={sitePath("/blog/")}><ArrowLeft size={16} aria-hidden="true"/>全部博客</a>
    <header className="blog-article-heading" id="article-top"><p className="blog-eyebrow">{post.category} / {post.series}</p><h1>{post.title}</h1><div className="blog-article-meta"><span>@{post.author}</span><time dateTime={post.publishedAt}>{blogDate(post.publishedAt)}</time>{post.voiceCount>0&&<span>{post.voiceCount} 位受访者</span>}</div></header>
    <figure className="blog-article-cover"><img src={sitePath(post.cover)} alt={post.coverAlt} width={post.coverWidth} height={post.coverHeight} loading="eager"/></figure>
    <div className="blog-reading-layout"><aside className="blog-desktop-outline"><h2>阅读目录</h2><nav aria-label="文章目录"><Contents post={post}/></nav></aside>
      <article className="blog-prose" aria-label="文章全文" data-reading-root data-reading-label="文章正文"><details className="blog-mobile-outline"><summary>阅读目录{post.voiceCount>0?' · '+post.voiceCount+' 位受访者':''}</summary><nav aria-label="文章目录"><Contents post={post}/></nav></details>
        {post.sections?.map(section=><section id={section.id} key={section.id} data-reading-section data-reading-label={section.title}>
          {section.id!=='opening'&&<h2>{section.title}</h2>}
          {section.blocks.map((block,i)=>block.type==='paragraph'?<p key={i}>{block.text}</p>:<figure key={i}><img src={sitePath(block.src)} alt={block.alt} width={block.width} height={block.height} loading="lazy" style={{width:'100%',height:'auto'}}/></figure>)}
        </section>)}
        {post.pdf&&<p><a className="button" href={sitePath(post.pdf)} download>下载原始文章 PDF</a></p>}
        {post.sourceUrl&&<p><a className="button" href={sitePath(post.sourceUrl)} target="_blank" rel="noopener noreferrer">查看公众号原文</a></p>}
        {!post.sections&&<section id="opening" data-reading-section data-reading-label="引言" aria-label="引言" className="blog-opening">{post.intro.map((paragraph,i)=><p key={i} className={paragraph.startsWith('如果未来 AI')?'blog-main-question':undefined}>{paragraph}</p>)}</section>}
        {post.voices.length>0&&<section id="voices" aria-labelledby="voices-title"><div className="blog-body-heading"><h2 id="voices-title">他们的原话</h2><span>{post.voices.length} 位受访者 · 按原文顺序</span></div>{post.voices.map((voice,i)=><section className="blog-voice" data-reading-section data-reading-label={voice.name} id={voice.id} key={voice.id}><header><span className="blog-voice-number" aria-hidden="true">{String(i+1).padStart(2,'0')}</span><div><h3>{voice.name}</h3><p className="blog-voice-identity">{voice.identity}</p></div></header><blockquote>{voice.paragraphs.map((paragraph,j)=><p key={j}>{paragraph}</p>)}</blockquote></section>)}</section>}
        {post.reflection.length>0&&<section id="reflection" data-reading-section data-reading-label="什么应该留下？" className="blog-reflection" aria-labelledby="reflection-title"><h2 id="reflection-title">什么应该留下？</h2>{post.reflection.map((paragraph,i)=><p key={i}>{paragraph}</p>)}</section>}
        <footer className="blog-reading-footer" data-reading-end><a href={sitePath("/blog/")}><ArrowLeft size={16} aria-hidden="true"/>返回博客</a><a href="#article-top">回到文章开头<ArrowUp size={16} aria-hidden="true"/></a></footer>
      </article>
    </div>
  </main><SiteFooter/></>;
}
