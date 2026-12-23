'use client';
import {localizedHref} from '@/lib/language-routes';

import {useSiteLanguage} from '@/components/site-language';
import {sitePath} from '@/lib/site-path';
import {BlogViewBadge} from './blog-view-badge';
import {ArrowRight} from 'lucide-react';
import {blogDate,blogHref,type BlogPost} from '@/lib/blog';
import './blog.css';

export function BlogFeature({post,compact=false,views=null}:{post:BlogPost;compact?:boolean;views?:number|null}){
  const {locale,tr}=useSiteLanguage();

  return <a className={'blog-feature'+(compact?' is-compact':'')} href={localizedHref(blogHref(post.slug),locale)} aria-label={tr('阅读全文：')+tr(post.series)+'｜'+tr(post.title)}>
    <div className="blog-feature-image"><img src={sitePath(post.cover)} width={post.coverWidth} height={post.coverHeight} alt={post.coverAlt} loading="lazy"/></div>
    <div className="blog-feature-copy"><div className="blog-feature-meta"><span>{tr(post.category)}</span><BlogViewBadge total={views} locale={locale}/><time dateTime={post.publishedAt}>{locale==="en"?new Intl.DateTimeFormat("en-US",{dateStyle:"long",timeZone:"UTC"}).format(new Date(post.publishedAt)):blogDate(post.publishedAt)}</time></div><p className="blog-feature-series">{tr(post.series)}</p><h2>{tr(post.title)}</h2><p className="blog-feature-excerpt">{tr(post.excerpt)}</p><div className="blog-feature-bottom"><span>{tr(post.author)}</span><span className="blog-action">{tr("阅读全文")}<ArrowRight size={17} aria-hidden="true"/></span></div></div>
  </a>;
}
