export type GuidePair={id:string;en:string;zh:string;heading?:{en:string;zh:string}};
export type GuidePage={page:number;title:string;englishTitle:string;sourceLabel:string;sourceUrl:string;pairs:GuidePair[]};
export type BilingualGuide={schemaVersion:1;paperId:string;sourceSha256:string;contentHash:string;mode:'bilingual-guide';attribution:string;pages:GuidePage[]};
export function validBilingualGuide(value:unknown,paperId:string,sourceSha256:string,pageCount:number):value is BilingualGuide{
  const doc=value as BilingualGuide,ids=new Set<string>();
  return !!doc&&doc.schemaVersion===1&&doc.paperId===paperId&&doc.sourceSha256===sourceSha256&&/^[a-f0-9]{64}$/.test(doc.contentHash)&&doc.mode==='bilingual-guide'&&Array.isArray(doc.pages)&&doc.pages.length===pageCount&&doc.pages.every((page,index)=>page.page===index+1&&!!page.title?.trim()&&!!page.englishTitle?.trim()&&!!page.sourceLabel?.trim()&&/^https:\/\//.test(page.sourceUrl)&&Array.isArray(page.pairs)&&page.pairs.length>0&&page.pairs.every(pair=>{if(typeof pair.id!=='string'||!/^[a-zA-Z0-9-]+$/.test(pair.id)||ids.has(pair.id)||!pair.en?.trim()||!/[\u3400-\u9fff]/.test(pair.zh))return false;ids.add(pair.id);return true;}));
}
