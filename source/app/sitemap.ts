import {founderIds,founderPath} from '@/lib/founders';
import type {MetadataRoute} from 'next';
import {blogArticles} from '@/lib/blog-content';
import {blogHref} from '@/lib/blog';
import {tools} from '@/app/hospital/v4/curated-tools';
import {siteUrl} from '@/lib/seo';
import {pharmaPublicPaths} from '@/app/pharma/public-routes';
export const dynamic='force-static';
export default function sitemap():MetadataRoute.Sitemap{
 const pages=['/','/evaluations/','/doctors/','/hospital/','/blog/','/about/'];
 const zh=[...pages,...pharmaPublicPaths,...founderIds.map(id=>founderPath(id)),...blogArticles.map(p=>blogHref(p.slug)),...tools.map(t=>'/hospital/tools/'+t.id+'/')];
 const en=[...pharmaPublicPaths.map(p=>'/en'+p),...founderIds.map(id=>founderPath(id,'en')),'/en/','/en/about/','/en/blog/','/en/evaluations/','/en/doctors/','/en/hospital/',...tools.map(t=>'/en/hospital/tools/'+t.id+'/'),...blogArticles.map(p=>'/en'+blogHref(p.slug))];
 const articleDates=new Map(blogArticles.flatMap(post=>{const path=blogHref(post.slug);return [[path,post.updatedAt||post.publishedAt],['/en'+path,post.updatedAt||post.publishedAt]] as [string,string][];}));
 return [...zh,...en].map(path=>({url:siteUrl(path),...(articleDates.has(path)?{lastModified:articleDates.get(path)}:{})}));
}
