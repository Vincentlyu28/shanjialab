import type {Metadata} from 'next';
import BlogPageContent from '@/components/localized-blog-index';
import {languageAlternates} from '@/lib/seo-content';
export const metadata:Metadata={title:{absolute:'Blog | PangolinLab'},description:'Company profiles, healthcare AI research, and frontline clinical observations from PangolinLab.',alternates:languageAlternates('/blog/','en')};
export default function EnglishBlog(){return <BlogPageContent/>;}
