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
    <img className={styles.art} src={sitePath("/assets/pangolin-hospital-hero.svg")} alt={tr("戴眼镜、用电脑的山甲医生")} width="560" height="260" decoding="async" loading={variant === 'home' ? 'lazy' : 'eager'}/>
    <div className={styles.copy}>
      <Title className={styles.headline}>
        {tr("发现医生创造的")}<span>{tr("好工具")}
          <svg viewBox="0 0 126 12" aria-hidden="true" focusable="false"><path d="M3 9Q55 -1 122 6" stroke="#ffbf37" strokeWidth="5" strokeLinecap="round" fill="none"/></svg>
        </span>
      </Title>
      <p className={styles.subline}>{tr("从值班排班到随访管理，用示例数据体验医生自研工具。")}</p>
      {children}
    </div>
  </div>;
}
