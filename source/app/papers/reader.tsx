'use client';
import {useSearchParams} from 'next/navigation';

import PaperSpace from '@/components/paper-space';
import PaperLibrary from '@/components/paper-library';

export default function PapersPage() {
  const params=Object.fromEntries(useSearchParams().entries());
  return params.paper || params.tab ? <PaperSpace initialPaperId={params.paper} initialTab={params.tab} initialPage={Number(params.page)||1}/> : <PaperLibrary />;
}
