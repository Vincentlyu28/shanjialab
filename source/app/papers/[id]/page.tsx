import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {papers,findPaper,paperHref} from '@/lib/papers';
import {siteUrl} from '@/lib/seo';
import {SiteHeader,SiteFooter} from '@/components/site-header';
import '@/components/blog.css';
type Props={params:Promise<{id:string}>};
export function generateStaticParams(){return papers.map(p=>({id:p.id}));}
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const p=findPaper((await params).id);if(!p)return {};
 return {title:p.title+' · 论文精读',description:p.oneLine,alternates:{canonical:siteUrl('/papers/'+p.id+'/')},openGraph:{type:'article',title:p.title,description:p.oneLine,url:siteUrl('/papers/'+p.id+'/')}};
}
export default async function PaperDetail({params}:Props){
 const p=findPaper((await params).id);if(!p)notFound();
 const source=p.doi?'https://doi.org/'+p.doi:p.originalUrl||p.sources.find(s=>s.url&&/^https?:\/\//.test(s.url))?.url;
 return <><SiteHeader active="papers"/><main id="main" className="blog-article" tabIndex={-1}>
 <a className="blog-back" href="/papers/">返回论文库</a>
 <header className="blog-article-heading"><p className="blog-eyebrow">山甲实验室 / 论文精读</p><h1>{p.title}</h1><p lang="en">{p.englishTitle}</p><div className="blog-article-meta"><span>{p.journal}</span><time dateTime={p.publishedAt}>{p.publishedAt}</time></div><p>{p.authors.join(' · ')}</p></header>
 <article className="blog-prose" style={{maxWidth:'760px',margin:'0 auto'}}>
 <p><strong>{p.oneLine}</strong></p><p><a className="button button-primary" href={paperHref(p.id)}>打开完整研读与原文对照</a>{' '}{source&&<a className="button" href={source} target="_blank" rel="noopener noreferrer">原始研究来源</a>}</p>
 <h2>研究问题</h2><p>{p.question}</p>
 <h2>山甲阅读导引</h2>{p.summary.map((t,i)=><p key={i}>{t}</p>)}
 <h2>解释边界</h2><ul>{p.limitations.map((t,i)=><li key={i}>{t}</li>)}</ul>
 <p>本页为山甲实验室对研究的阅读整理，不是原论文全文或临床指导。完整证据和交互阅读请进入研读页面。</p>
 <p><a href={paperHref(p.id)}>继续研读</a> · <a href="/papers/">浏览其他论文</a></p>
 </article></main><SiteFooter/></>;
}
