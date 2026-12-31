'use client';
import { useState, useEffect, useRef, type FormEvent } from 'react';
import { Globe2, FileArchive, ImagePlus, UploadCloud, Eye, CircleAlert, Check } from 'lucide-react';
import { categories } from '../v4/curated-tools';
import {
  request,
  blank,
  specialties,
  fields,
  agreementVersion,
  fileAgreement,
  type Entry,
  type Submission,
} from './model';
import { EditorGate, DraftBar, useDraft } from './drafts';
import type { Doctor } from './model';
import { ToolCard, Preview } from './display';
import { Frame } from './frame';
import s from './community.module.css';
import { FilePicker, usePackage, useCapture } from './intake';
import f from './intake.module.css';

const tips = {
  title: ['建议 15–30 字，写明使用者、场景和直接用途。', '例如，帮带教医生把一周的查房要点整理成复习卡片。'],
  desc: [
    '建议 60–160 字，说明需要输入什么、主要操作、结果和适用边界。',
    '例如，带教医生按主题录入教学要点，选择题型后生成一组复习卡。可按难度排序，导出为讲义供课堂讨论。适合教学备课，不用于临床决策。',
  ],
  safety: [
    '说明是否联网、存储期限、删除方式和使用限制。',
    '例如，仅在浏览器内处理教学笔记，关闭页面后清空。请勿输入患者资料。',
  ],
};
function Hint({ tip }: { tip: string }) {
  const [open, set] = useState(false);
  return (
    <span className={s.tip}>
      <button
        type="button"
        aria-label="填写提示"
        aria-expanded={open}
        onClick={() => set(!open)}
        onBlur={() => set(false)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') set(false);
        }}
      >
        <CircleAlert size={17} />
      </button>
      {open && <span role="tooltip">{tip}</span>}
    </span>
  );
}
export function Submit() {
  return <EditorGate>{(doctor) => <ToolEditor doctor={doctor} />}</EditorGate>;
}
function ToolEditor({ doctor }: { doctor: Doctor }) {
  const [form, setForm] = useState({ ...blank });
  const [editing, setEditing] = useState<Entry>();
  const id = new URLSearchParams(location.search).get('id') || '';
  const [receipt, setReceipt] = useState(0);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [preview, setPreview] = useState(false);
  function show(open: boolean) {
    if (open) {
      history.pushState({ sjStep: true }, '', location.pathname + location.search + '#preview');
      setPreview(true);
    } else if (history.state?.sjStep) history.back();
    else setPreview(false);
  }
  const file = useRef<HTMLInputElement>(null);
  const files = usePackage();
  type Draft = { form: Submission; checked?: typeof files.checked };
  const restored = useRef(false);
  const draft = useDraft<Draft>(
    doctor.profileId,
    id && !editing ? '' : 'tool-' + (id ? id + '-' + editing?.version : 'new'),
    '工具 · ' + (form.name || '未命名'),
    (data) => {
      restored.current = true;
      setForm(data.form);
      files.restore(data.checked);
    },
  );
  const previous = useRef<Draft | undefined>(undefined);
  useEffect(() => {
    if (!draft.ready || receipt || files.checking) return;
    const data = { form, checked: files.checked };
    if (
      previous.current &&
      !restored.current &&
      (previous.current.form !== form || previous.current.checked !== files.checked)
    )
      draft.write(data);
    previous.current = data;
    restored.current = false;
  }, [form, files.checked, files.checking, draft.ready, receipt]);
  const isFile = form.source === 'file';
  const automatic = process.env.NEXT_PUBLIC_COMMUNITY_HOSTED !== 'true';
  const capture = useCapture(form.url, automatic && !isFile && !form.image && !receipt);
  const visible = {
    ...form,
    url: isFile ? '' : form.url,
    html: isFile ? files.checked?.html : undefined,
    image: form.image || (isFile ? files.checked?.image || '' : capture.image),
    coverMode: form.image ? ('custom' as const) : ('auto' as const),
  };
  function changeSource(source: 'file' | 'web') {
    if ((source === 'file') === isFile) return;
    setForm((prev) => ({ ...prev, source }));
    const url = new URL(location.href);
    url.searchParams.set('mode', source);
    history.pushState({ sjStep: true }, '', url);
    setNotice('');
    setConfirmed(false);
  }
  useEffect(() => {
    const query = new URLSearchParams(location.search);
    const pop = () => {
      if (preview || location.hash === '#preview') {
        setPreview(location.hash === '#preview');
        return;
      }
      const mode = new URLSearchParams(location.search).get('mode');
      setForm((old) => ({
        ...old,
        source: mode === 'file' ? 'file' : mode === 'web' ? 'web' : editing?.source || 'web',
      }));
      setConfirmed(false);
    };
    window.addEventListener('popstate', pop);
    if (!draft.ready && !query.has('id') && query.get('mode') === 'file')
      setForm((prev) => ({ ...prev, source: 'file' }));
    return () => window.removeEventListener('popstate', pop);
  }, [editing, preview]);
  useEffect(() => {
    if (!id || !doctor) return;
    let active = true;
    request('mine')
      .then((rows: Entry[]) => {
        if (!active) return;
        const row = rows.filter((r) => r.id === id).sort((a, b) => b.version - a.version)[0];
        if (!row || row.medium || row.status === 'pending') {
          setNotice(row ? '此版本正在审核。' : '无法编辑此工具。');
          return;
        }
        setEditing(row);
        setForm({
          ...blank,
          ...Object.fromEntries(Object.keys(blank).map((k) => [k, row[k as keyof Submission]])),
          source: row.source,
          customKind: row.customKind,
          customSpecialty: row.customSpecialty,
          url: row.source === 'file' ? '' : row.url,
          image: row.coverMode === 'auto' ? '' : row.image,
        });
      })
      .catch((e) => setNotice(e.message));
    return () => {
      active = false;
    };
  }, [id, doctor?.id]);
  function patch(key: keyof Submission, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }
  function input(key: keyof typeof fields, example = '') {
    const [label, maxLength] = fields[key];
    const hint = tips[key as keyof typeof tips];
    const props = {
      id: key,
      required: true,
      name: key,
      value: form[key],
      maxLength,
      placeholder: hint?.[1] || example,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => patch(key, e.target.value),
    };
    return (
      <div className={s.control}>
        <div>
          <label htmlFor={key}>{label}</label>
          {hint && (
            <>
              <Hint tip={hint[0]} />
              <small>
                {form[key].length} / {maxLength}
              </small>
            </>
          )}
        </div>
        {key === 'desc' || key === 'safety' ? (
          <textarea {...props} rows={key === 'desc' ? 4 : 3} />
        ) : (
          <input {...props} type={key === 'url' ? 'url' : 'text'} />
        )}
        {hint && <small>{hint[0]}</small>}
      </div>
    );
  }
  function choose(what: 'specialty' | 'kind') {
    const department = what === 'specialty';
    const label = department ? '专科' : '场景',
      other = department ? '其他' : 'other',
      custom = department ? 'customSpecialty' : 'customKind';
    return (
      <div className={s.control}>
        <label>
          {department ? '所属专科' : '使用场景'}
          <select name={what} required value={form[what]} onChange={(e) => patch(what, e.target.value)}>
            <option value="">选择{label}</option>
            {department ? (
              specialties.map((v) => <option key={v}>{v}</option>)
            ) : (
              <>
                {Object.entries(categories).map(([k, v]) => (
                  <option value={k} key={k}>
                    {v[0]}
                  </option>
                ))}
                <option value="other">其他</option>
              </>
            )}
          </select>
        </label>
        {form[what] === other && (
          <input
            name={custom}
            maxLength={24}
            aria-label={'自定义' + label}
            required
            placeholder={'输入' + label + '名称，最多 24 字'}
            value={form[custom] || ''}
            onChange={(e) => patch(custom, e.target.value)}
          />
        )}
      </div>
    );
  }
  function upload(f?: File) {
    if (!f) return;
    setNotice('');
    if (f.size > 2500000 || !['image/png', 'image/webp', 'image/jpeg'].includes(f.type)) {
      setNotice('请选择不超过 2.5 MB 的 PNG、JPG 或 WebP 图片。');
      return;
    }
    setBusy(true);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        if (img.width * img.height > 16000000) setNotice('图片分辨率过高，请压缩到 1600 万像素以内。');
        else patch('image', String(reader.result));
        setBusy(false);
      };
      img.onerror = () => {
        setNotice('无法读取图片。');
        setBusy(false);
      };
      img.src = String(reader.result);
    };
    reader.onerror = () => {
      setNotice('封面读取失败。');
      setBusy(false);
    };
    reader.readAsDataURL(f);
  }
  async function send(e: FormEvent) {
    e.preventDefault();
    if (capture.pending || busy || !doctor || (isFile && (!files.checked || !files.tried))) return;
    if (
      !window.confirm(
        (editing ? '确定修改并提交新版' : '确定上传') +
          '「' +
          form.name +
          '」？\n投稿账号：' +
          (doctor.alias || doctor.email) +
          '。审核通过后公开，原已展示版本在审核期间保留。',
      )
    )
      return;
    setBusy(true);
    setNotice('');
    try {
      const data = Object.fromEntries(Object.keys(blank).map((k) => [k, form[k as keyof Submission]]));
      const result = await request('submit', {
        accepted: true,
        profileId: doctor.profileId,
        file: isFile ? files.checked?.file : undefined,
        tried: isFile && files.tried,
        fileTerms: isFile ? fileAgreement : undefined,
        form: {
          ...data,
          source: isFile ? 'file' : 'web',
          image: visible.image,
          coverMode: visible.coverMode,
          customKind: form.customKind,
          customSpecialty: form.customSpecialty,
        },
        id: editing?.id,
        version: editing?.version,
        confirmed,
        terms: agreementVersion,
      });
      await draft.clear();
      setReceipt(result.version);
      window.scrollTo(0, 0);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : '提交失败，请重试。');
    } finally {
      setBusy(false);
    }
  }
  if (!draft.ready)
    return (
      <Frame title="提交我的工具">
        <p>{notice || '正在读取草稿…'}</p>
        <a href="/hospital/join/">查看投稿记录</a>
      </Frame>
    );
  return (
    <Frame title={receipt ? '已提交审核' : id ? '提交更新' : '提交我的工具'}>
      {receipt ? (
        <section className={s.history}>
          <h2>
            <Check style={{ display: 'inline' }} /> {form.name} · V{receipt}
          </h2>
          <p>山甲团队将审核本次提交，通过后展示在工具广场。你可以在医生工作台查看审核结果。</p>
          <a href="/hospital/join/">查看我的投稿 →</a>
          <a href="/hospital/submit/">继续提交</a>
        </section>
      ) : (
        <>
          <p className={s.lead}>
            分享一个网址，或上传可以离线运行的工具。每个版本经山甲团队审核后，才会展示在工具广场。
          </p>
          <div className={s.grid}>
            <form className={s.panel} onSubmit={send}>
              <DraftBar
                status={draft.status}
                save={() => draft.write({ form, checked: files.checked }, true)}
              />
              <h2>选择提交方式</h2>
              <div className={f.modes} role="group" aria-label="选择提交方式">
                <button
                  type="button"
                  disabled={busy}
                  aria-pressed={!isFile}
                  onClick={() => changeSource('web')}
                >
                  <span>
                    <Globe2 size={19} />
                    网址提交{!isFile && <Check size={16} />}
                  </span>
                  <small>已有在线工具，粘贴链接</small>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  aria-pressed={isFile}
                  onClick={() => changeSource('file')}
                >
                  <span>
                    <FileArchive size={19} />
                    文件提交{isFile && <Check size={16} />}
                  </span>
                  <small>没有网址，上传 HTML 或 ZIP</small>
                </button>
              </div>
              {editing?.reason && <p className={s.banner}>{editing.reason}</p>}
              {isFile ? (
                <FilePicker state={files} editing={!!id} />
              ) : (
                <>
                  {input('url', 'https://example.org/tool/')}
                  <small>{automatic ? '粘贴后自动截取公开首页，不使用你的登录状态。' : '请填写公开的 HTTPS 网址，不带参数或锚点。'}请勿填写私密链接。</small>
                  {capture.report}
                </>
              )}
              <h2>工具资料</h2>
              <div className={s.pair}>
                {input('name', '例如，查房复习卡')}
                {input('author', '展示在广场的个人或团队名')}
              </div>
              <div className={s.pair}>
                {choose('specialty')}
                {choose('kind')}
              </div>
              {input('title')}
              {input('desc')}
              <div className={s.line}>
                <h3>
                  主页封面 <small>选填</small>
                </h3>
                {form.image && (
                  <button type="button" onClick={() => patch('image', '')}>
                    {automatic ? '恢复自动封面' : '移除封面'}
                  </button>
                )}
              </div>
              <label className={s.upload}>
                <ImagePlus size={21} />
                {form.image ? '更换主页封面' : '上传主页封面'}
                <input
                  ref={file}
                  type="file"
                  aria-label="上传主页封面"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    upload(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
              <p className={s.note}>
                {automatic ? '默认取网页首屏，上传图片后优先使用自选封面。' : '未上传图片时使用默认图标。'}建议 1280 × 720 像素，按 16∶9 居中裁切。支持
                PNG、JPG、WebP，最大 2.5 MB。请使用获授权的图片。
              </p>
              {input('safety')}
              <div>
                <h3>共创声明</h3>
                <p>你保留工具及原创内容的权利，可自行撤回。</p>
                <a href="/hospital/terms/" target="_blank" rel="noopener">
                  阅读《山甲医院共创须知与共享协议》 ↗
                </a>
              </div>
              <label className={s.check}>
                <input
                  type="checkbox"
                  required
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                />
                <span>
                  我已阅读并同意共创协议，自愿以所填署名共享工具介绍和封面。
                  {isFile
                    ? '我授权山甲保存并打包网页、在审核通过后公开其可运行文件，并允许开发者同步到山甲私有 GitHub 仓库。浏览者可以查看网页代码。'
                    : '我授权山甲展示工具链接，并允许审核后将公开资料归档至 GitHub 私有仓库。'}
                  我有权提交这些资料，且不含患者信息、密钥或未经许可的个人信息。
                </span>
              </label>
              {notice && <p role="alert">{notice}</p>}
              <div className={s.line}>
                <button type="button" onClick={() => show(true)}>
                  <Eye size={18} />
                  预览详情
                </button>
                <button
                  type="submit"
                  className={s.primary}
                  disabled={
                    busy || capture.pending || (isFile && !files.tried) || !doctor || !!(id && !editing)
                  }
                >
                  <UploadCloud size={18} />
                  {busy ? '处理中…' : '提交审核'}
                </button>
              </div>
            </form>
            <aside className={s.side}>
              <div className={s.line}>
                <h2>广场卡片预览</h2>
                <span>仅自己可见</span>
              </div>
              {form.image ? (
                <div className={f.report}>
                  正在使用自选封面
                  <button type="button" onClick={() => patch('image', '')}>
                    {automatic ? '恢复自动' : '移除封面'}
                  </button>
                </div>
              ) : null}
              <ToolCard item={visible} preview={() => show(true)} />
              <p>点击卡片，查看访客打开工具时看到的详情页。</p>
              <button type="button" onClick={() => show(true)}>
                <Eye size={17} />
                打开完整预览
              </button>
              {notice && <p role="alert">{notice}</p>}
            </aside>
          </div>
          {preview && (
            <Preview
              item={visible}
              close={() => show(false)}
              onVisit={isFile ? () => files.setRan(true) : undefined}
            />
          )}
        </>
      )}
    </Frame>
  );
}
