'use client';
import {sitePath} from '@/lib/site-path';

import {SiteHeader,SiteFooter} from '@/components/site-header';
export default function ErrorPage({reset}:{error:Error & {digest?:string};reset:()=>void}){return <><SiteHeader active="none"/><main id="main" className="site-status-page" tabIndex={-1}><p className="eyebrow">山甲实验室</p><h1>页面暂时未能打开</h1><p role="alert">请检查网络连接后重试。也可以返回山甲测评，继续浏览其他资料。</p><div><button className="button button-primary" onClick={reset}>重新加载</button><a className="button" href={sitePath("/evaluations/")}>返回山甲测评</a></div></main><SiteFooter/></>;}
