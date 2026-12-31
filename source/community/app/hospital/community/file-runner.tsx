'use client';
import { useEffect, useRef, useState } from 'react';
import { Play, RotateCw, X, Code2 } from 'lucide-react';
import { request, type Submission } from './model';
import f from './intake.module.css';

const policy =
  "default-src 'none'; script-src 'unsafe-inline' data:; style-src 'unsafe-inline' data:; img-src data:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-src 'none'; object-src 'none'; worker-src 'none'";

function Sandbox({ html, close }: { html: string; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [attempt, restart] = useState(0);
  const [error, setError] = useState('');
  useEffect(() => {
    const dialogEl = dialog.current!;
    function report(e: MessageEvent) {
      if (
        e.source === frame.current?.contentWindow &&
        e.origin === 'null' &&
        typeof e.data?.hospitalError === 'string'
      )
        setError(e.data.hospitalError.slice(0, 180));
    }
    window.addEventListener('message', report);
    dialogEl.showModal();
    return () => {
      dialogEl.close();
      window.removeEventListener('message', report);
    };
  }, []);
  const preamble = `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><meta name="referrer" content="no-referrer"><script>
 (()=>{
 const notify=message=>parent.postMessage({hospitalError:String(message).slice(0,180)},'*');
 addEventListener('error',e=>notify(e.message||'资源没有加载成功'),true);
 addEventListener('unhandledrejection',e=>notify(e.reason));
 addEventListener('securitypolicyviolation',()=>notify('该功能需要外部资源或网络连接。请改用离线资源或网址提交。'));
 })();
 <\/script>`;
  return (
    <dialog ref={dialog} onCancel={close} className={f.runner} aria-label="工具试运行">
      <div className={f.toolbar}>
        <strong>独立试运行</strong>
        <button
          type="button"
          onClick={() => {
            setError('');
            restart((i) => i + 1);
          }}
        >
          <RotateCw size={15} />
          重新运行
        </button>
        <button type="button" onClick={close}>
          <X size={17} />
          关闭工具
        </button>
      </div>
      <p>请使用虚构数据。关闭窗口后本次输入会清空。</p>
      {error && <p role="alert">运行提示　{error}</p>}
      <iframe
        ref={frame}
        key={attempt}
        title="隔离运行的共创工具"
        sandbox="allow-scripts"
        referrerPolicy="no-referrer"
        srcDoc={preamble + html.replace(/^<!doctype html>/i, '')}
      />
    </dialog>
  );
}

export function FileRunner({
  item,
  reviewer,
  onVisit,
}: {
  item: Partial<Submission>;
  reviewer?: boolean;
  onVisit?: () => void;
}) {
  const [source, setSource] = useState('');
  const [mode, setMode] = useState<'run' | 'source'>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function open(action: 'run' | 'source') {
    setBusy(true);
    setError('');
    try {
      const html =
        item.html ||
        (await request(reviewer ? 'reviewFile' : 'file', { id: item.id, version: item.version })).html;
      // Show readable copies of packaged scripts and styles as plain text to the reviewer.
      setSource(
        action === 'source'
          ? html.replace(
              /data:(text\/(?:javascript|css));charset=utf-8;base64,([A-Za-z0-9+/=]+)/g,
              (_: string, type: string, data: string) =>
                '\n--- ' +
                type +
                ' ---\n' +
                new TextDecoder().decode(Uint8Array.from(atob(data), (s) => s.charCodeAt(0))) +
                '\n---\n',
            )
          : html,
      );
      setMode(action);
      if (action === 'run') onVisit?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : '读取失败，请重试。');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={f.run}>
      <button className={f.action} type="button" disabled={busy} onClick={() => open('run')}>
        <Play size={16} />
        {item.html ? '试运行工具' : '打开工具'}
      </button>
      {reviewer && (
        <button type="button" onClick={() => (mode === 'source' ? setMode(undefined) : open('source'))}>
          <Code2 size={17} />
          {mode === 'source' ? '收起代码' : '检查文件代码'}
        </button>
      )}
      {mode === 'source' && <pre>{source}</pre>}
      {mode === 'run' && <Sandbox html={source} close={() => setMode(undefined)} />}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
