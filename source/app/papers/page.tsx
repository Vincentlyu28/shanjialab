import {siteUrl} from '@/lib/seo';
import type {Metadata} from 'next';
import {Suspense} from 'react';
import Reader from './reader';
export const metadata: Metadata = { alternates: {canonical: siteUrl('/papers/')}, title: '论文库与研读', description: '浏览已存档的医疗 AI 论文与方法文件，进入原文对照、证据深读和交互图谱。' };
export default function Page(){return <Suspense fallback={<main>正在加载…</main>}><Reader/></Suspense>}
