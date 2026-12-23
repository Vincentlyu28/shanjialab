import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {languageAlternates} from '@/lib/seo-content';
import {tools} from '@/app/hospital/v4/curated-tools';
import ToolDetail from '@/app/hospital/tools/[id]/tool-detail';
type Props={params:Promise<{id:string}>};
export function generateStaticParams(){return tools.map(t=>({id:t.id}));}
export async function generateMetadata({params}:Props):Promise<Metadata>{const {id}=await params;const t=tools.find(t=>t.id===id);if(!t)return {};
 return {title:{absolute:t.name+' | Clinical Tools | PangolinLab'},description:t.desc[1],alternates:languageAlternates('/hospital/tools/'+t.id+'/','en')};}
export default async function EnglishTool({params}:Props){const {id}=await params;if(!tools.some(t=>t.id===id))notFound();return <ToolDetail id={id}/>;}
