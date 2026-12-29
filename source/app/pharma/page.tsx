import {PharmaEntry} from './entry';import {pharmaMetadata,pharmaSchema} from './metadata';import {safeJson} from '@/lib/seo-content';
export const metadata=pharmaMetadata('zh');
export default function Page(){return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJson(pharmaSchema('zh'))}}/><PharmaEntry locale="zh" slug=""/></>}
