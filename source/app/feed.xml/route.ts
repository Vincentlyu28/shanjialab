import {blogPosts,blogHref} from '@/lib/blog';
import {SITE_NAME,SITE_DESCRIPTION,siteUrl} from '@/lib/seo';
export const dynamic='force-static';
const entities:Record<string,string>={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'};
const xml=(value:string)=>value.replace(/[&<>"']/g,c=>(entities[c]??c));
export function GET(){
 const posts=[...blogPosts].sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)||a.slug.localeCompare(b.slug));
 const items=posts.map(post=>{
  const url=xml(siteUrl(blogHref(post.slug)));
  return '<item><title>'+xml(post.title)+'</title><dc:creator>'+xml(post.author)+'</dc:creator><link>'+url+'</link><guid isPermaLink="true">'+url+'</guid><description>'+xml(post.excerpt)+'</description><category>'+xml(post.category)+'</category><pubDate>'+new Date(post.publishedAt+'T00:00:00Z').toUTCString()+'</pubDate></item>';
 }).join('');
 return new Response('<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>'+xml(SITE_NAME)+'</title><link>'+xml(siteUrl('/blog/'))+'</link><description>'+xml(SITE_DESCRIPTION)+'</description><language>zh-CN</language><atom:link href="'+xml(siteUrl('/feed.xml'))+'" rel="self" type="application/rss+xml"/>'+items+'</channel></rss>',{headers:{'Content-Type':'application/rss+xml; charset=utf-8'}});
}
