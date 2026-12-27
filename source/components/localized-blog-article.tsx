'use client';
import {founderForAuthor,founderPath} from '@/lib/founders';
import {siteUrl} from '@/lib/seo';
import {localizedHref} from '@/lib/language-routes';

import {useSiteLanguage} from '@/components/site-language';
import {sitePath} from '@/lib/site-path';
import {BlogArticleViews} from '@/components/blog-views';
import {ArrowLeft,ArrowUp} from 'lucide-react';
import {SiteHeader,SiteFooter} from '@/components/site-header';
import {blogDate,blogHref,blogPosts} from '@/lib/blog';
import {type BlogArticle} from '@/lib/blog-content';
import '@/components/blog.css';

function Contents({post}:{post:BlogArticle}){
  const {locale,tr}=useSiteLanguage();

  if(post.sections)return <>{post.sections.map(section=><a href={'#'+section.id} key={section.id}>{tr(section.title)}</a>)}</>;
  return <><a href="#opening">{tr("引言")}</a>{post.voices.length>0&&<><a href="#voices">{tr("他们的原话")}</a><ol>{post.voices.map((voice,i)=><li key={voice.id}><a href={'#'+voice.id}><span aria-hidden="true">{String(i+1).padStart(2,'0')}</span>{tr(voice.name)}</a></li>)}</ol></>}{post.reflection.length>0&&<a href="#reflection">{tr("什么应该留下？")}</a>}</>;
}
export default function LocalizedBlogArticle({post}:{post:BlogArticle}){
  const {locale,tr}=useSiteLanguage();

  const index=blogPosts.findIndex(item=>item.slug===post.slug);
  const adjacent=index<0?[]:blogPosts.slice(Math.max(index-1,0),index+2).filter(item=>item.slug!==post.slug);
  const permalink=siteUrl(localizedHref(blogHref(post.slug),locale));
  return <><SiteHeader active="blog"/><main id="main" className="blog-article" tabIndex={-1}>
    <a className="blog-back" href={localizedHref("/blog/",locale)}><ArrowLeft size={16} aria-hidden="true"/>{tr("全部博客")}</a>
    <header className="blog-article-heading" id="article-top"><p className="blog-eyebrow">{tr(post.category)}{post.category!==post.series&&' / '+tr(post.series)}</p><h1>{tr(post.title)}</h1><div className="blog-article-meta">{founderForAuthor(post.author)?<a className="founder-author-link" href={founderPath(founderForAuthor(post.author)!,locale)}>@{tr(post.author)}</a>:<a href={locale==='en'?'/en/about/':'/about/'}>@{tr(post.author)}</a>}<time dateTime={post.publishedAt}>{locale==="en"?new Intl.DateTimeFormat("en-US",{dateStyle:"long",timeZone:"UTC"}).format(new Date(post.publishedAt)):blogDate(post.publishedAt)}</time><BlogArticleViews slug={post.slug} initial={null}/>{post.voiceCount>0&&<span>{post.voiceCount} {tr("位受访者")}</span>}</div></header>
    <figure className="blog-article-cover"><img src={sitePath(post.cover)} alt={tr(post.coverAlt)} width={post.coverWidth} height={post.coverHeight} loading="eager"/></figure>
    <div className="blog-reading-layout"><aside className="blog-desktop-outline"><h2>{tr("阅读目录")}</h2><nav aria-label={tr("文章目录")}><Contents post={post}/></nav></aside>
      <article className="blog-prose" aria-label={tr("文章全文")} data-reading-root data-reading-label={tr("文章正文")}><details className="blog-mobile-outline"><summary>{tr("阅读目录")}{post.voiceCount>0?' · '+post.voiceCount+' '+tr('位受访者'):''}</summary><nav aria-label={tr("文章目录")}><Contents post={post}/></nav></details>
        {post.sections?.map(section=><section id={section.id} key={section.id} data-reading-section data-reading-label={tr(section.title)}>
          {section.id!=='opening'&&<h2>{tr(section.title)}</h2>}
          {section.blocks.map((block,i)=>block.type==='paragraph'?<p key={i}>{tr(block.text)}</p>:<figure key={i}><img src={sitePath(block.src)} alt={tr(block.alt)} width={block.width} height={block.height} loading="lazy" style={{width:'100%',height:'auto'}}/></figure>)}
        </section>)}
        {post.pdf&&<p><a className="button" href={sitePath(post.pdf)} download>{tr("下载原始文章 PDF")}</a></p>}
        {post.sourceUrl&&<p><a className="button" href={sitePath(post.sourceUrl)} target="_blank" rel="noopener noreferrer">{tr("查看公众号原文")}</a></p>}
        {!post.sections&&<section id="opening" data-reading-section data-reading-label={tr("引言")} aria-label={tr("引言")} className="blog-opening">{post.intro.map((paragraph,i)=><p key={i} className={paragraph.startsWith('如果未来 AI')?'blog-main-question':undefined}>{tr(paragraph)}</p>)}</section>}
        {post.voices.length>0&&<section id="voices" aria-labelledby="voices-title"><div className="blog-body-heading"><h2 id="voices-title">{tr("他们的原话")}</h2><span>{post.voices.length} {tr("位受访者 · 按原文顺序")}</span></div>{post.voices.map((voice,i)=><section className="blog-voice" data-reading-section data-reading-label={tr(voice.name)} id={voice.id} key={voice.id}><header><span className="blog-voice-number" aria-hidden="true">{String(i+1).padStart(2,'0')}</span><div><h3>{tr(voice.name)}</h3><p className="blog-voice-identity">{tr(voice.identity)}</p></div></header><blockquote>{voice.paragraphs.map((paragraph,j)=><p key={j}>{tr(paragraph)}</p>)}</blockquote></section>)}</section>}
        {post.reflection.length>0&&<section id="reflection" data-reading-section data-reading-label={tr("什么应该留下？")} className="blog-reflection" aria-labelledby="reflection-title"><h2 id="reflection-title">{tr("什么应该留下？")}</h2>{post.reflection.map((paragraph,i)=><p key={i}>{tr(paragraph)}</p>)}</section>}
        <div className="blog-citation">
          <strong>{locale==='en'?'Cite this article':'引用本文'}</strong>
          <div>{locale==='en'
            ? `${tr(post.author)}. “${tr(post.title)}.” PangolinLab, ${post.publishedAt}.`
            : `${post.author}：《${post.title}》，${post.author==='山甲实验室'?'':'山甲实验室，'}${blogDate(post.publishedAt)}。`}</div>
          <a href={permalink}>{permalink}</a>
        </div>
        {adjacent.length>0&&<nav className="blog-adjacent" aria-label={locale==='en'?'More articles':'更多文章'}>
          {adjacent.map(item=><a key={item.slug} href={localizedHref(blogHref(item.slug),locale)}>
            <span>{tr(item.series)}</span>{tr(item.title)}
          </a>)}
        </nav>}
        <footer className="blog-reading-footer" data-reading-end><a href={localizedHref("/blog/",locale)}><ArrowLeft size={16} aria-hidden="true"/>{tr("返回博客")}</a><a href="#article-top">{tr("回到文章开头")}<ArrowUp size={16} aria-hidden="true"/></a></footer>
      </article>
    </div>
  </main><SiteFooter/></>;
}
