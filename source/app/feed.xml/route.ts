import {blogArticles,type BlogArticle} from '@/lib/blog-content';
import {blogHref} from '@/lib/blog';
import {SITE_NAME,SITE_DESCRIPTION,siteUrl} from '@/lib/seo';
export const dynamic='force-static';
const entities:Record<string,string>={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'};
const xml=(value:string)=>value.replace(/[&<>"']/g,c=>(entities[c]??c));
// Only publish text already visible in the article. Keep image and download URLs out of the feed.
function articleHtml(post:BlogArticle){
  const html:string[]=[];
  const paragraph=(text:string)=>html.push('<p>'+xml(text)+'</p>');
  if(post.sections){
    for(const section of post.sections){
      if(section.id!=='opening')html.push('<h2>'+xml(section.title)+'</h2>');
      for(const block of section.blocks)if(block.type==='paragraph')paragraph(block.text);
    }
  }else post.intro.forEach(paragraph);
  for(const voice of post.voices){
    html.push('<h3>'+xml(voice.name)+'</h3>');
    paragraph(voice.identity);
    html.push('<blockquote>');
    voice.paragraphs.forEach(paragraph);
    html.push('</blockquote>');
  }
  if(post.reflection.length){
    html.push('<h2>什么应该留下？</h2>');
    post.reflection.forEach(paragraph);
  }
  html.push('<p><a href="'+xml(siteUrl(blogHref(post.slug)))+'">山甲实验室官网原文</a></p>');
  return html.join('\n');
}
export function GET(){
 const posts=[...blogArticles].sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)||a.slug.localeCompare(b.slug));
 const items=posts.map(post=>{
  const url=xml(siteUrl(blogHref(post.slug)));
  return '<item><title>'+xml(post.title)+'</title><dc:creator>'+xml(post.author)+'</dc:creator><link>'+url+'</link><guid isPermaLink="true">'+url+'</guid><description>'+xml(post.excerpt)+'</description><content:encoded>'+xml(articleHtml(post))+'</content:encoded><category>'+xml(post.category)+'</category><pubDate>'+new Date(post.publishedAt+'T00:00:00Z').toUTCString()+'</pubDate></item>';
 }).join('');
 return new Response('<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>'+xml(SITE_NAME)+'</title><link>'+xml(siteUrl('/blog/'))+'</link><description>'+xml(SITE_DESCRIPTION)+'</description><language>zh-CN</language><atom:link href="'+xml(siteUrl('/feed.xml'))+'" rel="self" type="application/rss+xml"/>'+items+'</channel></rss>',{headers:{'Content-Type':'application/rss+xml; charset=utf-8'}});
}
