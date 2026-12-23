import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {blogArticles,findBlogArticle} from '@/lib/blog-content';
import {blogHref} from '@/lib/blog';
import {translate} from '@/lib/site-language-strings';
import {articleSchema,safeJson,languageAlternates} from '@/lib/seo-content';
import LocalizedBlogArticle from '@/components/localized-blog-article';
type Props={params:Promise<{slug:string}>};
export function generateStaticParams(){return blogArticles.map(p=>({slug:p.slug}));}
export async function generateMetadata({params}:Props):Promise<Metadata>{const p=findBlogArticle((await params).slug);if(!p)return {};
 const tr=<T,>(s:T)=>translate('en',s);
 return {title:{absolute:tr(p.title)+' | PangolinLab'},description:tr(p.excerpt),alternates:languageAlternates(blogHref(p.slug),'en'),openGraph:{type:'article',title:tr(p.title),description:tr(p.excerpt),publishedTime:p.publishedAt,modifiedTime:p.updatedAt,images:[{url:p.cover,width:p.coverWidth,height:p.coverHeight,alt:tr(p.coverAlt)}]}};
}
export default async function EnglishArticle({params}:Props){const p=findBlogArticle((await params).slug);if(!p)notFound();return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJson(articleSchema(p,'en'))}}/><LocalizedBlogArticle post={p}/></>;}
