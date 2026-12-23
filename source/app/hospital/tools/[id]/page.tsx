import {languageAlternates} from '@/lib/seo-content';
import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {siteUrl} from '@/lib/seo';
import {tools} from '../../v4/curated-tools';
import ToolDetail from './tool-detail';

type Props={params:Promise<{id:string}>};
export function generateStaticParams(){return tools.map(t=>({id:t.id}));}
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {id}=await params;
 const t=tools.find(x=>x.id===id);
 if(!t)return {};
 return {title:{absolute:t.name+' · 山甲医院 · 山甲实验室'},description:t.desc[0],alternates:languageAlternates('/hospital/tools/'+id+'/')};
}
export default async function HospitalToolPage({params}:Props){
 const {id}=await params;
 if(!tools.some(t=>t.id===id))notFound();
 return <ToolDetail id={id}/>;
}
