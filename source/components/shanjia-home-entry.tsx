
import {sitePath} from '@/lib/site-path';
import './shanjia-home-entry.css';
export function ShanjiaHomeEntry(){return <section className="home-shanjia" aria-labelledby="home-shanjia-title"><div><p className="eyebrow">山甲实验室 · 自主测评</p><h2 id="home-shanjia-title">医疗 AI，<br/>看实测表现。</h2><p>2026 年 9 月 · 临床与技术表现</p><a href={sitePath("/evaluations/")} className="primary">进入山甲测评</a></div><div className="home-shanjia-tracks"><a href={sitePath("/evaluations/?side=2C&view=results")}><span>患者端 / 2C</span><strong>19 个模型配置</strong><p>比较分科表现，阅读模型原始回答。</p></a><a href={sitePath("/evaluations/?side=2D&view=results")}><span>医生端 / 2D</span><strong>16 个模型配置</strong><p>综合、临床、技术与门控记录，一起看。</p></a><p>临床 60 分 + 技术 40 分 = 综合 100 分</p></div></section>;}
