import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import FounderProfile from '@/app/about/founder-profile';
import {founderIds,isFounderId,founderRecord,founderPath,founderProfileSchema} from '@/lib/founders';
import {languageAlternates,safeJson} from '@/lib/seo-content';
type Props={params:Promise<{id:string}>};
const locale='en' as const;
export function generateStaticParams(){return founderIds.map(id=>({id}));}
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {id}=await params;if(!isFounderId(id))return {};
 const f=founderRecord(id,locale);
 const title=f.en+' ('+f.zh+') | '+f.role.en;
 return {title:{absolute:title},description:f.bio.summary,alternates:languageAlternates(founderPath(id),locale),openGraph:{type:'profile',title,description:f.bio.summary,images:[{url:'/assets/about/'+id+'.webp',alt:f.zh+' '+f.en}]}};
}
export default async function Page({params}:Props){const {id}=await params;if(!isFounderId(id))notFound();return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJson(founderProfileSchema(id,locale))}}/><FounderProfile id={id} locale={locale}/></>;}
