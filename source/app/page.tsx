import {organizationFounders} from '@/lib/founders';
import {languageAlternates} from '@/lib/seo-content';
import type {Metadata} from 'next';
import {SITE_ORIGIN,SITE_NAME,SITE_DESCRIPTION,siteUrl} from '@/lib/seo';
import {SiteHeader,SiteFooter} from '@/components/site-header';
import {ResearchHome} from '@/components/home-page';
import './garden.css';

export const metadata: Metadata = {
  title: {absolute: '山甲实验室｜独立医疗 AI 测评与研究'},
  alternates:{...languageAlternates('/'),types:{'application/rss+xml':[{url:siteUrl('/feed.xml'),title:'山甲实验室 RSS'}]}},
  openGraph: {
    type: 'website', siteName: SITE_NAME, locale: 'zh_CN',
    title: SITE_NAME+' | AI医疗第三方测评与研究',
    description: SITE_DESCRIPTION, url: SITE_ORIGIN+'/',
  },
};
const organization = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': SITE_ORIGIN+'/#organization',
  name: '山甲实验室',
  alternateName: ['PangolinLab','Shanjia Lab'],
  url: SITE_ORIGIN+'/',
  logo: siteUrl('/assets/shanjia-logo-search.png'), founder:organizationFounders,
  description: SITE_DESCRIPTION,
};
const website = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': SITE_ORIGIN+'/#website',
  name: SITE_NAME,
  alternateName: ['PangolinLab','Shanjia Lab'],
  url: SITE_ORIGIN+'/',
  description: SITE_DESCRIPTION,
  inLanguage: 'zh-CN',
  publisher: {'@id': SITE_ORIGIN+'/#organization'},
};
export default function Home() {
  return <div className="garden-atlas" data-home-theme="white">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(organization).replace(/</g,'\\u003c')}}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(website).replace(/</g,'\\u003c')}}/>
    <SiteHeader active="home"/>
    <main id="main" className="home-main" tabIndex={-1}><ResearchHome/></main>
    <SiteFooter home/>
  </div>;
}
