import type {Metadata} from 'next';
import {languageAlternates} from '@/lib/seo-content';
import {ShanjiaEvaluations} from '@/components/shanjia-results';
export const metadata:Metadata={title:{absolute:'Healthcare AI Evaluations & Rankings | PangolinLab'},description:'Compare clinician-facing and patient-facing AI systems, scores, clinical task performance and public excerpts of responses.',alternates:languageAlternates('/evaluations/','en')};
export default function EnglishEvaluations(){return <ShanjiaEvaluations/>;}
