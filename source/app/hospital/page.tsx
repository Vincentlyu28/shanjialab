import {siteUrl} from '@/lib/seo';

import {sitePath} from '@/lib/site-path';
import type { Metadata } from 'next';
import { SiteFooter, SiteHeader } from '@/components/site-header';
import HospitalDirectory from './hospital-directory';
import styles from './market.module.css';

export const metadata: Metadata = {
  alternates: {canonical: siteUrl('/hospital/')}, title: { absolute: '山甲医院 · 医生工具广场 · 山甲实验室' },
  description: '按专科和用途发现医生工具，体验山甲医院 V4 的示例工作流。',
};
export default function HospitalPage() {
  return <>
    <SiteHeader active="hospital" />
    <main id="main" className={styles.market}>
      <nav aria-label="当前位置" className={styles.crumb}><a href={sitePath("/")}>山甲实验室</a><span aria-hidden="true">/</span><span aria-current="page">山甲医院</span></nav>
      <HospitalDirectory/>
      <footer className={styles.projectNote}>
        <p>本页源自 V4 医生端，只开放精选演示。不会收集患者资料，也没有真实身份认证、上传审核或支付。请勿用于临床决策。</p>
        <a href="https://github.com/Vincentlyu28/Pangolin-Hospital/tree/bc1da863592440964d2b7569d8825c1f827e0df8" target="_blank" rel="noopener noreferrer">查看 V4 原项目</a>
      </footer>
    </main>
    <SiteFooter />
  </>;
}
