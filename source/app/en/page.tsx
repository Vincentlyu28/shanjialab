import type {Metadata} from 'next';
import {SiteHeader,SiteFooter} from '@/components/site-header';
import {ResearchHome} from '@/components/home-page';
import {languageAlternates} from '@/lib/seo-content';
import '../garden.css';
export const metadata:Metadata={title:{absolute:'PangolinLab | Independent Healthcare AI Evaluation & Research'},description:'Independent healthcare AI evaluation and research from China. Explore patient-facing and clinician-facing evaluations, clinical tools, and research analysis.',alternates:languageAlternates('/','en')};
export default function EnglishHome(){return <div className="garden-atlas" data-home-theme="white"><SiteHeader active="home"/><main id="main" className="home-main" tabIndex={-1}><ResearchHome/></main><SiteFooter home/></div>;}
