'use client';
import {localizedHref} from '@/lib/language-routes';
import {useSiteLanguage} from '@/components/site-language';
import {sitePath} from '@/lib/site-path';


import {blogDate,blogHref,blogPosts,topReadBlogPosts} from '@/lib/blog';
import {BlogViewBadge} from './blog-view-badge';
import {useBlogViews} from './blog-views';
import {useEffect} from 'react';
import './home-page.css';
import {HospitalBanner} from './hospital-banner';
import {PatientChartEnglishKey} from './patient-chart-english-key';
import './home-editorial.css';

const chartSrc='/assets/home-patient-eval-original.png';
export function ResearchHome(){
  const {locale,tr}=useSiteLanguage();
  const counts=useBlogViews();
  const featuredBlogPosts=topReadBlogPosts(blogPosts,counts);
  useEffect(()=>{document.title=locale==='en'?'PangolinLab | Independent Healthcare AI Evaluation & Research':'山甲实验室｜独立医疗 AI 测评与研究';},[locale]);

  return <div className="research-home pl-editorial-home">
    <div className="white-home-stage">
      <section className="white-home-intro" aria-labelledby="home-title">
        <h1 id="home-title" className="white-home-motto"><span className="white-home-motto-mark">{locale==='en'?'PangolinLab:':'穿三甲：'}</span><span className="white-home-motto-line">{locale==='en'?'Break down barriers, discover pathways between AI and healthcare.':'打破壁垒，探寻 AI 和医疗的通路。'}</span></h1>
        <a className="white-home-action" href={localizedHref("/evaluations/",locale)}>{tr("查看山甲测评")}</a>
      </section>
      <figure className="white-home-photo pl-hero-photo">
        <img src={sitePath("/assets/fuji-kumiko-shimizu.jpg")} alt={tr("樱花掩映下的富士山雪峰")} width="2048" height="1365" fetchPriority="high" decoding="async"/>
        <figcaption><span>{tr("富士山")}</span><a href="https://unsplash.com/@shimikumi32" target="_blank" rel="noopener noreferrer">@Kumiko SHIMIZU</a></figcaption>
      </figure>
    </div>

    <section className="pl-home-section pl-home-eval pl-patient-eval" aria-labelledby="home-shanjia-title">
      <div className="pl-home-heading"><div><h2 id="home-shanjia-title">{tr("医疗 AI 实测")}</h2><p>{tr("患者端测评得分 · 通用与垂直产品对照")}</p></div><a className="pl-home-link" href={localizedHref("/evaluations/",locale)}>{tr("浏览山甲测评档案")}</a></div>
      <figure className="pl-patient-chart">
        <a href={sitePath(chartSrc)} target="_blank" rel="noopener noreferrer" aria-label={tr("打开患者端测评得分原图（新标签页）")}>
          <img src={sitePath(chartSrc)} width="2048" height="704" loading="lazy" decoding="async" alt={tr("山甲实验室患者端测评得分。对照通用与垂直产品及不同使用入口；图内标明每项得分。")}/>
        </a>
        <figcaption><span>{tr("山甲实验室 · 患者端测评")}</span><a className="pl-home-link" href={sitePath(chartSrc)} target="_blank" rel="noopener noreferrer">{tr("查看原图")}</a></figcaption>
      </figure>
      {locale==='en'&&<PatientChartEnglishKey/>}
    </section>

    <section className="pl-home-section pl-home-hospital" aria-labelledby="home-hospital-title">
      <div className="pl-home-heading"><h2 id="home-hospital-title">{tr("山甲医院")}</h2></div>
      <HospitalBanner variant="home"><a className="pl-home-hospital-action" href={localizedHref("/hospital/",locale)}>{tr("进入工具广场")}</a></HospitalBanner>
    </section>

    {featuredBlogPosts.length>0&&<section className="pl-home-section pl-home-posts" aria-labelledby="home-blog-title">
      <div className="pl-home-heading"><h2 id="home-blog-title">{tr("博客精选")}</h2><a className="pl-home-link" href={localizedHref("/blog/",locale)}>{tr("全部博客")}</a></div>
      <div className="pl-post-grid">
        {featuredBlogPosts.map(post=><article className="pl-home-post" key={post.slug}>
          <a href={localizedHref(blogHref(post.slug),locale)}>
            <div className="pl-post-cover"><img src={sitePath(post.cover)} alt={locale==='en'?`Cover illustration for ${tr(post.title)}`:`${tr(post.title)}的封面插图`} width={post.coverWidth} height={post.coverHeight} loading="lazy" decoding="async"/></div>
            <div className="pl-post-copy"><div className="pl-post-meta"><span>{tr(post.series)}</span><time dateTime={post.publishedAt}>{locale==='en'?new Intl.DateTimeFormat('en-US',{dateStyle:'long',timeZone:'UTC'}).format(new Date(post.publishedAt)):blogDate(post.publishedAt)}</time><BlogViewBadge total={counts?counts[post.slug]||0:null} locale={locale}/></div><h3>{tr(post.title)}</h3><p>{tr(post.excerpt)}</p></div>
          </a>
        </article>)}
      </div>
    </section>}

  </div>;
}
