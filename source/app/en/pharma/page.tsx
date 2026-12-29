import {PharmaEntry} from '@/app/pharma/entry';import {pharmaMetadata,pharmaSchema} from '@/app/pharma/metadata';import {safeJson} from '@/lib/seo-content';
export const metadata=pharmaMetadata('en');
export default function Page(){return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:safeJson(pharmaSchema('en'))}}/><PharmaEntry locale="en" slug=""/></>}
