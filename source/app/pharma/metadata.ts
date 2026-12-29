import type {Metadata} from 'next';
import {languageAlternates,safeJson} from '@/lib/seo-content';
import {siteUrl,SITE_ORIGIN} from '@/lib/seo';
import {drugBySlug,type PharmaLocale} from '@/lib/pharma-catalog';
import {pharmaPublicPaths} from './public-routes';
const zhNames:Record<string,string>={'':'山甲医药','drugs':'药品目录','studies':'临床研究','evaluations':'医药测评','compare':'药品对比','versions':'版本记录','search':'资料检索'};
const enNames:Record<string,string>={'':'Pangolin Pharma','drugs':'Medicines','studies':'Clinical Studies','evaluations':'Drug AI Evaluations','compare':'Compare Medicines','versions':'Label Updates','search':'Search'};
export function pharmaMetadata(locale:PharmaLocale,slug=''):Metadata{
 const d=drugBySlug(slug),zh=locale==='zh',base=zh?'山甲医药 · 山甲实验室':'Pangolin Pharma | PangolinLab';
 const title=d?d.brand[locale]+'（'+d.generic[locale]+'） · '+base:slug?(zh?zhNames[slug]:enNames[slug])+' · '+base:base;
 const desc=d?(zh?d.brand.zh+' '+d.generic.zh+'的中国说明书资料、'+d.labelState.zh+'、药品成份、适应症、规格、不良反应、药理毒理与相关临床研究。':'Chinese label facts, strengths, indications, dosing, safety, pharmacology and clinical studies for '+d.brand.en+' ('+d.generic.en+'). ' + d.labelState.en) : zh?'山甲实验室独立医药知识库：查询药品说明书、临床研究、AI医药评测与药品对比；按中国说明书版本核对，保留来源与证据边界。':'PangolinLab independent medicine knowledge library: Chinese prescribing information, clinical evidence, AI evaluations and medicine comparisons, with source versions and evidence boundaries.';
 const path='/pharma/'+(slug?slug+'/':'');
 return {title:{absolute:title},description:desc,alternates:languageAlternates(path,locale),...(slug==='search'?{robots:{index:false,follow:true}}:{}),openGraph:{type:'website',siteName:'PangolinLab',title,description:desc,url:siteUrl((zh?'':'/en')+path),locale:zh?'zh_CN':'en_US'}};
}
export function pharmaSchema(locale:PharmaLocale,slug=''){
 const d=drugBySlug(slug),prefix=locale==='en'?'/en':'',path='/pharma/'+(slug?slug+'/':''),url=siteUrl(prefix+path);
 if(slug==='search')return null;
 const base={'@context':'https://schema.org','@type':slug===''||slug==='drugs'?'CollectionPage':'WebPage','@id':url+'#webpage',url,name:pharmaMetadata(locale,slug).title,description:pharmaMetadata(locale,slug).description,inLanguage:locale==='en'?'en':'zh-CN',isPartOf:{'@id':SITE_ORIGIN+'/#website'},publisher:{'@id':SITE_ORIGIN+'/#organization'}};
 const name=d?d.brand[locale]+' '+d.generic[locale]:(locale==='zh'?zhNames[slug]:enNames[slug]);
 // Descriptive web metadata only, not drug recommendation or product offer.
 return {...base,name,...(!slug?{mainEntity:{'@type':'ItemList',itemListElement:pharmaPublicPaths.filter(p=>p!==path).map((p,i)=>({'@type':'ListItem',position:i+1,url:siteUrl(prefix+p)}))}}:{})};
}
