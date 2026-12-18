
import {sitePath} from '@/lib/site-path';
import {SiteHeader,SiteFooter} from '@/components/site-header';
export default function NotFound(){return <><SiteHeader active="none"/><main id="main" className="site-status-page" tabIndex={-1}><p className="eyebrow">山甲实验室 · 404</p><h1>这份资料暂时找不到</h1><p>链接可能已更改。返回山甲测评，按名称或研究主题继续查找。</p><div><a className="button button-primary" href={sitePath("/evaluations/")}>浏览山甲测评</a></div></main><SiteFooter/></>;}
