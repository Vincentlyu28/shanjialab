export type ReaderTable = {layout?:'examples';caption:string;columns:string[];rows:(string|number)[][]};
export type Translation = {id:string;title:string;text:string;table?:ReaderTable;notes?:string[]};
export type ReaderPage = {page:number;title?:string;regions:{id:string;english:string}[];translations?:Translation[]};
export type ReaderDocument = {schemaVersion:number;sha256:string;translationMode?:'full'|'page'|'guide';translationLabel?:string;pages:ReaderPage[]};
export type PdfWord = [text:string,x0:number,y0:number,x1:number,y1:number,line:number];
export type PdfRegion = {id:string;kind:'text'|'figure';rect:[number,number,number,number];text:string;words:PdfWord[];wordIds?:string[];targets:string[];alignment?:'automatic'|'section'|'page'};
export type PdfPage = {schemaVersion:1;sha256:string;page:number;width:number;height:number;regions:PdfRegion[]};
export type ReaderHighlight = {id:string;page:number;side:'original'|'translation';quote:string;sourceIds:string[];wordIds:string[];targetIds:string[];note:string;createdAt:string};
export type PersonalReading = {schemaVersion:1;sha256:string;edits:Record<string,string>;highlights:ReaderHighlight[]};
export const paragraphs = (text:string) => text.split(/\n\n+/).filter(Boolean).flatMap(part=>/参考文献/.test(part.slice(0,50))||/^\d+\.\s*[A-Z]/.test(part)?part.split(/\n(?=\d{1,2}\.\s*[A-Z])/).filter(Boolean):[part]);
export const paragraphId = (partId:string,index:number) => `${partId}-text-${index}`;
export const readingKey = (paperId:string,sha256:string) => `pangolin-paper-reading:${paperId}:${sha256}`;
export const emptyReading = (sha256:string):PersonalReading => ({schemaVersion:1,sha256,edits:{},highlights:[]});
export const cleanText = (text:string) => text.replace(/[\uFFFE\u0002]/g,'').replace(/\u00ad/g,'');
export const searchText = (text:string) => cleanText(text).normalize('NFKC').replace(/\s+/g,' ').trim().toLocaleLowerCase();

export async function reviewedReaderJson(response:Response,expectedHash:string):Promise<unknown>{
  if(!response.ok)throw new Error('Reading content could not be loaded');
  const bytes=await response.arrayBuffer(),digest=await crypto.subtle.digest('SHA-256',bytes);
  const actual=Array.from(new Uint8Array(digest),value=>value.toString(16).padStart(2,'0')).join('');
  if(actual!==expectedHash)throw new Error('Reading content version mismatch');
  return JSON.parse(new TextDecoder().decode(bytes));
}

export function validPdfPage(value:unknown,sha256:string,page:number):value is PdfPage {
  const data=value as PdfPage;
  return !!data&&data.schemaVersion===1&&data.sha256===sha256&&data.page===page&&Number.isFinite(data.width)&&data.width>0&&Number.isFinite(data.height)&&data.height>0&&Array.isArray(data.regions)&&data.regions.every(r=>
    typeof r.id==='string'&&(r.kind==='text'||r.kind==='figure')&&typeof r.text==='string'&&Array.isArray(r.targets)&&r.targets.every(t=>typeof t==='string')&&Array.isArray(r.rect)&&r.rect.length===4&&r.rect.every(Number.isFinite)&&r.rect[2]>=r.rect[0]&&r.rect[3]>=r.rect[1]&&Array.isArray(r.words)&&r.words.every(w=>w.length===6&&typeof w[0]==='string'&&w.slice(1).every(Number.isFinite))&&(!r.wordIds||Array.isArray(r.wordIds)&&r.wordIds.length===r.words.length&&r.wordIds.every(id=>typeof id==='string')));
}

export function parseReading(raw:string|null,sha256:string):PersonalReading {
  if(!raw)return emptyReading(sha256);
  const value=JSON.parse(raw) as PersonalReading;
  if(value?.schemaVersion!==1||value.sha256!==sha256||!value.edits||typeof value.edits!=='object'||Array.isArray(value.edits)||!Array.isArray(value.highlights))throw new Error('本机阅读记录无法读取，原记录已保留。');
  if(Object.entries(value.edits).some(([key,text])=>typeof key!=='string'||typeof text!=='string'||text.length>100000))throw new Error('校订记录格式无效。');
  if(value.highlights.length>2000||value.highlights.some(h=>typeof h.id!=='string'||!Number.isInteger(h.page)||h.page<1||!['original','translation'].includes(h.side)||typeof h.quote!=='string'||h.quote.length>20000||typeof h.note!=='string'||h.note.length>20000||![h.sourceIds,h.wordIds,h.targetIds].every(ids=>Array.isArray(ids)&&ids.every(id=>typeof id==='string'))||typeof h.createdAt!=='string'))throw new Error('标注记录格式无效。');
  return value;
}

export function translationTargets(page:ReaderPage):Map<string,string> {
  const result=new Map<string,string>();
  for(const part of page.translations??[]){
    if(part.title&&!/^(左栏|右栏|正文|全文|全文区域)$/.test(part.title))result.set(part.id+'-title',part.title);
    paragraphs(part.text).forEach((text,i)=>result.set(paragraphId(part.id,i),text));
    if(part.table){result.set(part.id+'-table',part.table.caption);part.table.rows.forEach((row,i)=>result.set(part.id+'-row-'+i,row.join(' · ')));}
  }
  return result;
}

export function linkedSources(page:PdfPage|null,targetIds:string[]):PdfRegion[] {
  return page?.regions.filter(region=>region.targets.some(id=>targetIds.includes(id)))??[];
}

export function highlightSources(page:PdfPage|null,highlight:Pick<ReaderHighlight,'wordIds'|'sourceIds'>):string[]{
  const words=new Set(highlight.wordIds);
  return page?.regions.filter(region=>words.size?region.words.some((_,index)=>words.has(region.wordIds?.[index]??region.id+':'+index)):highlight.sourceIds.includes(region.id)||region.wordIds?.some(id=>highlight.sourceIds.some(source=>id.startsWith(source+':')))).map(region=>region.id)??[];
}

export function scrollRatio(position:number,sourceRange:number,targetRange:number):number {
  if(sourceRange<=0||targetRange<=0)return 0;
  return Math.max(0,Math.min(1,position/sourceRange))*targetRange;
}
