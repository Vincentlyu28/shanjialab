'use client';
import { useEffect, useState, useRef } from 'react';
import { UploadCloud, Download, RefreshCw } from 'lucide-react';
import { request } from './model';
import { FileRunner } from './file-runner';
import f from './intake.module.css';
import s from './community.module.css';

type Picked = { name: string; data: string };
type Checked = { html: string; image: string; count: number; unused: number; file: Picked };
const message = (e: unknown) => (e instanceof Error ? e.message : '处理失败，请重试。');

export function usePackage() {
  const [checked, set] = useState<Checked>();
  const [problem, fail] = useState('');
  const [checking, loading] = useState(false);
  const [tried, setTried] = useState(false);
  const [ran, setRan] = useState(false);
  const seq = useRef(0);
  async function choose(file?: File) {
    const key = ++seq.current;
    set(undefined);
    setTried(false);
    setRan(false);
    fail('');
    loading(!!file);
    if (!file) return;
    try {
      if (!/\.(html?|zip)$/i.test(file.name))
        throw Error('请选择 .html 或 .zip。文档、安装包和源码工程不能直接运行。请先导出静态网页。');
      if (!file.size || file.size > 2000000) throw Error('文件为空或超过 2 MB，请检查内容或压缩图片。');
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(Error('文件读取失败，请重新选择。'));
        reader.onload = () => resolve(String(reader.result).split(',')[1]);
        reader.readAsDataURL(file);
      });
      const selected = { name: file.name, data };
      const result = await request('inspectFile', { file: selected });
      if (seq.current === key) set({ ...result, file: selected });
    } catch (e) {
      if (seq.current === key) fail(message(e));
    } finally {
      if (seq.current === key) loading(false);
    }
  }
  return { restore: set, checked, checking, problem, tried, setTried, choose, ran, setRan };
}

export function FilePicker({ state, editing }: { state: ReturnType<typeof usePackage>; editing: boolean }) {
  const { checked, checking, problem, tried, setTried, choose, ran, setRan } = state;
  return (
    <div className={f.intake}>
      <div className={f.copy}>
        <a href="/hospital-example.html" download="index.html">
          <Download size={15} />
          下载单页示例
        </a>
        <a href="/api/hospital-example/" download="hospital-example.zip">
          <Download size={15} />
          下载 ZIP 示例
        </a>
      </div>
      <details>
        <summary>第一次提交？看看怎么准备文件</summary>
        <p>只有一个网页时，双击确认能离线打开，再选这个 HTML。可以先下载示例练习一遍。</p>
        <p>
          还有图片、样式或脚本时，将首页命名为 index.html。保留引用路径，例如
          index.html、style.css、app.js、images/logo.png，选中这些文件和文件夹，右键压缩为 ZIP。
        </p>
        <p>
          支持一个 HTML 页面、普通 JS、CSS 和 PNG、JPG、WebP、GIF 图片。压缩前后均不超过 2 MB，最多 60
          个文件。请删除隐藏文件、密钥、真实数据和无关资源。
        </p>
        <p>
          需要联网、后端、数据库、登录、模块构建或多个网页？请先部署，再选择「网址提交」。无需 GitHub 账号。
        </p>
      </details>
      {editing && <p>更新时请重新选择完整网页文件，旧版本在审核期间保持不变。</p>}
      <label className={f.drop}>
        <UploadCloud size={27} />
        {checked ? '更换文件' : '选择或拖入 HTML / ZIP'}
        <small>单页离线工具 · 最大 2 MB</small>
        <input
          type="file"
          aria-label="选择工具文件"
          accept=".html,.htm,.zip"
          disabled={checking}
          onChange={(e) => {
            void choose(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </label>
      <small>选取后会传到本站临时检查。只上传可共享的网页，请勿包含患者资料、账号或密钥。</small>
      {checking && (
        <div role="status" className={f.report} data-state="loading">
          正在检查文件和生成静态封面…
        </div>
      )}
      {problem && (
        <div role="alert" className={f.report} data-state="error">
          {problem}
        </div>
      )}
      {checked && (
        <>
          <div className={f.report} role="status">
            检查通过 · {checked.file.name} · 已打包 {checked.count} 个文件
            {checked.unused > 0 && <span>已排除 {checked.unused} 个未引用文件。</span>}
            <button type="button" onClick={() => choose()}>
              移除文件
            </button>
          </div>
          {!checked.image && <p>静态画面为空，若需要脚本才能显示，请试运行并自行上传截图。</p>}
          <FileRunner
            key={checked.file.data.slice(-32)}
            item={{ html: checked.html }}
            onVisit={() => setRan(true)}
          />
          <label className={s.check}>
            <input
              type="checkbox"
              required
              disabled={!ran}
              checked={tried}
              onChange={(e) => setTried(e.target.checked)}
            />
            我已试运行并确认主要功能和图片正常，无需联网即可使用。
          </label>
        </>
      )}
    </div>
  );
}

export function useCapture(address: string, enabled: boolean) {
  const [attempt, retry] = useState(0);
  const [result, set] = useState({ url: '', image: '', error: '' });
  const url = address.trim();
  const parsed = URL.parse(url);
  const valid = !!(
    parsed &&
    parsed.protocol === 'https:' &&
    parsed.hostname.includes('.') &&
    !parsed.port &&
    !parsed.username &&
    !parsed.password &&
    !parsed.hash &&
    !parsed.search
  );
  const pending = enabled && valid && result.url !== url;
  useEffect(() => {
    if (!enabled || !valid) return;
    let active = true;
    const timer = setTimeout(() => {
      request('cover', { url, refresh: attempt > 0 })
        .then((x) => {
          if (active) set({ url, image: x.image, error: '' });
        })
        .catch((e) => {
          if (active) set({ url, image: '', error: message(e) });
        });
    }, 750);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [url, valid, enabled, attempt]);
  const image = enabled && valid && result.url === url ? result.image : '';
  const error =
    enabled &&
    url &&
    (!valid
      ? '请使用公开的 https:// 地址，去掉参数、端口和 # 片段。'
      : result.url === url
        ? result.error
        : '');
  const report =
    enabled && url ? (
      <div role="status" className={f.report} data-state={error ? 'error' : pending ? 'loading' : 'ready'}>
        {error || (pending ? '正在截取公开首页…' : '已同步网页首屏 · 访客视角')}
        {valid && (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              set({ url: '', image: '', error: '' });
              retry((i) => i + 1);
            }}
          >
            <RefreshCw size={14} />
            刷新封面
          </button>
        )}
      </div>
    ) : null;
  return { image, pending, report };
}
