import {useSiteLanguage} from "@/components/site-language";
import React, { useState } from "react";
const exampleHtml = "<!DOCTYPE html>\n<html lang=\"zh-CN\">\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'\"><title>教学计时器</title>\n<style>\n body{font:16px system-ui;color:#1c355e;text-align:center;margin:1rem}\n output{display:block;font:bold 3rem monospace;margin:1.5rem;color:#144a99}\n button{border:none;background:#144a99;color:white;border-radius:8px;padding:.7rem 1.2rem;cursor:pointer}\n button+button{background:#eef4fa;color:#144a99}\n</style>\n<h2>病例教学 · 一分钟发言</h2>\n<p>课堂交流计时，无需录入病例信息</p>\n<output id=\"timer\">60 s</output>\n<button id=\"toggle\">开始</button>\n<button id=\"reset\">重置</button>\n<script>\nlet remaining=60000, until=0, task\nconst toggle=document.querySelector('#toggle'), timer=document.querySelector('#timer')\nfunction pause(){\n clearInterval(task)\n task=null\n toggle.textContent=remaining<=0?'再来一次':remaining===60000?'开始':'继续'\n}\nfunction tick(){\n remaining=Math.max(0,until-Date.now())\n timer.textContent=remaining?Math.ceil(remaining/1000)+' s':'时间到'\n if(!remaining)pause()\n}\ntoggle.onclick=()=>{\n if(task){tick();pause();return}\n until=Date.now()+(remaining||60000)\n toggle.textContent='暂停'\n task=setInterval(tick,100)\n tick()\n}\ndocument.querySelector('#reset').onclick=()=>{\n remaining=60000\n pause()\n timer.textContent='60 s'\n}\n</script>\n</html>\n";
const steps = [
  "整理本次就诊想咨询的问题",
  "准备既往检查报告及病历资料",
  "列出现用药物和已知过敏情况",
  "核对预约时间、地点及所需证件",
];
function Checklist() {
  const {locale,tr}=useSiteLanguage();

  const [checked, set] = useState([]);
  return (
    <section className="practice">
      {steps.map((s) => (
        <label key={s} className="row">
          <input
            type="checkbox"
            checked={checked.includes(s)}
            onChange={(e) =>
              set(
                e.target.checked
                  ? [...checked, s]
                  : checked.filter((v) => v !== s),
              )
            }
          />
          {s}
        </label>
      ))}
      <div className="result">
        {tr("已准备")}{" "}
        <strong>
          {checked.length} / {steps.length}
        </strong>{" "}
        {tr("项")}<button onClick={() => set([])}>{tr("重新开始")}</button>
      </div>
      <small>{tr("只核对准备事项，请勿上传资料。关闭窗口后勾选记录自动清空。")}</small>
    </section>
  );
}
function Scale() {
  const {locale,tr}=useSiteLanguage();

  const [score, set] = useState(null);
  return (
    <section className="practice">
      <h3>{tr("数字疼痛评分（NRS）")}</h3>
      <p>
        演示时，选择一个数字模拟疼痛程度。0 表示无痛，10
        表示能想象到的最剧烈疼痛。
      </p>
      <div className="score">
        {Array.from({ length: 11 }, (_, i) => (
          <button key={i} aria-pressed={score === i} onClick={() => set(i)}>
            {i}
          </button>
        ))}
      </div>
      <div className="result">
        {tr("示例评分")}<strong>{(score === null ? tr("尚未选择") : score + " / 10")}</strong>
        <button onClick={() => set(null)}>{tr("重置")}</button>
      </div>
      <small>{tr("仅演示自述评分的记录方式，不作病因判断或治疗建议。")}</small>
    </section>
  );
}
export default function Practice({ id }) {
  const {locale,tr}=useSiteLanguage();
  const timerSource=locale==='en'?
    ['教学计时器','病例教学 · 一分钟发言','课堂交流计时，无需录入病例信息','开始','重置','再来一次','继续','时间到','暂停'].reduce((html,copy)=>html.replaceAll(copy,tr(copy)),exampleHtml.replace('lang="zh-CN"','lang="en"')):exampleHtml;

  if (id === "lesson")
    return (
      <iframe
        title={tr("教学计时器")}
        sandbox="allow-scripts"
        srcDoc={timerSource}
      />
    );
  return id === "pain" ? <Scale /> : <Checklist />;
}
