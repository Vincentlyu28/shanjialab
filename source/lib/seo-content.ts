import {blogHref,blogPosts} from './blog';
import {founderForAuthor,founderEntityId,founderPath,organizationFounders} from './founders';
import {SITE_ORIGIN,siteUrl} from './seo';
import {translate} from './site-language-strings';
import type {BlogArticle} from './blog-content';
export function languageAlternates(path:string,locale:'zh'|'en'='zh'){
 const en='/en'+path;
 return {canonical:siteUrl(locale==='en'?en:path),languages:{'zh-CN':siteUrl(path),en:siteUrl(en),'x-default':siteUrl(path)}};
}
export function articleSchema(post:BlogArticle,locale:'zh'|'en'='zh'){
 const tr=<T,>(value:T)=>translate(locale,value);
 const url=siteUrl((locale==='en'?'/en':'')+'/blog/'+post.slug+'/');
 const org={'@type':'Organization',name:'山甲实验室',alternateName:'PangolinLab','@id':SITE_ORIGIN+'/#organization',url:SITE_ORIGIN+'/',logo:siteUrl('/assets/shanjia-logo-search.png'),founder:organizationFounders};
 const founder=founderForAuthor(post.author);
 return {'@context':'https://schema.org','@type':'Article','@id':url+'#article',isPartOf:{'@id':siteUrl(locale==='en'?'/en/blog/':'/blog/')+'#archive'},headline:tr(post.title),description:tr(post.excerpt),mainEntityOfPage:{'@type':'WebPage','@id':url},url,inLanguage:locale==='en'?'en':'zh-CN',datePublished:post.publishedAt,dateModified:post.updatedAt,image:[siteUrl(post.cover)],author:post.author==='山甲实验室'?org:founder?{'@type':'Person','@id':founderEntityId(founder),name:tr(post.author),url:siteUrl(founderPath(founder,locale))}:{'@type':'Person',name:tr(post.author)},publisher:org,...(post.sourceUrl?{isBasedOn:post.sourceUrl}:{})};
}
export const safeJson=(value:unknown)=>JSON.stringify(value).replace(/</g,'\\u003c');

export function blogArchiveSchema(locale:'zh'|'en'){
  const prefix=locale==='en'?'/en':'';
  const url=siteUrl(prefix+'/blog/');
  const items=blogPosts.map((post,i)=>{
    const link=siteUrl(prefix+blogHref(post.slug));
    return {
      '@type':'ListItem',position:i+1,
      item:{'@type':'Article','@id':link+'#article',url:link,
        headline:translate(locale,post.title),datePublished:post.publishedAt,
        author:{'@type':post.author==='山甲实验室'?'Organization':'Person',name:translate(locale,post.author)}},
    };
  });
  return {
    '@context':'https://schema.org','@type':'CollectionPage','@id':url+'#archive',url,
    name:locale==='en'?'PangolinLab Blog':'山甲博客',inLanguage:locale==='en'?'en':'zh-CN',
    isPartOf:{'@id':SITE_ORIGIN+'/#website'},publisher:{'@id':SITE_ORIGIN+'/#organization'},
    mainEntity:{'@type':'ItemList',numberOfItems:items.length,itemListElement:items},
  };
}
