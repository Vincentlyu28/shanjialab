import collection from '../data/papers.json' with {type:'json'};
import healthbench from '../data/paper-studies/healthbench-professional.json' with {type:'json'};
import kurate from '../data/paper-studies/kurate-2610-07306.json' with {type:'json'};
import meddistract from '../data/paper-studies/meddistract-2610-08585.json' with {type:'json'};
import meddistractqa from '../data/paper-studies/meddistractqa-2504-01201.json' with {type:'json'};
import agentbench from '../data/paper-studies/agentbench-2308-03688.json' with {type:'json'};
import rarePhenix from '../data/paper-studies/rare-phenix-2026.json' with {type:'json'};
import openEvidenceUse from '../data/paper-studies/openevidence-clinician-use-2026.json' with {type:'json'};
import checklist from '../data/paper-studies/checklist-2005-04118.json' with {type:'json'};
import patientAgentBench from '../data/paper-studies/patientagentbench-2607-25485.json' with {type:'json'};
import code4detail from '../data/paper-studies/code4detail-tot-icd-2026.json' with {type:'json'};
import ddiUncertainty from '../data/paper-studies/ddi-uncertainty-2026.json' with {type:'json'};

export type PaperEvidence = { id:string; title:string; text:string; pages:number[]; kind:'finding'|'method'|'limitation'; sourceUrl?:string; sourceLabel?:string };
export type Comparison = { id:string; label:string; estimate:number; low:number; high:number; pvalue:string; detail:string; pages:number[] };
export type PaperStudy = { id:string; title:string; season:string; enrolled:number; analyzed:number; enrolledNote?:string; risk:string; window:string; windowDays:number; comparisons:Comparison[]; notes:string[] };
export type GraphNode = { id:string; label:string; category:'paper'|'method'|'dimension'|'benchmark'; description:string; evidenceIds:string[]; benchmarkId?:string };
export type GraphEdge = { id:string; from:string; to:string; label:string; kind:'reported'|'curated'; reason:string; evidenceIds:string[] };
export type AgentEvaluation = { steps:{title:string;text:string}[]; environments:{code:string;name:string;testCount:number;observation:string;gt:string;metric:string}[]; example:{title:string;note:string;pages:number[];turns:{action:string;feedback:string}[];check:string} };
export type PaperReaderSourceLink = {
  label: string;
  url: string;
  kind: 'article' | 'pdf';
  expiry?: { at: number; label: string; url: string };
};

export type Paper = { id:string; title:string; englishTitle:string; doi:string; journal:string; publishedAt:string; publicationNote:string; authors:string[]; documentType?:'policy'|'benchmark'|'research'; researchLabel?:string; award?:{label:string;name:string;organization:string;url:string;sourceLabel:string}; readerMode?:'bilingual-guide'; readerSourceLinks?:PaperReaderSourceLink[]; readerFirstPageLabel?:string; originalUrl?:string; coverUrl?:string; resultTable?:{caption:string;columns:string[];rows:(string|number)[][];note:string};benchmarkId?:string; readerTranslationMode?:'guide'|'page'|'full'; readerReview?:{status:'ready';sourceSha256:string;contentSha256:string;translationMode:'guide'|'page'|'full';reviewedAt:string;previousGuideContentHash?:string;referenceHandling:'translated-titles'|'original-bibliography'|'not-republished';restriction?:{reason:string;sourceUrl:string}}; agentEvaluation?:AgentEvaluation; oneLine:string; question:string; clinicalTask:string; model:string; population:string; design:string; outcome:string; tags:string[]; summary:string[]; evidence:PaperEvidence[]; studies:PaperStudy[]; limitations:string[]; practice?:{prompt:string;criteria:string[]}; sourceNotice?:string; framework?:{stages:{title:string;text:string;pages:number[]}[]}; sources:{id:string;title:string;type:string;url?:string;note?:string;citation?:string}[]; source:{filename:string;sha256:string;pageCount:number;verifiedAt:string}; graph:{nodes:GraphNode[];edges:GraphEdge[]} };
export const papers = [...collection.papers, healthbench, kurate, meddistract, meddistractqa, agentbench, rarePhenix, openEvidenceUse, checklist, patientAgentBench, code4detail, ddiUncertainty] as Paper[];
export const findPaper = (id:string) => papers.find(paper=>paper.id===id);
export const paperNoteId = (id:string) => 'paper-'+id;
export const paperHref = (id:string,tab='read') => '/papers/?paper='+encodeURIComponent(id)+'&tab='+encodeURIComponent(tab);
export const pageLabel = (pages:number[]) => 'PDF p. '+pages.join('、');
export const noteTemplate = (paper:Paper) => `# ${paper.title}\n\n${paper.doi?'DOI: '+paper.doi:'来源：'+paper.journal+' · '+paper.publishedAt}\n\n## 研究问题与方法\n\n## 关键证据（注明 PDF 页码）\n\n## 我如何理解统计单位、对照和不确定性\n\n## 与 Bench 的联系（方法启发 / 已有证据）\n\n## 可尝试的评测任务\n\n## 待验证的假设与疑问\n`;
export function paperMarkdown(paper:Paper) {
  const details=paper.agentEvaluation?`## Agent 测评的完整流程\n\n${paper.agentEvaluation.steps.map((step,i)=>`${i+1}. **${step.title}**：${step.text}`).join('\n\n')}\n\n## 八类环境与验收依据\n\n| 环境 | 测试任务数 | 可见反馈 | GT / 验收条件 | 主指标 |\n| --- | ---: | --- | --- | --- |\n${paper.agentEvaluation.environments.map(e=>`| ${e.code} · ${e.name} | ${e.testCount} | ${e.observation} | ${e.gt} | ${e.metric} |`).join('\n')}\n\n## ${paper.agentEvaluation.example.title}\n\n${paper.agentEvaluation.example.note}\n\n${paper.agentEvaluation.example.turns.map((turn,i)=>`${i+1}. 动作：\`${turn.action}\`；反馈：${turn.feedback}`).join('\n\n')}\n\n${paper.agentEvaluation.example.check}\n\n来源：${pageLabel(paper.agentEvaluation.example.pages)}。`:paper.framework?`## 分阶段试点\n\n${paper.framework.stages.map(stage=>`### ${stage.title}\n\n${stage.text}\n\n来源：${pageLabel(stage.pages)}。`).join('\n\n')}`:paper.studies.length?`## ${paper.studies.length} 项试验\n\n${paper.studies.map(study=>`### ${study.title}\n\n流感季 ${study.season}；分析样本 ${study.analyzed}；${study.risk}；${study.window}\n${study.enrolledNote?'校勘：'+study.enrolledNote+'\n':''}\n${study.comparisons.map(c=>`- ${c.label}：+${c.estimate} 个百分点，95% CI ${c.low}–${c.high}；P${c.pvalue.startsWith('<')?'':'='}${c.pvalue}（${pageLabel(c.pages)}）。${c.detail}`).join('\n')}`).join('\n\n')}`:'';
  return `# ${paper.title}\n\n${paper.englishTitle}\n\n${paper.journal} · ${paper.publishedAt}\n${paper.doi?'DOI: https://doi.org/'+paper.doi:(paper.documentType==='policy'?'文件类型：政策与评测方法文件；原文件未提供 DOI。':'原文件未提供或未核实 DOI。')}\n${paper.publicationNote}\n${paper.award?`获奖：${paper.award.label}\n官方记录：${paper.award.url}\n`:''}\n## 阅读导引\n\n${paper.summary.map(text=>'- '+text).join('\n')}\n\n${paper.resultTable?`## ${paper.resultTable.caption}\n\n| ${paper.resultTable.columns.join(' | ')} |\n| ${paper.resultTable.columns.map(()=>'---').join(' | ')} |\n${paper.resultTable.rows.map(row=>'| '+row.join(' | ')+' |').join('\n')}\n\n${paper.resultTable.note}\n\n`:''}${details}\n\n## 证据卡\n\n${paper.evidence.map(e=>`### ${e.title}\n\n${e.text}\n\n来源：${paper.source.filename}，${e.sourceLabel??pageLabel(e.pages)}。${e.sourceUrl?'\n'+e.sourceUrl:''}`).join('\n\n')}\n\n## 解释边界\n\n${paper.limitations.map(text=>'- '+text).join('\n')}\n\n${paper.practice?`## 山甲评测启发（未验证）\n\n${paper.practice.prompt}\n\n${paper.practice.criteria.map(text=>'- '+text).join('\n')}\n\n`:''}## 来源记录\n\nPDF SHA-256: ${paper.source.sha256}\n核对日期：${paper.source.verifiedAt}\n${paper.sources.filter(s=>s.url).map(s=>'- '+s.title+': '+s.url).join('\n')}\n\n图谱中的“论文报告”关系附有本文证据；“整理关联”为研究启发，不代表相关基准已由本文验证。`;
}
