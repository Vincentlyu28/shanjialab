import type { Metadata } from 'next';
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
  title: {default:'山甲实验室', template:'%s · 山甲实验室'},
  description:'山甲实验室提供独立医疗 AI 产品测评、排行榜、企业志与论文研读。',
  icons: { icon: { url: '/shanjialab/assets/pangolin-tab-icon.png', type: 'image/png', sizes: '64x64' }, shortcut: '/shanjialab/assets/pangolin-tab-icon.png' },
};
export default function RootLayout({children}: Readonly<{children:React.ReactNode}>) {
  return <html lang="zh-CN"><body>{children}<ReadingTools/></body></html>;
}
