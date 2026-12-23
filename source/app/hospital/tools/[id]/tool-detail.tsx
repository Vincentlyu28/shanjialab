'use client';
import {localizedHref} from '@/lib/language-routes';
import {ExternalLink, FolderCode} from 'lucide-react';
import {useSiteLanguage} from '@/components/site-language';
import {SiteFooter, SiteHeader} from '@/components/site-header';
import {categories,tools} from '../../v4/curated-tools';
import {profiles} from '../../v4/tool-profiles';
import ToolPreview from '../../v4/ToolPreview';
import styles from '../../market.module.css';

// Public first-screen views captured from the makers’ websites.
const homeScreens:Record<string,[number,number]> = {
 "yinyoujinyou": [
  1363,
  936
 ],
 "odontogram": [
  1348,
  926
 ],
 "coronary": [
  1348,
  926
 ],
 "skin": [
  1363,
  936
 ],
 "gaze": [
  1348,
  926
 ],
 "night": [
  1363,
  936
 ],
 "mental": [
  1280,
  800
 ],
 "pressure": [
  1363,
  936
 ],
 "axial": [
  1348,
  926
 ],
 "pedi": [
  1348,
  926
 ],
 "think": [
  1348,
  926
 ]
};
const creatorPublishedScreenshot='https://clinicaltoolkit.ai/tools/mentalstatus';
export default function ToolDetail({id}:{id:string}){
 const tool=tools.find(t=>t.id===id);
 if(!tool)return null;
 const profile=profiles[id as keyof typeof profiles] as {features:string[][];audience:string[];example:string[];boundary?:string[]};
 if(!profile)return null;
 const {locale}=useSiteLanguage();
 const en=locale==='en';
 const L=(zh:string,eng:string)=>en?eng:zh;
 const val=(pair:string[])=>pair[en?1:0];
 const media=homeScreens[id];
 const src=media?'/hospital/media/'+id+'-homepage.webp':null;
 const caption=id==='mental'?L('产品界面 · 作者公开展示','Product interface · Published by its creator'):L('产品官网首页截图','Product homepage screenshot');
 const photoSource=id==='mental'?creatorPublishedScreenshot:tool.url;
 const license=id==='odontogram'?'odontogram-license.txt':id==='pressure'?'pressure-license.txt':null;
 const category=val(categories[tool.kind as keyof typeof categories]);
 const related=tools.filter(t=>t.id!==id&&t.kind===tool.kind).slice(0,3);
 if(related.length<2)related.push(...tools.filter(t=>t.id!==id&&!related.includes(t)).slice(0,3-related.length));
 return <>
  <SiteHeader active="hospital"/>
  <main className={styles.market} id="main">
    <nav aria-label={L('当前位置','Breadcrumb')} className={styles.crumb}>
      <a href={localizedHref("/hospital/",locale)}>{L('山甲医院','Shanjia Hospital')}</a><span aria-hidden="true">/</span>
      <a href={localizedHref("/hospital/#hospital-directory",locale)}>{L('浏览工具','Browse tools')}</a><span aria-hidden="true">/</span>
      <span aria-current="page">{tool.name}</span>
    </nav>
    <header className={styles.profileHero}>
      <p className={styles.curatedKicker}>{category}</p>
      <h1>{tool.id==='yinyoujinyou'?tool.name:val(tool.title)}</h1>
      <p className={styles.detailEnglish}>{tool.id==='yinyoujinyou'?val(tool.title):tool.name}</p>
      <p className={styles.detailDescription}>{val(tool.desc)}</p>
      <div className={styles.detailMeta}><span><small>{L('开发者 / 项目','Maker or project')}</small><strong>{tool.author}</strong>{tool.id!=='yinyoujinyou'?' · '+val(tool.role):''}</span><span><small>{L('专科','Specialty')}</small><strong>{val(tool.specialty)}</strong></span></div>
    </header>
    <div className={styles.profileDetails}>
      <div>
        {media&&src?<figure className={styles.profileFigure}>
          <a className={styles.profileScreenshot} data-interface={id} href={src} target="_blank" rel="noopener noreferrer" aria-label={L('放大查看截图','Open full-size screenshot')}>
            <img src={src} alt={tool.name+' · '+caption} width={media[0]} height={media[1]} decoding="async"/>
          </a>
          <figcaption>{caption} <span aria-hidden="true">·</span> <a href={photoSource} target="_blank" rel="noopener noreferrer">{L('图片来源','Image source')}</a>{license&&<> <span aria-hidden="true">·</span> <a href={'/hospital/media/'+license}>MIT</a></>}{id==='odontogram'&&<> <span aria-hidden="true">·</span> <a href="/hospital/media/odontogram-notices.md">{L('第三方声明','Third-party notices')}</a></>}</figcaption>
        </figure>:<figure className={styles.profileFigure}><ToolPreview tool={tool} en={en}/><figcaption>{L('山甲绘制的功能示意，不是产品截图。','Shanjia workflow illustration, not a product screenshot.')}</figcaption></figure>}
        <section className={styles.profileText} aria-labelledby="tool-capabilities">
          <h2 id="tool-capabilities">{L('这个工具能做什么','What it does')}</h2>
          <ul>{profile.features.map((f:string[])=> <li key={f[0]}>{val(f)}</li>)}</ul>
          <p><strong>{L('适合谁：','Who it’s for: ')}</strong>{val(profile.audience)}</p>
          <p><strong>{L('可以先试：','One way to try it: ')}</strong>{val(profile.example)}</p>
          {profile.boundary&&<p><strong>{L('使用边界：','Limitations: ')}</strong>{val(profile.boundary)}</p>}
        </section>
      </div>
      <aside className={styles.detailFacts} aria-label={L('工具信息','Tool facts')}>
        <h3>{val(tool.access)}</h3>
        <a className={styles.detailOpen} href={tool.url} target="_blank" rel="noopener noreferrer">{L('打开原站','Open original tool')}<ExternalLink size={15} aria-hidden="true"/></a>
        {'source' in tool&&tool.source&&<a className={styles.detailCode} href={tool.source} target="_blank" rel="noopener noreferrer"><FolderCode size={16} aria-hidden="true"/>{L('查看项目源码','View source')}</a>}
        {'changelog' in tool&&tool.changelog&&<a className={styles.detailCode} href={tool.changelog} target="_blank" rel="noopener noreferrer">{L('原站更新日志','Original changelog')}</a>}
        <dl><div><dt>{L('网站','Website')}</dt><dd>{new URL(tool.url).hostname}</dd></div><div><dt>{L('专科','Specialty')}</dt><dd>{val(tool.specialty)}</dd></div><div><dt>{L('类别','Type')}</dt><dd>{category}</dd></div>{'note' in tool&&tool.note&&<div><dt>AI</dt><dd>{val(tool.note)}</dd></div>}<div><dt>{L('测评状态','Evaluation')}</dt><dd>{L('山甲尚未做独立验证','Not independently evaluated by Shanjia')}</dd></div></dl>
        <p className={styles.curatedNote}>{L('本站不运行第三方工具；请勿输入可识别患者的资料。','Shanjia does not run this third-party tool. Do not enter identifiable patient information.')}</p>
      </aside>
    </div>
    <section className={styles.profileRelated} aria-labelledby="related-tools">
      <h2 id="related-tools">{L('继续逛工具','Keep browsing')}</h2>
      <div className={styles.profileRelatedLinks}>{related.map(t=><a key={t.id} href={localizedHref('/hospital/tools/'+t.id+'/',locale)}>{t.name}</a>)}<a href={localizedHref("/hospital/#hospital-directory",locale)}>{L('返回全部工具','Back to all tools')}</a></div>
    </section>
  </main>
  <SiteFooter/>
 </>;
}
