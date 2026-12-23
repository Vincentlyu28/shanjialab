import type {Metadata} from 'next';
import {languageAlternates} from '@/lib/seo-content';
import HospitalPage from '@/app/hospital/page';
export const metadata:Metadata={title:{absolute:'Clinical Tools Directory | PangolinLab'},description:'Discover tools made by clinicians, grouped by specialty and workflow.',alternates:languageAlternates('/hospital/','en')};
export default function EnglishHospital(){return <HospitalPage/>;}
