'use client';
import { useState, useEffect } from 'react';
import { request, type Entry } from './model';
import s from './community.module.css';
import c from './creator.module.css';
import b from './console.module.css';
type Member = {
  profileId: string;
  alias: string;
  hospital: string;
  specialty: string;
  live: number;
  pending: number;
  fans: number;
  created: number;
};
type Log = {
  seq: number;
  tool: string;
  title: string;
  event: string;
  created: number;
  actor: string;
  reason: string;
  version: number;
};
export function Operations({ tab, rows, refresh }: { tab: string; rows: Entry[]; refresh: () => void }) {
  const [doctors, setDoctors] = useState<Member[]>([]);
  const [logs, show] = useState<Log[]>([]);
  const [q, search] = useState('');
  const [note, status] = useState('');
  const [busy, lock] = useState(false);
  const [tick, reload] = useState(0);
  const [pages, page] = useState<number[]>([]);
  const [target, choose] = useState('');
  const [profileId, select] = useState('');
  const [reason, explain] = useState('');
  const legacy = rows.filter((r, i) => r.legacy && rows.findIndex((t) => t.id === r.id) === i);
  useEffect(() => {
    let live = true;
    const t = setTimeout(() => {
      request(tab, { search: q, before: pages.at(-1) })
        .then((result) => {
          if (live) {
            if (tab === 'doctors') setDoctors(result);
            else show(result);
          }
        })
        .catch((e) => {
          if (live) status(e.message);
        });
    }, 150);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [tab, q, tick, pages]);
  async function change(action: string, data: object, prompt: string) {
    if (busy || !window.confirm(prompt)) return;
    lock(true);
    status('');
    try {
      await request(action, { ...data, confirmed: true });
      status('操作已完成，记录已写入日志。');
      choose('');
      explain('');
      reload((n) => n + 1);
      refresh();
    } catch (e) {
      status(e instanceof Error ? e.message : '操作失败');
    } finally {
      lock(false);
    }
  }
  const work = legacy.find((r) => r.id === target),
    member = doctors.find((m) => m.profileId === profileId);
  const visible = doctors.filter((m) =>
    [m.alias, m.hospital, m.specialty, m.profileId].join(' ').toLowerCase().includes(q.trim().toLowerCase()),
  );
  return (
    <section className={s.history}>
      <div className={s.line}>
        <h2>{tab === 'logs' ? '处理记录' : '医生名册 · ' + visible.length + ' 人'}</h2>
        <button
          onClick={() => {
            page([]);
            reload((n) => n + 1);
          }}
        >
          刷新
        </button>
      </div>
      {note && (
        <p role="status" className={s.banner}>
          {note}
        </p>
      )}
      {tab === 'logs' ? (
        <>
          <input
            className={c.input}
            type="search"
            aria-label="搜索操作日志"
            placeholder="搜索作品、编号、操作、处理人或原因"
            value={q}
            onChange={(e) => {
              search(e.target.value);
              page([]);
            }}
          />
          {logs.slice(0, 50).map((l) => (
            <article className={c.entry} key={l.seq}>
              <div className={s.line}>
                <strong>
                  {l.event}　{l.title} {l.version ? '· V' + l.version : ''}
                </strong>
                <small>
                  #{l.seq}　{new Date(l.created).toLocaleString('zh-CN')}
                </small>
              </div>
              <p>
                {l.actor}
                {l.tool && '　·　投稿编号 ' + l.tool.slice(0, 8)}
              </p>
              {l.reason && <p>说明　{l.reason}</p>}
            </article>
          ))}
          {!logs.length && <p>暂无匹配记录。</p>}
          <div className={s.line}>
            <button disabled={!pages.length} onClick={() => page(pages.slice(0, -1))}>
              上一页
            </button>
            第 {pages.length + 1} 页
            <button disabled={logs.length <= 50} onClick={() => page([...pages, logs[49].seq])}>
              下一页
            </button>
          </div>
        </>
      ) : (
        <>
          <input
            className={c.input}
            type="search"
            aria-label="搜索医生"
            placeholder="搜索医生昵称、医院、专科或主页编号"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <div className={b.roster}>
            <div>
              <span>医生 / 主页编号</span>
              <span>医院 / 专科</span>
              <span>展示 / 待审</span>
              <span>粉丝</span>
              <span>加入日期</span>
            </div>
            {visible.map((m) => (
              <div key={m.profileId}>
                <span>
                  <a href={'/hospital/profile/?id=' + m.profileId} target="_blank" rel="noopener">
                    {m.alias || '未设置昵称'} ↗
                  </a>
                  <small>{m.profileId.slice(0, 8)}</small>
                </span>
                <span>
                  {m.hospital || '未填写医院'}
                  <small>{m.specialty || '未填写专科'}</small>
                </span>
                <span>
                  {m.live} <small>展示</small> {m.pending} <small>待审</small>
                </span>
                <span>
                  {m.fans} <small>粉丝</small>
                </span>
                <span>{new Date(m.created).toLocaleDateString('zh-CN')}</span>
              </div>
            ))}
            {!visible.length && <p>暂无匹配的医生。</p>}
          </div>
          {!!legacy.length && (
            <details className={c.entry}>
              <summary>核实并关联历史投稿（{legacy.length}）</summary>
              <p>核实原作者后再关联。该工具的所有版本、编辑权限与关注关系将交给所选账号。</p>
              <select
                className={c.input}
                aria-label="选择历史投稿"
                value={target}
                onChange={(e) => choose(e.target.value)}
              >
                <option value="">选择历史投稿</option>
                {legacy.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} · {r.author} · {r.id.slice(0, 8)}
                  </option>
                ))}
              </select>
              <select
                className={c.input}
                aria-label="选择作者"
                value={profileId}
                onChange={(e) => select(e.target.value)}
              >
                <option value="">选择作者</option>
                {doctors.map((m) => (
                  <option key={m.profileId} value={m.profileId}>
                    {m.alias} · {m.profileId.slice(0, 8)}
                  </option>
                ))}
              </select>
              <input
                className={c.input}
                aria-label="核实依据"
                maxLength={300}
                placeholder="填写核实依据，请勿填写敏感信息"
                value={reason}
                onChange={(e) => explain(e.target.value)}
              />
              <button
                disabled={busy || !work || !member || !reason.trim()}
                onClick={() =>
                  work &&
                  member &&
                  change(
                    'linkLegacy',
                    { id: work.id, version: work.version, profileId, reason },
                    '确认将「' +
                      work.name +
                      '」所有版本关联给 ' +
                      member.alias +
                      '（' +
                      member.profileId.slice(0, 8) +
                      '）' +
                      '？',
                  )
                }
              >
                关联作者
              </button>
            </details>
          )}
        </>
      )}
    </section>
  );
}
