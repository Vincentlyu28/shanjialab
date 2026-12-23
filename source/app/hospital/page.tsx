import {languageAlternates} from '@/lib/seo-content';
import type { Metadata } from 'next';
import {siteUrl} from '@/lib/seo';
import { SiteFooter, SiteHeader } from '@/components/site-header';
import HospitalDirectory from './hospital-directory';
import styles from './market.module.css';

export const metadata: Metadata = {
  alternates:languageAlternates('/hospital/'),
  title: { absolute: '山甲医院 · 医生工具广场 · 山甲实验室' },
  description: '按专科和用途发现临床工作者开发的精选工具，浏览工具介绍、适用场景与原站信息。',
};
export default function HospitalPage() {

  return <>
    <SiteHeader active="hospital" />
    <main id="main" className={styles.market}>
      <HospitalDirectory/>
    </main>
    <SiteFooter />
  </>;
}
