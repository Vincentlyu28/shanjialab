'use client';
import { useEffect, useRef, useState } from 'react';
import {
  Microscope,
  ArrowUpRight,
  Bookmark,
  Heart,
  ThumbsUp,
  Bell,
  Share2,
  MessageSquare,
  X,
} from 'lucide-react';
import { FileRunner } from './file-runner';
import { categories } from '../v4/curated-tools';
import { request, labels, type Submission, type Entry, type Stats, type Doctor } from './model';
import s from './community.module.css';
import cstyles from './creator.module.css';
import m from '../market.module.css';

export function useDoctor() {
  const [doctor, setDoctor] = useState<Doctor | null>();
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    const read = () =>
      request('me')
        .then((data) => {
          if (live) {
            setDoctor(data.doctor);
            setError('');
          }
        })
        .catch((e) => {
          if (live) setError(e.message);
        });
    read();
    window.addEventListener('focus', read);
    return () => {
      live = false;
      window.removeEventListener('focus', read);
    };
  }, []);
  return { doctor, error };
}
export function kindOf(t: Submission, en = false) {
  return t.kind === 'other' ? t.customKind : categories[t.kind as keyof typeof categories]?.[en ? 1 : 0];
}
export function dept(t: Submission) {
  return t.specialty === '其他' ? t.customSpecialty || '其他' : t.specialty;
}
function Byline({ item, preview }: { item: Submission; preview?: boolean }) {
  if (preview || !item.creatorId) return <>{item.author || '公开署名'}</>;
  return (
    <>
      {item.author && item.author !== item.creatorAlias && item.author + ' · '}
      <a className={cstyles.by} href={'/hospital/profile/?id=' + item.creatorId}>
        {item.creatorAlias || '作者主页'} ↗
      </a>
    </>
  );
}
export function ToolCard({
  item: t,
  en = false,
  preview,
}: {
  item: Submission & { id?: string };
  en?: boolean;
  preview?: () => void;
}) {
  const body = (
    <>
      {t.image ? (
        <img src={t.image} alt="" className={s.cover} />
      ) : (
        <div className={s.filler}>
          <Microscope size={42} strokeWidth={1.3} />
          {kindOf(t, en) || '主页封面'}
        </div>
      )}
      <div className={m.toolBody}>
        <div className={m.toolTags}>
          <span>{kindOf(t, en) || '使用场景'}</span>
          <span>{dept(t) || '所属专科'}</span>
        </div>
        <h3>
          {preview ? (
            t.name || '你的工具名称'
          ) : (
            <a
              className={cstyles.open}
              href={'/hospital/tool/?id=' + t.id}
              aria-label={(en ? 'View tool details ' : '查看工具详情 ') + t.name}
            >
              {t.name}
            </a>
          )}
        </h3>
        <p className={m.toolTitle}>{t.title || '一句话说明工具能帮谁做什么'}</p>
        <p className={m.toolDesc}>{t.desc || '填写功能介绍后，这里会展示工具的用途和操作方式。'}</p>
        <p className={m.toolAuthor}>
          <Byline item={t} preview={!!preview} />
          <span> · {en ? 'Community' : '社区共创'}</span>
        </p>
      </div>
      <div className={m.toolFoot}>
        <div>
          <span>
            {t.source === 'file' ? (en ? 'Offline tool' : '文件工具') : en ? 'External website' : '外部网站'}
          </span>
        </div>
        <span className={m.cardDetailsAction}>{en ? 'View details' : '查看详情'}</span>
      </div>
    </>
  );
  return (
    <article className={m.toolCard + ' ' + s.shared} data-tool={t.id}>
      {preview ? (
        <button type="button" className={m.wholeToolCard} onClick={preview} aria-label="打开详情预览">
          {body}
        </button>
      ) : (
        <div className={m.wholeToolCard + ' ' + cstyles.card}>{body}</div>
      )}
    </article>
  );
}
export function Clip({ item, onVisit }: { item: Submission; onVisit?: () => void }) {
  const [src, set] = useState(''),
    [error, fail] = useState('');
  useEffect(() => {
    let active = true,
      link = '';
    fetch('/api/hospital/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'video', id: item.id, version: item.version }),
    })
      .then(async (res) => {
        if (!res.ok) throw Error('视频暂不可用');
        const blob = await res.blob();
        if (active) {
          link = URL.createObjectURL(blob);
          set(link);
        }
      })
      .catch(() => {
        if (active) fail('视频暂不可用');
      });
    return () => {
      active = false;
      if (link) URL.revokeObjectURL(link);
    };
  }, [item.id, item.version]);
  return error ? (
    <p role="alert">{error}</p>
  ) : src ? (
    <video
      style={{ width: '100%', maxHeight: '65vh' }}
      src={src}
      controls
      poster={item.image}
      onPlay={onVisit}
      onError={() => fail('浏览器无法播放此视频')}
    />
  ) : (
    <p>{error || '正在读取视频…'}</p>
  );
}
export function Detail({
  item: t,
  preview = false,
  onVisit,
  reviewer,
}: {
  item: Submission;
  preview?: boolean;
  onVisit?: () => void;
  reviewer?: boolean;
}) {
  const url = URL.parse(t.url);
  if (t.medium)
    return (
      <article className={s.card}>
        {t.medium === 'video' && t.url.startsWith('hospital-video:') ? (
          <Clip key={String(t.id) + t.version} item={t} onVisit={onVisit} />
        ) : (
          t.image && <img className={s.cover} src={t.image} alt="" />
        )}
        <div className={s.cardText}>
          <div className={s.tags}>
            <span>{t.medium === 'post' ? '说说' : '视频'}</span>
          </div>
          <h2>{t.name}</h2>
          <Byline item={t} preview={preview} />
          <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{t.desc}</p>
          {t.medium === 'video' && url?.protocol === 'https:' && (
            <a className={s.primary} target="_blank" rel="noreferrer" href={url.href} onClick={onVisit}>
              前往 {url.hostname} 观看 ↗
            </a>
          )}
        </div>
      </article>
    );
  return (
    <div className={s.card}>
      {t.image ? (
        <img className={s.cover} src={t.image} alt={t.name + '主页封面'} />
      ) : (
        <div className={s.filler}>
          <Microscope size={42} />
          {t.name || '主页封面'}
        </div>
      )}
      <div className={s.cardText}>
        <div className={s.tags}>
          <span>{dept(t) || '所属专科'}</span>
          <span>{kindOf(t) || '使用场景'}</span>
        </div>
        <h2>{t.name || '你的工具名称'}</h2>
        <strong>{t.title || '一句话定位'}</strong>
        <small>
          <Byline item={t} preview={!!preview} />
          　·　{t.source === 'file' ? '单页离线工具' : url?.hostname || '工具网址'}
        </small>
        <hr />
        <h3>功能介绍</h3>
        <p>{t.desc || '这里会显示你的功能介绍。'}</p>
        <h3>数据处理与使用限制</h3>
        <p>{t.safety || '请说明数据去向与使用限制。'}</p>
        {t.source === 'file' ? (
          t.html || (t.id && !('html' in t)) ? (
            <FileRunner item={t} reviewer={reviewer} onVisit={onVisit} />
          ) : (
            <small>选择工具文件后可试运行。</small>
          )
        ) : url?.protocol === 'https:' && !url.username && !url.password ? (
          <a
            className={s.primary}
            href={url.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onVisit}
          >
            打开原站 <ArrowUpRight size={16} />
          </a>
        ) : (
          <small>填入有效的 HTTPS 链接后可打开原站。</small>
        )}
        {t.source !== 'file' && <small>{t.url}</small>}
        <small>{preview ? '私密预览 · 不计入访问数据' : '社区共创 · 山甲尚未独立验证'}</small>
      </div>
    </div>
  );
}
export function Preview({
  item,
  close,
  onVisit,
}: {
  item: Submission;
  close: () => void;
  onVisit?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className={s.dialog}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div>
        <div className={s.dialogTop}>
          <strong>作品详情预览</strong>
          <button type="button" onClick={close} aria-label="关闭预览">
            <X size={19} />
            关闭
          </button>
        </div>
        <Detail item={item} preview onVisit={onVisit} />
      </div>
    </dialog>
  );
}
export function Numbers({ stats }: { stats?: Stats }) {
  return (
    <div className={s.numbers}>
      {Object.entries(labels).map(([k, label]) => (
        <div key={k}>
          <b>{stats?.counts[k] || 0}</b>
          <span>{label}</span>
        </div>
      ))}
    </div>
  );
}
export function Replies({ stats }: { stats?: Stats }) {
  return (
    <>
      {stats?.comments.map((c) => (
        <div key={c.id} className={s.reply}>
          {c.profileId ? (
            <a href={'/hospital/profile/?id=' + c.profileId}>{c.alias}</a>
          ) : (
            <strong>{c.alias}</strong>
          )}
          　<small>{new Date(c.created).toLocaleDateString('zh-CN')}</small>
          <p>{c.body}</p>
        </div>
      ))}
    </>
  );
}
export function Social({ item }: { item: Entry }) {
  const { doctor } = useDoctor();
  const [stats, setStats] = useState<Stats>();
  const [message, setMessage] = useState('');
  const [body, setBody] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setAgreed(false);
    setBody('');
  }, [doctor?.profileId, doctor?.alias]);
  const ref = { id: item.id, version: item.version };
  useEffect(() => {
    let active = true;
    const load = () =>
      request('stats', ref)
        .then((x) => {
          if (active) setStats(x);
        })
        .catch(() => {});
    request('activity', { ...ref, kind: 'views' })
      .then((x) => {
        if (active) setStats(x);
      })
      .catch((e) => setMessage(e.message));
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [item.id, item.version]);
  async function act(kind: string) {
    if (busy && kind !== 'clicks') return;
    setBusy(true);
    setMessage('');
    try {
      if (kind === 'shares') {
        const url = new URL('/hospital/tool/', location.origin);
        url.searchParams.set('id', item.id);
        if (typeof navigator.share === 'function') await navigator.share({ title: item.name, url: url.href });
        else await navigator.clipboard.writeText(url.href);
      }
      const data = await request(kind === 'comment' ? 'comment' : 'activity', {
        ...ref,
        kind,
        on: !stats?.active.includes(kind),
        body: kind === 'comment' ? body : undefined,
        confirmed: agreed,
        profileId: doctor?.profileId,
        alias: doctor?.alias,
      });
      setStats(data);
      if (kind === 'shares')
        setMessage(
          typeof navigator.share === 'function' ? '已调用系统分享。' : '已复制详情链接，可粘贴转发。',
        );
      if (kind === 'comment') {
        setBody('');
        setAgreed(false);
        setMessage('评论已送审，通过后展示。');
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : '操作失败，请重试。');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Detail item={item} onVisit={() => void act('clicks')} />
      <section className={s.history}>
        <h2>同行交流</h2>
        <div className={s.actions}>
          {(
            [
              ['hearts', Heart],
              ['likes', ThumbsUp],
              ['saves', Bookmark],
              ['follows', Bell],
              ['shares', Share2],
            ] as const
          )
            .filter(([k]) => k !== 'follows' || item.creatorId !== doctor?.profileId)
            .map(([k, Icon]) => (
              <button
                type="button"
                key={k}
                disabled={busy || !stats}
                aria-pressed={k === 'shares' ? undefined : !!stats?.active.includes(k)}
                onClick={() => act(k)}
              >
                <Icon size={16} />
                {k === 'follows' ? (stats?.active.includes(k) ? '已关注作者' : '关注作者') : labels[k]}{' '}
                {stats?.counts[k] || 0}
              </button>
            ))}
        </div>
        {!doctor && <a href="/hospital/join/">登录山甲医生账号后参与交流 →</a>}
        {message && <p role="status">{message}</p>}
        <h3>
          <MessageSquare size={17} style={{ display: 'inline' }} /> 评论 · {stats?.comments.length || 0}
        </h3>
        <Replies stats={stats} />
        {doctor && !doctor.alias && (
          <a href={'/hospital/profile/?id=' + doctor.profileId + '#edit&return=' + item.id}>
            先设置个人昵称，再发表评论 →
          </a>
        )}
        {doctor?.alias && (
          <form
            className={s.comment}
            onSubmit={(e) => {
              e.preventDefault();
              void act('comment');
            }}
          >
            <textarea
              required
              maxLength={400}
              placeholder="分享使用体验或改进建议，最多 400 字"
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
            <label>
              <input
                type="checkbox"
                checked={agreed}
                required
                onChange={(e) => setAgreed(e.target.checked)}
              />{' '}
              <span>我以个人昵称「{doctor.alias}」发表评论，确认内容不含患者或他人隐私。</span>
            </label>
            <button className={s.primary} disabled={busy || !body.trim() || !agreed}>
              提交评论
            </button>
          </form>
        )}
      </section>
    </>
  );
}
