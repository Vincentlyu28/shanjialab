import { languageAlternates } from '@/lib/seo-content';
import { Doctors } from './doctors';
export const metadata = {
  title: '山甲医生 · 医生共创社区',
  description: '从说说、视频到实用工具，了解山甲医生共创方式、作品准备和隐私要求。',
  alternates: languageAlternates('/doctors/'),
};
export default function Page() {
  return <Doctors locale="zh" />;
}
