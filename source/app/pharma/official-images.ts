// Official manufacturer-published media; no implied endorsement or Chinese packaging equivalence.
export const pharmaImages = {
 wegovy: {src:'/assets/pharma/wegovy-official.webp',source:'https://www.novonordisk.com/news-and-media/wegovy-media-kit.html',zh:'诺和诺德官方媒体图 · 国际版注射笔',en:'Novo Nordisk media kit · international pens'},
 mounjaro: {src:'/assets/pharma/mounjaro-official-cn.webp',source:'https://www.lilly.com.cn/medicines/current-medicines',zh:'礼来中国官网 · 官方产品标识',en:'Lilly China · official product mark'},
 muyouda: {src:'/assets/pharma/muyouda-official-us.webp',source:'https://www.lilly.com/news/media/foundayo',zh:'礼来官方媒体图 · 美国 Foundayo 包装',en:'Lilly media kit · US Foundayo packaging'}
} as const;
export function pharmaImage(slug:string){return pharmaImages[slug as keyof typeof pharmaImages]}
export const companyImages={
 novo:{src:'/assets/pharma/novo-company-logo.png',source:'https://www.novonordisk.com/news-and-media/latest-news/lasting-health-starts-now.html',zh:'诺和诺德官方标识（2026 新版）',en:'Novo official corporate logo (2026)'},
 lilly:{src:'/assets/pharma/lilly-company-logo.svg',source:'https://www.lilly.com.cn/',zh:'礼来中国官方企业标识',en:'Lilly China official corporate logo'}
} as const;
export const companyImage=(key:string)=>companyImages[key as keyof typeof companyImages];
