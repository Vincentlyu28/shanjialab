
import {sitePath} from '@/lib/site-path';
import {ArrowRight} from 'lucide-react';
import {blogDate,blogHref,type BlogPost} from '@/lib/blog';
import './blog.css';

export function BlogFeature({post,compact=false}:{post:BlogPost;compact?:boolean}){
  return <a className={'blog-feature'+(compact?' is-compact':'')} href={sitePath(blogHref(post.slug))} aria-label={'阅读全文：'+post.series+'｜'+post.title}>
    <div className="blog-feature-image"><img src={sitePath(post.cover)} width={post.coverWidth} height={post.coverHeight} alt={post.coverAlt} loading="lazy"/></div>
    <div className="blog-feature-copy"><div className="blog-feature-meta"><span>{post.category}</span><time dateTime={post.publishedAt}>{blogDate(post.publishedAt)}</time></div><p className="blog-feature-series">{post.series}</p><h2>{post.title}</h2><p className="blog-feature-excerpt">{post.excerpt}</p><div className="blog-feature-bottom"><span>{post.author}</span><span className="blog-action">阅读全文<ArrowRight size={17} aria-hidden="true"/></span></div></div>
  </a>;
}
