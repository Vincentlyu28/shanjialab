import {medicines,type Drug,type PharmaLocale} from './pharma-catalog';
import {monographs,type Study} from './pharma-monographs';

export const translate=(l:PharmaLocale)=>(zh:string,en:string)=>l==='zh'?zh:en;
export const forms=(l:PharmaLocale)=>({all:translate(l)('全部','All'),injection:translate(l)('注射液','Injection'),oral:translate(l)('片剂','Tablet')});
export const companies=(l:PharmaLocale)=>({all:translate(l)('全部','All'),novo:translate(l)('诺和诺德','Novo Nordisk'),lilly:translate(l)('礼来','Eli Lilly')});
export function sourceFor(d:Drug,id:string){
 const result=d.sources.find(s=>s.id===id);
 if(!result)throw Error('Missing source: '+d.slug+'/'+id);
 return result;
}
const keywords:Record<string,string>={
 weight:'成人长期体重管理 减重 肥胖 超重 weight management obesity overweight',
 t2d:'成人2型糖尿病 二型糖尿病 血糖控制 type 2 diabetes t2dm',
 osa:'阻塞性睡眠呼吸暂停 osa sleep apnoea apnea',
 cv:'心血管风险降低 cardiovascular risk',mash:'代谢功能障碍相关脂肪性肝炎 MASH'
};
const clean=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[‐‑–—-]/g,'').replace(/\s+/g,'');
export function rank(d:Drug,query:string){
 const q=clean(query);
 if(!q)return 1;
 const names=[d.brand.zh,d.brand.en,d.generic.zh,d.generic.en,d.englishName,...(d.slug==='muyouda'?['Foundayo']:[])].map(clean);
 const full=clean([...names,d.company.zh,d.company.en,d.mechanism.zh,d.mechanism.en,d.form.zh,d.form.en,d.route.zh,d.route.en,forms('zh')[d.routeKey],...d.topics.map(t=>keywords[t]||'')].join('|'));
 if(names.includes(q))return 10-Math.max(0,names.indexOf(q));
 if(names.some(n=>n.startsWith(q)))return 5;
 return query.trim().split(/\s+/).every(w=>full.includes(clean(w)))?1:0;
}
export function drugsFor(q:string,company='all',form='all',topic=''){
 return medicines.filter(d=>(!topic||d.topics.includes(topic))&&(company==='all'||company===d.companyKey)&&(form==='all'||form===d.routeKey)&&rank(d,q)).sort((a,b)=>rank(b,q)-rank(a,q));
}
export type LinkedStudy=Study & {drugs:Drug[]};
const studies=new Map<string,LinkedStudy>();
for(const d of medicines)for(const s of monographs[d.slug].studies){
 const old=studies.get(s.identifier);
 if(old){old.drugs.push(d)}else studies.set(s.identifier,{...s,drugs:[d]});
}
export const trials=[...studies.values()];
export function trialsFor(q:string){
 const term=clean(q.replace(/^https?:\/\/doi.org\//i,''));
 return trials.filter(s=>[s.identifier,s.name,s.doi].some(n=>clean(n).includes(term))||s.drugs.some(d=>rank(d,q)>0));
}
export const approved=(d:Drug,l:PharmaLocale)=>monographs[d.slug].sections.find(s=>s.id==='indications')!.items[0].detail[l];
export const links=(l:PharmaLocale)=>({home:(l==='en'?'/en':'')+'/pharma/',results:(l==='en'?'/en':'')+'/pharma/search/'});
