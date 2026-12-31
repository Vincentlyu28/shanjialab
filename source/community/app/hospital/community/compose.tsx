'use client';
import { useState, useEffect } from 'react';
import { Frame } from './frame';
import { EditorGate, useDraft, DraftBar, readUpload } from './drafts';
import { agreementVersion, request, type Doctor, type Entry } from './model';
import { Clip } from './display';
import s from './community.module.css';
import c from './creator.module.css';

type Writing = { name: string; desc: string; image: string; url: string; video: string; reuse: boolean };
export default function Compose() {
  return <EditorGate>{(d) => <Load doctor={d} />}</EditorGate>;
}
function Load({ doctor }: { doctor: Doctor }) {
  const [entry, set] = useState<Entry | null>(),
    [message, tell] = useState('');
  useEffect(() => {
    let live = true;
    const id = new URLSearchParams(location.search).get('id');
    if (!id) {
      set(null);
      return;
    }
    request('mine')
      .then((rows: Entry[]) => {
        if (!live) return;
        const row = rows.filter((r) => r.id === id).sort((a, b) => b.version - a.version)[0];
        if (!row?.medium || row.status === 'pending') tell('作品不存在或正在审核中，请前往工作台查看。');
        else set(row);
      })
      .catch((e) => tell(e.message));
    return () => {
      live = false;
    };
  }, []);
  if (entry === undefined)
    return (
      <Frame doctors title="">
        <p>{message || '正在读取作品…'}</p>
        <a href="/hospital/join/">查看投稿记录</a>
      </Frame>
    );
  return <Editor doctor={doctor} entry={entry} />;
}
function Editor({ doctor, entry }: { doctor: Doctor; entry: Entry | null }) {
  const medium =
    entry?.medium || (new URLSearchParams(location.search).get('type') === 'video' ? 'video' : 'post');
  const video = medium === 'video',
    label = video ? '视频' : '说说';
  const [form, set] = useState<Writing>({
    name: entry?.name || '',
    desc: entry?.desc || '',
    image: entry?.image || '',
    url: entry?.url.startsWith('https:') ? entry.url : '',
    video: '',
    reuse: !!entry?.url.startsWith('hospital-video:'),
  });
  const [busy, lock] = useState(false),
    [error, fail] = useState(''),
    [sent, done] = useState(false);
  const slot = medium + '-' + (entry ? entry.id + '-' + entry.version : 'new');
  const draft = useDraft<Writing>(doctor.profileId, slot, label + ' · ' + (form.name || '未命名'), set);
  function change(data: Partial<Writing>) {
    const next = { ...form, ...data };
    set(next);
    draft.write(next);
  }
  async function upload(file: File | undefined, clip = false) {
    if (!file) return;
    lock(true);
    fail('');
    try {
      const value = await readUpload(file, clip);
      change(clip ? { video: value, url: '', reuse: false } : { image: value });
    } catch (e) {
      fail((e as Error).message);
    } finally {
      lock(false);
    }
  }
  if (sent)
    return (
      <Frame doctors title="已提交审核">
        <p>审核通过后会显示在个人主页。</p>
        <a href="/hospital/join/">查看投稿记录 →</a>
      </Frame>
    );
  if (!draft.ready)
    return (
      <Frame doctors title="">
        <p>正在恢复草稿…</p>
      </Frame>
    );
  return (
    <Frame doctors title={(entry ? '编辑' : '新增') + label}>
      <p className={s.lead}>以「{doctor.alias || '请先设置昵称'}」署名。通过审核后展示在个人主页。</p>
      <div className={s.grid}>
        <form
          className={s.panel}
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy || !confirm((entry ? '确定修改并送审' : '确定上传并送审') + '「' + form.name + '」？'))
              return;
            lock(true);
            fail('');
            try {
              const { video: upload, ...rest } = form;
              await request('submit', {
                form: { ...rest, medium },
                video: upload,
                id: entry?.id,
                version: entry?.version,
                profileId: doctor.profileId,
                confirmed: true,
                accepted: true,
                terms: agreementVersion,
              });
              await draft.clear();
              done(true);
              window.scrollTo(0, 0);
            } catch (e) {
              fail((e as Error).message);
            } finally {
              lock(false);
            }
          }}
        >
          <DraftBar status={draft.status} save={() => draft.write(form, true)} />
          <fieldset className={c.form} disabled={busy}>
            <label>
              标题
              <input
                required
                name="name"
                maxLength={48}
                value={form.name}
                onChange={(e) => change({ name: e.target.value })}
                placeholder="给作品起个名字，最多 48 字"
              />
            </label>
            <label>
              {video ? '视频简介' : '说说正文'} · {form.desc.length} / 2000
              <textarea
                required
                name="desc"
                rows={7}
                maxLength={2000}
                value={form.desc}
                onChange={(e) => change({ desc: e.target.value })}
                placeholder="分享你的想法或教学经验，请勿包含患者信息。"
              />
            </label>
            {video && (
              <>
                {form.reuse || form.video ? (
                  <button type="button" onClick={() => change({ reuse: false, video: '' })}>
                    移除视频并重新选择
                  </button>
                ) : (
                  <>
                    <label>
                      视频原站链接
                      <input
                        type="url"
                        required
                        value={form.url}
                        placeholder="https://… 支持 B 站等原站"
                        onChange={(e) => change({ url: e.target.value })}
                      />
                    </label>
                    <label>
                      或上传 MP4 · 最大 12 MB
                      <input
                        type="file"
                        accept="video/mp4"
                        onChange={(e) => void upload(e.target.files?.[0], true)}
                      />
                    </label>
                  </>
                )}
              </>
            )}
            <label>
              {video ? '视频封面' : '配图'}（选填） · PNG / JPG / WebP，最多 2.5 MB
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => void upload(e.target.files?.[0])}
              />
            </label>
            {form.image && (
              <button type="button" onClick={() => change({ image: '' })}>
                移除图片
              </button>
            )}
            <label className={s.check}>
              <input type="checkbox" required />
              <span>
                我同意
                <a href="/hospital/terms/" target="_blank" rel="noopener">
                  《共创须知》
                </a>
                ，有权共享作品和附件，内容不含患者资料，允许审核后公开展示并存入 GitHub 私有仓库。
              </span>
            </label>
            {error && <p role="alert">{error}</p>}
            {doctor.alias ? (
              <button className={s.primary}>{busy ? '处理中…' : '提交审核'}</button>
            ) : (
              <a href="/hospital/profile/#edit">先设置个人昵称</a>
            )}
          </fieldset>
        </form>
        <aside className={s.side}>
          <h2>作品预览</h2>
          <article className={s.card}>
            {form.video ? (
              <video src={form.video} controls poster={form.image} style={{ width: '100%' }} />
            ) : entry && form.reuse ? (
              <Clip item={entry} />
            ) : (
              form.image && <img src={form.image} className={s.cover} alt="" />
            )}
            <h3>{form.name || label}</h3>
            <small>{doctor.alias}</small>
            <p style={{ whiteSpace: 'pre-wrap' }}>{form.desc}</p>
            {video && form.url.startsWith('https://') && (
              <a href={form.url} target="_blank" rel="noreferrer">
                查看原站视频 ↗
              </a>
            )}
          </article>
        </aside>
      </div>
    </Frame>
  );
}
