import type {Metadata} from 'next';
import {SiteHeader,SiteFooter} from '@/components/site-header';
import {ResearchHome} from '@/components/home-page';
import {languageAlternates,safeJson} from '@/lib/seo-content';
import {organizationFounders} from '@/lib/founders';
import {SITE_ORIGIN,SITE_NAME,siteUrl} from '@/lib/seo';
import '../garden.css';
const title='PangolinLab | Independent Healthcare AI Evaluation & Research';
const description='Independent healthcare AI evaluation and research from China. Explore patient-facing and clinician-facing evaluations, clinical tools, and research analysis.';
const organizationId=SITE_ORIGIN+'/#organization';
const websiteId=SITE_ORIGIN+'/#website';
const localeUrl=siteUrl('/en/');
const schemas=[
 {'@context':'https://schema.org','@type':'Organization','@id':organizationId,name:'PangolinLab',alternateName:[SITE_NAME,'Shanjia Lab'],url:siteUrl('/'),logo:siteUrl('/assets/shanjia-logo-search.png'),founder:organizationFounders,description},
 {'@context':'https://schema.org','@type':'WebSite','@id':websiteId,name:SITE_NAME,alternateName:['PangolinLab','Shanjia Lab'],url:siteUrl('/'),publisher:{'@id':organizationId}},
 {'@context':'https://schema.org','@type':'WebPage','@id':localeUrl+'#webpage',name:title,description,url:localeUrl,inLanguage:'en',isPartOf:{'@id':websiteId},about:{'@id':organizationId},publisher:{'@id':organizationId}},
];
export const metadata:Metadata={title:{absolute:title},description,alternates:languageAlternates('/','en'),openGraph:{type:'website',siteName:'PangolinLab',title,description,url:localeUrl,locale:'en_US'}};
export default function EnglishHome(){return <div className="garden-atlas" data-home-theme="white">{schemas.map(schema=><script key={schema['@id']} type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJson(schema)}}/>)}<SiteHeader active="home"/><main id="main" className="home-main" tabIndex={-1}><ResearchHome/></main><SiteFooter home/></div>;}
