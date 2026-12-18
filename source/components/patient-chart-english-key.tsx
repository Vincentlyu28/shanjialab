// English key for the specific published home image, not a re-ranked leaderboard.
// Rows and scores follow the chart's left-to-right order.
const rows=[
 ['GPT-6.3 Astra','High · Work','100.00'],
 ['Kimi K3.1 Pro','Web','99.01'],
 ['GPT-6.2 Sol','Codex','87.70'],
 ['Gemini 4-Neon','Web','84.01'],
 ['MiniMax M4','API','80.65'],
 ['GPT-6.2','Web','76.19'],
 ['Baixiaoyi','App','60.12'],
 ['Ant Afu','App','55.05'],
 ['Haoban AI','App','53.20'],
 ['Doubao Expert','Web','50.92'],
 ['Baidu Wenxin','Web','47.46'],
 ['DeepSeek DS-V4.1-flash','Web','44.93'],
 ['iFlytek Xiaoyi','App','44.93'],
 ['Claude Opus 5.5','API relay','39.91'],
 ['Anzhen’er','App','36.59'],
 ['Future Doctor','App','36.23'],
 ['Qwen (Qwen3.8-Max)','Web','35.99'],
 ['Yunzhisheng','Web','28.26'],
 ['ByteDance Xiaohe','App','16.67'],
 ['JD Xiaokang','App','14.49'],
] as const;
export function PatientChartEnglishKey(){
 return <details className="patient-chart-english-key">
  <summary>Read the chart in English</summary>
  <p>Solid bars indicate general-purpose products; striped bars indicate healthcare-specific products. The table follows the order shown in the original figure.</p>
  <div className="patient-chart-table-scroll"><table>
   <caption>Patient-facing evaluation scores</caption>
   <thead><tr><th scope="col">Product</th><th scope="col">Access channel</th><th scope="col">Score /100</th></tr></thead>
   <tbody>{rows.map(([name,channel,score])=><tr key={name}><th scope="row">{name}</th><td>{channel}</td><td>{score}</td></tr>)}</tbody>
  </table></div>
 </details>;
}
