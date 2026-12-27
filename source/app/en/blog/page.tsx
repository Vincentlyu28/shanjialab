import type {Metadata} from 'next';
import BlogPageContent from '@/components/localized-blog-index';
import {blogArchiveSchema,safeJson,languageAlternates} from '@/lib/seo-content';
export const metadata:Metadata={title:{absolute:'Healthcare AI Company Profiles and Interviews | PangolinLab'},description:'Company profiles, healthcare AI research, and frontline clinical observations from PangolinLab.',alternates:languageAlternates('/blog/','en')};
export default function EnglishBlog(){return <>
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJson(blogArchiveSchema('en'))}}/>
  <BlogPageContent/>
</>;}
