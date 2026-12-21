import index from '@/data/blog/index.json';
export type BlogPost={slug:string;title:string;series:string;author:string;category:string;publishedAt:string;updatedAt:string;featured:boolean;excerpt:string;cover:string;coverAlt:string;coverWidth:number;coverHeight:number;voiceCount:number};
export const blogPosts=index as BlogPost[];
export const featuredBlogPosts=blogPosts.filter(post=>post.featured).slice(0,3);
export const blogHref=(slug:string)=>'/blog/'+slug+'/';
export const blogDate=(date:string)=>date.replace(/^(\d{4})-(\d{2})-(\d{2})$/,'$1年$2月$3日');

export function topReadBlogPosts(posts:readonly BlogPost[],counts:Record<string,number>|null){
  return [...posts].sort((a,b)=>
    ((counts?.[b.slug]||0)-(counts?.[a.slug]||0))||
    b.publishedAt.localeCompare(a.publishedAt)||
    a.slug.localeCompare(b.slug)
  ).slice(0,3);
}
