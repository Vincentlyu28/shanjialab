import type {Metadata} from 'next';
import {languageAlternates} from '@/lib/seo-content';
import {aboutCopy} from '@/app/about/copy';
import AboutContent from '@/app/about/about-content';
import '@/app/about/about.css';
export const metadata:Metadata={title:{absolute:'About us | PangolinLab'},description:aboutCopy.en.description,alternates:languageAlternates('/about/','en')};
export default function EnglishAbout(){return <AboutContent/>;}
