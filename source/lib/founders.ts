import {aboutCopy} from '@/app/about/copy';
import {SITE_ORIGIN,siteUrl} from './seo';
export type FounderLocale='zh'|'en';
export const founderIds=['vincent-lyu','junjie-pang'] as const;
export type FounderId=typeof founderIds[number];
export const organizationId=SITE_ORIGIN+'/#organization';
const records={
 'vincent-lyu':{
  zh:'吕坤',en:'Vincent Lyu',
  profiles:[{url:'https://x.com/LyuVincent',zh:'X · @LyuVincent',en:'X · @LyuVincent'},{url:'https://www.zhihu.com/people/7e2396a56887c8889d89085b291f2ea8',zh:'知乎',en:'Zhihu'}],
  press:[
   {url:'https://cj.sina.com.cn/articles/view/1678512213/640c105500101b0bu',zh:'《商学院》专访：从医学生到AI创业者',en:'Business School interview: From medical student to AI entrepreneur',date:'2025-09-02'},
   {url:'https://finance.sina.com.cn/stock/med/2026-08-14/doc-ininicvh2460038.shtml',zh:'2026 西普会 AI for Marketing 峰会报道',en:'2026 CPEO AI for Marketing summit coverage',date:'2026-08-14'}],
  topics:{zh:['医疗AI测评','临床场景与患者端研究','医药AI营销'],en:['Healthcare AI evaluation','Clinical and patient-facing applications','AI in pharmaceutical marketing']},
  role:{zh:'山甲实验室创始人',en:'Founder of PangolinLab'},
 },
 'junjie-pang':{
  zh:'庞俊杰',en:'Junjie Pang',
  profiles:[{url:'https://carmin-lab.github.io/',zh:'庞俊杰 · 数字小屋',en:'Junjie Pang · Carmin Lab'}],
  press:[{url:'https://carmin-lab.github.io/blog/lab/',zh:'数字小屋：山甲实验室研究与工程实践',en:'Carmin Lab: PangolinLab research and engineering',date:null}],
  topics:{zh:['医学多模态模型','基础大模型','疾病早期预防与随访管理'],en:['Medical multimodal models','Foundation models','Early prevention and follow-up management']},
  role:{zh:'山甲实验室联合创始人、CTO',en:'Co-founder and CTO of PangolinLab'},
 },
} as const;
export function isFounderId(id:string):id is FounderId{return (founderIds as readonly string[]).includes(id);}
export function founderPath(id:FounderId,locale:FounderLocale='zh'){return (locale==='en'?'/en':'')+'/about/'+id+'/';}
export function founderEntityId(id:FounderId){return siteUrl(founderPath(id))+'#person';}
export function founderRecord(id:FounderId,locale:FounderLocale){
 const bio=aboutCopy[locale].people.find(p=>p.img===id);
 if(!bio)throw Error('Missing published founder biography');
 return {id,...records[id],bio};
}
export function personEntity(id:FounderId,locale:FounderLocale='zh'){
 const f=founderRecord(id,locale);
 return {'@type':'Person','@id':founderEntityId(id),name:locale==='en'?f.en:f.zh,alternateName:locale==='en'?[f.zh]:[f.en],url:siteUrl(founderPath(id,locale)),image:siteUrl('/assets/about/'+id+'.webp'),description:f.bio.summary,jobTitle:f.role[locale],affiliation:{'@id':organizationId},worksFor:{'@id':organizationId},knowsAbout:f.topics[locale],sameAs:f.profiles.map(p=>p.url)};
}
export function founderProfileSchema(id:FounderId,locale:FounderLocale){
 const url=siteUrl(founderPath(id,locale));
 return {'@context':'https://schema.org','@type':'ProfilePage','@id':url+'#profile',url,inLanguage:locale==='en'?'en':'zh-CN',mainEntity:personEntity(id,locale),isPartOf:{'@id':SITE_ORIGIN+'/#website'},about:{'@id':organizationId}};
}
export function founderForAuthor(name:string){return founderIds.find(id=>records[id].zh===name||records[id].en===name);}
export const organizationFounders=founderIds.map(id=>({'@type':'Person','@id':founderEntityId(id),name:records[id].zh,alternateName:records[id].en,url:siteUrl(founderPath(id))}));
