import {notFound} from 'next/navigation';
import {PharmaEntry} from '@/app/pharma/entry';
import {pharmaMetadata,pharmaSchema} from '@/app/pharma/metadata';
import {pharmaSlugs} from '@/app/pharma/public-routes';
import {safeJson} from '@/lib/seo-content';
export const dynamicParams=false;
export function generateStaticParams(){return pharmaSlugs.map(slug=>({slug}))}
type Props={params:Promise<{slug:string}>};
export async function generateMetadata({params}:Props){const {slug}=await params;if(!pharmaSlugs.includes(slug))notFound();return pharmaMetadata('zh',slug)}
export default async function Page({params}:Props){const {slug}=await params;if(!pharmaSlugs.includes(slug))notFound();const schema=pharmaSchema('zh',slug);return <>{schema&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJson(schema)}}/>}<PharmaEntry locale="zh" slug={slug}/></>}
