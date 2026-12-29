import { languageAlternates } from '@/lib/seo-content';
import { Doctors } from '@/app/doctors/doctors';
export const metadata = {
  title: { absolute: 'Clinician Community | PangolinLab' },
  description: 'Explore the clinician community and learn how to prepare posts, videos and tools for review.',
  alternates: languageAlternates('/doctors/', 'en'),
};
export default function Page() {
  return <Doctors locale="en" />;
}
