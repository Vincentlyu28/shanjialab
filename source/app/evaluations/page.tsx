import {siteUrl} from '@/lib/seo';
import type {Metadata} from 'next';
import {ShanjiaEvaluations} from '@/components/shanjia-results';
export const metadata:Metadata={alternates: {canonical: siteUrl('/evaluations/')}, title:'医疗AI第三方测评与排行榜',description:'山甲实验室医疗 AI 实测结果：查看医生端与患者端榜单、专科表现、得分与耗时图表，并阅读 210 条原始模型回答。'};
export default function EvaluationsPage(){return <ShanjiaEvaluations/>;}
