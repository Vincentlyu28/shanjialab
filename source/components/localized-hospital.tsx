'use client';


import {useSiteLanguage} from '@/components/site-language';
import {sitePath} from '@/lib/site-path';

import { SiteFooter, SiteHeader } from '@/components/site-header';
import HospitalDirectory from '@/app/hospital/hospital-directory';
import styles from '@/app/hospital/market.module.css';

export default function HospitalPage() {
  const {locale,tr}=useSiteLanguage();

  return <>
    <SiteHeader active="hospital" />
    <main id="main" className={styles.market}>
      <nav aria-label={tr("当前位置")} className={styles.crumb}><a href={sitePath("/")}>{tr("山甲实验室")}</a><span aria-hidden="true">/</span><span aria-current="page">{tr("山甲医院")}</span></nav>
      <HospitalDirectory/>
      <footer className={styles.projectNote}>
        <p>{tr("本页源自 V4 医生端，只开放精选演示。不会收集患者资料，也没有真实身份认证、上传审核或支付。请勿用于临床决策。")}</p>
        <a href="https://github.com/Vincentlyu28/Pangolin-Hospital/tree/bc1da863592440964d2b7569d8825c1f827e0df8" target="_blank" rel="noopener noreferrer">{tr("查看 V4 原项目")}</a>
      </footer>
    </main>
    <SiteFooter />
  </>;
}
