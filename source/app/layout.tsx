import type { Metadata } from 'next';
import {SITE_ORIGIN,SITE_DESCRIPTION} from '@/lib/seo';
import './globals.css';
import './ui-polish.css';
import './experience.css';
import './editorial-theme.css';
import './brand-system.css';
import '../components/benchmark-interface.css';
import '../components/benchmark-overview-emergency.css';
import './navigation.css';
import './unified-brand.css';
import {ReadingTools} from '@/components/reading-tools';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {default: '山甲实验室', template:'%s · 山甲实验室'},
  description: SITE_DESCRIPTION,
  verification: { other: { 'baidu-site-verification': 'codeva-MfLisdW1YA' } },
  icons: { icon: { url: '/assets/pangolin-tab-icon.png', type: 'image/png', sizes: '64x64' }, shortcut: '/assets/pangolin-tab-icon.png' },
};
export default function RootLayout({children}: Readonly<{children:React.ReactNode}>) {
  return <html lang="zh-CN"><body>{children}<ReadingTools/></body></html>;
}
