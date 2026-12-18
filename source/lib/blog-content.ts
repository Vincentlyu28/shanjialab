import records from '@/data/blog/articles.json';
import type {BlogPost} from './blog';
export type BlogVoice={id:string;name:string;identity:string;paragraphs:string[]};
export type BlogSection={id:string;title:string;blocks:({type:'paragraph';text:string}|{type:'image';src:string;alt:string;width:number;height:number})[]};
export type BlogArticle=BlogPost&{sections?:BlogSection[];pdf?:string;sourceUrl?:string;fullTitle:string;intro:string[];voices:BlogVoice[];reflection:string[];sourceHash:string;coverHash:string};
export const blogArticles=records as BlogArticle[];
export const findBlogArticle=(slug:string)=>blogArticles.find(post=>post.slug===slug);
