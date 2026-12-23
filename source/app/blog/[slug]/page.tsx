import {articleSchema,safeJson,languageAlternates} from '@/lib/seo-content';
import LocalizedBlogArticle from '@/components/localized-blog-article';
import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {blogHref} from '@/lib/blog';
import {blogArticles,findBlogArticle} from '@/lib/blog-content';
type Props={params:Promise<{slug:string}>};
import {SITE_ORIGIN as origin,SITE_NAME} from '@/lib/seo';
export function generateStaticParams(){return blogArticles.map(post=>({slug:post.slug}));}
export async function generateMetadata({params}:Props):Promise<Metadata>{
  const post=findBlogArticle((await params).slug);if(!post)return{title:'文章未找到'};
  return {title:post.series+'｜'+post.title,description:post.excerpt,alternates:languageAlternates(blogHref(post.slug)),openGraph:{type:'article',siteName:SITE_NAME,locale:'zh_CN',title:post.series+'｜'+post.title,description:post.excerpt,url:origin+blogHref(post.slug),publishedTime:post.publishedAt,modifiedTime:post.updatedAt,authors:[post.author],images:[{url:origin+post.cover,width:post.coverWidth,height:post.coverHeight,alt:post.coverAlt}]}};
}
export default async function BlogArticlePage({params}:Props){const post=findBlogArticle((await params).slug);if(!post)notFound();return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJson(articleSchema(post))}}/><LocalizedBlogArticle post={post}/></>;}
