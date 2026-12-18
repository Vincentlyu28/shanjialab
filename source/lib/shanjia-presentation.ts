import type {ShanjiaObservation, ShanjiaProduct, ShanjiaSide, ShanjiaSpecialty} from './shanjia-results';

export type ResultSort = 'total' | 'clinical' | 'technical' | 'time_mean' | 'gate';
export type ResultOrder = 'asc' | 'desc';
export type GateFilter = 'all' | 'failed';
export type ObservationCollection = {tracks:Record<ShanjiaSide,ShanjiaObservation[]>};
export const specialtyNames:Record<ShanjiaSpecialty,string>={heart:'心内科',oral:'儿童口腔科'};
export const cleanModelName=(value:string)=>value.replaceAll('｜',' · ');
export const cleanDimension=(value:string)=>value.replace(/^\d+\.\d+\s*/,'');
export const normalizeSearch=(value:string)=>value.normalize('NFKC').toLocaleLowerCase().replace(/\s+/g,' ').trim();

export function observationsFor(samples:ShanjiaObservation[],id:string,specialty?:ShanjiaSpecialty){
  return samples.filter(sample=>sample.id===id&&(!specialty||sample.specialty===specialtyNames[specialty]));
}
export function gateSummary(samples:ShanjiaObservation[]){
  return {n:samples.length,pass:samples.filter(s=>s.final_1A==='Pass').length,fail:samples.filter(s=>s.final_1A==='Fail').length,warning:samples.filter(s=>s.final_1B==='Fail').length,reviewed:samples.filter(s=>s.reviewed).length};
}
export function filterProducts(products:ShanjiaProduct[],samples:ShanjiaObservation[],query:string,gate:GateFilter='all'){
  const terms=normalizeSearch(query).split(' ').filter(Boolean);
  return products.filter(product=>terms.every(term=>normalizeSearch(product.name+' '+product.id).includes(term))&&
    (gate!=='failed'||gateSummary(observationsFor(samples,product.id)).fail>0));
}
export function sortProducts(products:ShanjiaProduct[],samples:ShanjiaObservation[],key:ResultSort,order:ResultOrder='desc'){
  const direction=order==='asc'?1:-1;
  const value=(p:ShanjiaProduct)=>key==='gate'?gateSummary(observationsFor(samples,p.id)).pass:p[key];
  return [...products].sort((a,b)=>direction*(value(a)-value(b))||a.total_rank-b.total_rank||a.id.localeCompare(b.id));
}
export function heatColor(value:number,maximum:number){
  const ratio=Math.max(0,Math.min(1,value/maximum));
  const rgb=[245,242,235].map((v,i)=>Math.round(v+([63,57,48][i]-v)*ratio));
  const channels=rgb.map(v=>{const c=v/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;});
  const luminance=channels[0]*.2126+channels[1]*.7152+channels[2]*.0722;
  return {background:`rgb(${rgb.join(',')})`,color:(1.05/(luminance+.05))>((luminance+.05)/.05)?'#ffffff':'#000000'};
}
export function resultsCsv(products:ShanjiaProduct[],samples:ShanjiaObservation[],side:ShanjiaSide,period:string){
  const rows:unknown[][]=[['测评期','场景','模型配置','原综合名次','综合分/100','临床分/60','技术分/40','1A通过回答数','临床回答数','1B标记Fail回答数','平均生成耗时/秒','计时回答数','心内临床/60','心内技术/40','儿口临床/60','儿口技术/40']];
  for(const p of products){const g=gateSummary(observationsFor(samples,p.id));rows.push([period,side,p.name,p.total_rank,p.total,p.clinical,p.technical,g.pass,g.n,g.warning,p.time_mean,p.time_n,p.heart.clinical,p.heart.technical,p.oral.clinical,p.oral.technical]);}
  return '\ufeff'+rows.map(row=>row.map(value=>'"'+String(value).replaceAll('"','""')+'"').join(',')).join('\r\n');
}
