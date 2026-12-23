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
import './site-language.css';
import {SiteLanguageProvider} from '@/components/site-language';
import {ReadingTools} from '@/components/reading-tools';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {default: '山甲实验室', template:'%s · 山甲实验室'},
  description: SITE_DESCRIPTION,
  verification: { other: { 'baidu-site-verification': 'codeva-MfLisdW1YA' } },
  icons: {
    icon: [
      { url: '/favicon.ico', type: 'image/x-icon', sizes: '16x16 24x24 32x32 48x48 64x64' },
      { url: '/favicon-96.png', type: 'image/png', sizes: '96x96' },
    ],
    shortcut: '/favicon.ico',
  },
};
export default function RootLayout({children}: Readonly<{children:React.ReactNode}>) {
  return <html lang="zh-CN" suppressHydrationWarning><body><SiteLanguageProvider>{children}<ReadingTools/></SiteLanguageProvider></body></html>;
}
