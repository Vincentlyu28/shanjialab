'use client';

import {useSiteLanguage} from '@/components/site-language';
import {sitePath} from '@/lib/site-path';
import type { ReactNode } from 'react';
import styles from './hospital-banner.module.css';

type BannerProps = { children: ReactNode; variant: 'home' | 'market' };
export function HospitalBanner({ children, variant }: BannerProps) {
  const {locale,tr}=useSiteLanguage();

  const Title = variant === 'market' ? 'h1' : 'h3';
  return <div className={styles.banner} data-variant={variant}>
    <img className={styles.art} src={sitePath("/assets/hospital-doctors-editorial.webp")} alt={locale === "en" ? "Five clinicians walking together through a sunlit hospital corridor" : "五位身着刷手服的医生并肩走在阳光明亮的医院走廊"} width="1774" height="887" decoding="async" loading={variant === 'home' ? 'lazy' : 'eager'}/>
    <div className={styles.copy}>
      <Title className={styles.headline}>
        {tr("发现医生创造的")}<span>{tr("好工具")}</span>
      </Title>
      <p className={styles.subline}>{tr("从值班排班到随访管理，用示例数据体验医生自研工具。")}</p>
      {children}
    </div>
  </div>;
}
