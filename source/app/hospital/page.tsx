import type {Metadata} from 'next';
import {siteUrl} from '@/lib/seo';
import HospitalPageContent from '@/components/localized-hospital';
export const metadata: Metadata = {
  alternates: {canonical: siteUrl('/hospital/')}, title: { absolute: '山甲医院 · 医生工具广场 · 山甲实验室' },
  description: '按专科和用途发现医生工具，体验山甲医院 V4 的示例工作流。',
};
export default function HospitalPage(){return <HospitalPageContent/>;}
