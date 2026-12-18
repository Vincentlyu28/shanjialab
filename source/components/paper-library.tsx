'use client';
import {sitePath,originalSources} from '@/lib/site-path';


import { useMemo, useState } from 'react';
import { ArrowRight, Download, ExternalLink, Search, X } from 'lucide-react';
import { papers, paperHref, type Paper } from '@/lib/papers';
import { SiteHeader, SiteFooter } from './site-header';
import { PaperAward } from './paper-award';
import './paper-library.css';

type DocumentType = 'all' | 'research' | 'policy';
type LibraryPaper = {
  id: string; title: string; englishTitle: string; source: string; publishedAt: string;
  authors: string[]; tags: string[]; summary: string; doi: string; type: DocumentType;
  coverUrl: string; readHref: string; readExternal: boolean; pdfUrl: string;
  filename?: string; externalSource?: boolean; award?: Paper['award']; readingLabel:string;
};
const collection: LibraryPaper[] = [
  ...papers.map(paper => ({
    id: paper.id, title: paper.title, englishTitle: paper.englishTitle,
    source: paper.journal, publishedAt: paper.publishedAt, authors: paper.authors,
    tags: paper.tags, summary: paper.oneLine, doi: paper.doi, award: paper.award,
    type: paper.documentType === 'policy' ? 'policy' as const : 'research' as const,
    coverUrl: originalSources[paper.id] ? '/assets/pangolin-lab-lockup.png' : paper.coverUrl ?? '/papers/assets/' + encodeURIComponent(paper.id) + '/pages/1.webp',
    readHref: paperHref(paper.id), readExternal: false,
    pdfUrl: paper.originalUrl ?? '/papers/assets/' + encodeURIComponent(paper.id) + '/original.pdf',
    externalSource: !!originalSources[paper.id] || paper.readerMode === 'bilingual-guide',
    readingLabel:originalSources[paper.id]?'山甲精读':paper.readerMode==='bilingual-guide'?'双语解读':paper.readerTranslationMode==='full'?'全文对照':'逐页对照',
    filename: paper.source.filename,
  })),
];
const normalize = (value: string) => value.normalize('NFKC').toLocaleLowerCase().trim();
const dateLabel = (date: string) => date.replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$1.$2.$3').replace(/^(\d{4})-(\d{2})$/, '$1.$2');

function PaperCard({ paper, index }: { paper: LibraryPaper; index: number }) {
  return <article className="pl-paper-card" data-paper-id={paper.id} aria-labelledby={'pl-title-' + paper.id}>
    <a className="pl-cover" href={sitePath(paper.readHref)} target={paper.readExternal ? '_blank' : undefined} rel={paper.readExternal ? 'noreferrer' : undefined} tabIndex={-1} aria-hidden="true">
      <img src={sitePath(paper.coverUrl)} alt="" loading={index < 2 ? 'eager' : 'lazy'} width={150} height={195} />
    </a>
    <div className="pl-paper-body">
      <div className="pl-document-meta"><span>{paper.source}</span><span className="pl-reading-label">{paper.readingLabel}</span><time dateTime={paper.publishedAt}>{dateLabel(paper.publishedAt)}</time></div>
      {paper.award && <PaperAward award={paper.award} />}
      <h3 id={'pl-title-' + paper.id}><a href={sitePath(paper.readHref)} target={paper.readExternal ? '_blank' : undefined} rel={paper.readExternal ? 'noreferrer' : undefined}>{paper.title}</a></h3>
      <p className="pl-english" lang="en">{paper.englishTitle}</p>
      <p className="pl-summary">{paper.summary}</p>
      <div className="pl-card-bottom">
        <div className="pl-tags">{paper.tags.slice(0, 3).map(tag => <span key={tag}>{tag}</span>)}</div>
        <div className="pl-actions">
          <a className="pl-primary" href={sitePath(paper.readHref)} target={paper.readExternal ? '_blank' : undefined} rel={paper.readExternal ? 'noreferrer' : undefined}>阅读论文<ArrowRight size={16} aria-hidden="true" /></a>
          <a className="pl-download" href={sitePath(paper.pdfUrl)} download={paper.externalSource?undefined:paper.filename || true} target={paper.externalSource?'_blank':undefined} rel={paper.externalSource?'noreferrer':undefined} aria-label={(paper.externalSource?'期刊原文：':'下载 PDF：') + paper.title}>{paper.externalSource?<ExternalLink size={16} aria-hidden="true"/>:<Download size={16} aria-hidden="true"/>}{paper.externalSource?'来源':'PDF'}</a>
        </div>
      </div>
    </div>
  </article>;
}

export default function PaperLibrary() {
  const [query, setQuery] = useState('');
  const [documentType, setDocumentType] = useState<DocumentType>('all');
  const [sort, setSort] = useState('recent');
  const filtered = useMemo(() => {
    const terms = normalize(query).split(/\s+/).filter(Boolean);
    return collection.filter(paper => (documentType === 'all' || paper.type === documentType) &&
      terms.every(term => normalize([paper.id, paper.title, paper.englishTitle, paper.source, paper.doi, ...paper.authors, ...paper.tags, paper.summary].join(' ')).includes(term)))
      .sort((a, b) => sort === 'title' ? a.title.localeCompare(b.title, 'zh-CN') : b.publishedAt.localeCompare(a.publishedAt));
  }, [query, documentType, sort]);
  function reset() { setQuery(''); setDocumentType('all'); setSort('recent'); }
  return <><SiteHeader active="papers" /><main id="main" className="paper-library">
    <header className="pl-hero"><p className="pl-eyebrow">SHANJIA LAB / 论文研读</p><h1>论文库</h1><p className="pl-intro">选择一篇论文，开始阅读与研读。</p></header>
    <section className="pl-collection" aria-label="浏览论文">
      <div className="pl-toolbar">
        <div className="pl-search"><Search size={18} aria-hidden="true" /><label className="sr-only" htmlFor="pl-search">搜索论文</label><input id="pl-search" value={query} onChange={e => setQuery(e.target.value)} placeholder="搜索标题、作者或关键词" type="search" />{query && <button type="button" aria-label="清空搜索" onClick={() => setQuery('')}><X size={16} /></button>}</div>
        <div className="pl-selects"><label><span className="sr-only">文献类型</span><select value={documentType} onChange={e => setDocumentType(e.target.value as DocumentType)} aria-label="文献类型"><option value="all">所有文献类型</option><option value="research">研究论文</option><option value="policy">政策与方法</option></select></label><label><span className="sr-only">排序方式</span><select value={sort} onChange={e => setSort(e.target.value)} aria-label="排序方式"><option value="recent">最近发布</option><option value="title">按标题排序</option></select></label></div>
      </div>
      <div className="pl-list-heading"><h2>全部论文</h2><p role="status" aria-live="polite">{filtered.length} 篇</p></div>
      <div className="pl-paper-list">{filtered.map((paper, index) => <PaperCard paper={paper} index={index} key={paper.id} />)}</div>
      {filtered.length === 0 && <div className="pl-empty"><Search size={28} strokeWidth={1.3} aria-hidden="true" /><h2>没有找到匹配的论文</h2><p>试试更短的关键词，或清除筛选。</p><button type="button" onClick={reset}>清除搜索与筛选</button></div>}
    </section>
  </main><SiteFooter /></>;
}
