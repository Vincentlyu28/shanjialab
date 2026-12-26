import {languageAlternates} from '@/lib/seo-content';
import type {Metadata} from 'next';
import {siteUrl} from '@/lib/seo';
import BlogPageContent from '@/components/localized-blog-index';
export const metadata:Metadata={alternates:{...languageAlternates('/blog/'),types:{'application/rss+xml':[{url:siteUrl('/feed.xml'),title:'山甲实验室 RSS'}]}}, title:'博客',description:'山甲实验室的官方文章、访谈与思考。记录医疗 AI 的实践、判断与边界。'};
export default function BlogPage(){return <BlogPageContent/>;}
