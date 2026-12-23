import {languageAlternates} from '@/lib/seo-content';
import type {Metadata} from 'next';
import {siteUrl} from '@/lib/seo';
import {aboutCopy} from './copy';
import AboutContent from './about-content';
import './about.css';

export const metadata:Metadata={
  title:'关于我们',
  description:aboutCopy.zh.description,
  alternates:languageAlternates('/about/'),
  openGraph:{type:'website',title:'关于我们 · 山甲实验室',description:aboutCopy.zh.description,url:siteUrl('/about/'),images:[{url:siteUrl('/assets/about/fuji-street.webp'),width:1440,height:810,alt:'城市街道尽头的雪顶富士山'}]},
};
export default function AboutPage(){return <AboutContent/>;}
