
import {useSiteLanguage} from '@/components/site-language';
import {sitePath} from '@/lib/site-path';
import React, { useState } from "react";
import {
  BookOpen,
  ChartNoAxesCombined,
  Layers,
  NotebookPen,
  ExternalLink,
  History,
} from "lucide-react";

// The states are from the submitted screenshot. Link only to known destinations.
export const features = [
  [
    "分析与作图",
    "已开放",
    ChartNoAxesCombined,
    "自定义科研图表的配色与细节。",
  ],
  [
    "文献与证据",
    "体验版",
    BookOpen,
    "跨学科检索关键论文，整理引用和支撑研究结论的证据。",
  ],
  [
    "图稿与汇报",
    "新开放",
    Layers,
    "把分散的图稿放进同一画布，完成多面板排版，用于论文和汇报。",
  ],
  [
    "写作与润色",
    "规划中",
    NotebookPen,
    "面向研究写作与表达优化。截图中提供能力预览，尚未标为已开放。",
  ],
];
export default function ResearchShowcase({ tool, visit }) {
  const {locale,tr}=useSiteLanguage();

  const [choice, select] = useState(0);
  return (
    <section className="reference">
      <div className="researchHero">
        <div>
          <small>RESEARCH COMPANION</small>
          <h3>{tr("你的下一个科研搭子")}</h3>
          <p>{tr("数据分析 · 文献检索 · 科研多图排版")}</p>
        </div>
        <div className="miniFigures" aria-hidden="true">
          <div>
            <ChartNoAxesCombined />
          </div>
          <div>
            <BookOpen />
          </div>
          <div>
            <Layers />
          </div>
        </div>
      </div>
      <div className="featureGrid">
        {features.map(([name, status, Icon], i) => (
          <button
            key={name}
            aria-pressed={choice === i}
            onClick={() => select(i)}
          >
            <Icon size={18} />
            <b>{name}</b>
            <small>{status}</small>
          </button>
        ))}
      </div>
      <p className="featureNote" aria-live="polite">
        {features[choice][3]}
      </p>
      <div className="byline">
        <span className="initial">R</span>
        <div>
          <b>{tr("项目原型收录示例")}</b>
          <small>{tr("妇产科 · 科研教学")}</small>
        </div>
      </div>
      <div className="refButtons">
        <a
          className="primary"
          href={sitePath(tool.homepage)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={visit}
        >
          {tr("前往应有晋有")}
          <ExternalLink size={16} />
        </a>
        <a
          className="blue"
          href={sitePath(tool.url)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={visit}
        >
          <History size={16} />
          {tr("更新日志")}
        </a>
      </div>
      <small>
        {tr("此处仅展示作品简介，不运行第三方服务。功能与开放状态以原站为准。")}
      </small>
    </section>
  );
}
