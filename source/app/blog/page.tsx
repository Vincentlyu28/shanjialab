import {blogArchiveSchema,safeJson,languageAlternates} from '@/lib/seo-content';
import type {Metadata} from 'next';
import {siteUrl} from '@/lib/seo';
import BlogPageContent from '@/components/localized-blog-index';
export const metadata:Metadata={alternates:{...languageAlternates('/blog/'),types:{'application/rss+xml':[{url:siteUrl('/feed.xml'),title:'山甲实验室 RSS'}]}}, title:'山甲博客｜医疗 AI 企业志与医生访谈',description:'山甲实验室官方博客，收录医疗 AI 企业志、医生访谈及吕坤署名文章，结合医患双端测评分析产品表现与商业化。'};
export default function BlogPage(){return <>
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJson(blogArchiveSchema('zh'))}}/>
  <BlogPageContent/>
</>;}
