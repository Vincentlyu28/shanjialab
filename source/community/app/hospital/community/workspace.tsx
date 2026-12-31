'use client';
import { useState, useEffect, useRef } from 'react';
import {
  Check,
  ClipboardCheck,
  Mail,
  MessageSquareText,
  RefreshCw,
  Stethoscope,
  ChevronRight,
  Video,
  PenLine,
  Wrench,
  Search,
  X,
  Inbox,
  ShieldCheck,
} from 'lucide-react';
import { request, statuses, type Entry } from './model';
import { Frame } from './frame';
import { Social, Detail } from './display';
import { AdminGate } from './admin';
import b from './console.module.css';
import { Team } from './team';
import { Operations } from './operations';
import { Users, History } from 'lucide-react';
import { InviteSettings, Comments } from './manage';
import s from './community.module.css';
const errorText = (e: unknown) => (e instanceof Error ? e.message : '请重试。');
function useEntries(action: 'list' | 'queue' | 'mine') {
  const [rows, setRows] = useState<Entry[]>([]);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const [epoch, setEpoch] = useState(0);
  useEffect(() => {
    let active = true,
      working = false;
    async function reload() {
      if (working) return;
      working = true;
      try {
        const items = await request(
          action,
          action === 'list' ? { detail: new URLSearchParams(location.search).get('id') } : {},
        );
        if (active) {
          setRows(items);
          setError('');
          setReady(true);
        }
      } catch (err) {
        if (active) {
          setError(errorText(err));
          setRows([]);
          if (action === 'queue') setReady(false);
        }
      } finally {
        working = false;
      }
    }
    reload();
    const timer = setInterval(() => {
      if (!document.hidden) reload();
    }, 3500);
    window.addEventListener('focus', reload);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener('focus', reload);
    };
  }, [action, epoch]);
  return { rows, error, ready, refresh: () => setEpoch((n) => n + 1) };
}

export function Review() {
  return <AdminGate>{(role) => <Desk role={role} />}</AdminGate>;
}
function Desk({ role }: { role: string }) {
  const manage = role !== 'reviewer';
  const localArchive = manage && process.env.NEXT_PUBLIC_COMMUNITY_HOSTED !== 'true';
  const [stats, setStats] = useState({ pending: 0, live: 0, comments: 0, doctors: 0 });
  const [kind, setKind] = useState('');
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [update, bump] = useState(0);
  useEffect(() => {
    let active = true;
    const load = () => {
      if (!document.hidden)
        request('overview')
          .then((data) => {
            if (active) setStats(data);
          })
          .catch(() => {});
    };
    load();
    const timer = setInterval(load, 6000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [update]);

  const [tab, changeTab] = useState('tools');
  useEffect(() => {
    const read = () => {
      const page = location.hash.slice(1);
      const allowed = [
        'tools',
        'commentsQueue',
        ...(manage ? ['doctors', 'logs'] : []),
        ...(role === 'primary' ? ['invite', 'team'] : []),
      ];
      changeTab(allowed.includes(page) ? page : 'tools');
      select('');
      setFeedback('');
      setConfirm('');
      setMessage('');
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, [manage, role]);

  const { rows: all, error, ready, refresh: reload } = useEntries('queue');
  const refresh = () => {
    reload();
    bump((v) => v + 1);
  };
  const rows = all.filter(
    (r) =>
      (!kind || (r.medium || 'tool') === kind) &&
      (!filter || r.status === filter) &&
      [r.name, r.author, r.title, r.id, r.creatorAlias]
        .join(' ')
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  const [selected, select] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [confirm, setConfirm] = useState('');
  const key = (r: Entry) => r.id + '-' + r.version;
  const current = rows.find((row) => key(row) === selected);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!current) {
      select('');
      return;
    }
    const el = dialog.current!;
    el.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      el.close();
      document.body.style.overflow = overflow;
    };
  }, [current?.id, current?.version]);
  const menu = [
    ['tools', '作品审核', ClipboardCheck, stats.pending],
    ['commentsQueue', '评论审核', MessageSquareText, stats.comments],
    ...(manage ? [['doctors', '山甲医生', Stethoscope, stats.doctors] as const] : []),
    ...(role === 'primary'
      ? [['invite', '医生邀请码', Mail, 0] as const, ['team', '管理团队', Users, 0] as const]
      : []),
    ...(manage ? [['logs', '操作日志', History, 0] as const] : []),
  ] as const;
  const types = [
    ['', '全部作品'],
    ['post', '说说'],
    ['video', '视频'],
    ['tool', '工具'],
  ] as const;
  function close() {
    select('');
    setConfirm('');
    setFeedback('');
  }
  const prior = all.find(
    (row) => row.id === current?.id && row.status === 'approved' && current.status === 'pending',
  );
  async function syncFile(row: Entry) {
    if (
      !window.confirm(
        '确认将这个已审核版本的作品及附件写入 已配置的私有归档库的 hospital/tools 分支？Git 历史会保留此版本。',
      )
    )
      return;
    setBusy(true);
    try {
      await request('archive', { id: row.id, version: row.version, confirmed: true });
      setMessage('已同步至 GitHub 私有分支 hospital/tools。');
      refresh();
    } catch (e) {
      setMessage(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  async function decide(action: string, row: Entry) {
    if (confirm !== key(row) + row.status + action) {
      setConfirm(key(row) + row.status + action);
      return;
    }
    setBusy(true);
    try {
      const sync = action === 'publishFile';
      await request(sync ? 'approve' : action, {
        id: row.id,
        version: row.version,
        reason: feedback,
        sync,
        confirmed: true,
        expected: row.status,
      });
      setMessage(
        row.name +
          ' V' +
          row.version +
          {
            publishFile: ' 已同步至 GitHub 私有分支并在工具广场展示',
            approve: row.medium ? ' 已在个人主页展示' : ' 已在工具广场展示',
            return: ' 已退回',
            withdraw: ' 已撤下',
          }[action],
      );
      setFeedback('');
      close();
      refresh();
    } catch (e) {
      setMessage(errorText(e));
    } finally {
      setBusy(false);
      setConfirm('');
    }
  }
  return (
    <>
      <div className={b.layout}>
        <nav className={b.nav} aria-label="后台导航">
          {menu.map(([k, label, Icon, n], i) => (
            <div key={k}>
              {(i === 0 || k === 'doctors' || k === 'team' || (k === 'logs' && role !== 'primary')) && (
                <small>{i === 0 ? '内容审核' : k === 'doctors' ? '医生社区' : '系统管理'}</small>
              )}
              <a href={'#' + k} aria-label={label} aria-current={tab === k ? 'page' : undefined}>
                <Icon size={18} />
                {label}
                {!!n && <span>{n}</span>}
              </a>
            </div>
          ))}
        </nav>
        <div className={b.content}>
          <div className={b.heading}>
            <h1>{menu.find(([k]) => k === tab)?.[1]}</h1>
            {tab === 'tools' && (
              <button onClick={refresh}>
                <RefreshCw size={15} />
                刷新
              </button>
            )}
          </div>
          {tab === 'team' ? (
            <Team />
          ) : tab === 'logs' || tab === 'doctors' ? (
            <Operations key={tab} tab={tab} rows={all} refresh={refresh} />
          ) : tab === 'invite' ? (
            <InviteSettings />
          ) : tab === 'commentsQueue' ? (
            <Comments changed={() => bump((v) => v + 1)} />
          ) : (
            <>
              <section className={b.summary} aria-label="作品概况">
                {(
                  [
                    ['pending', '待审核', stats.pending, Inbox],
                    ['approved', '已展示', stats.live, ClipboardCheck],
                    ['returned', '已退回', all.filter((r) => r.status === 'returned').length, RefreshCw],
                    ['withdrawn', '已撤回', all.filter((r) => r.status === 'withdrawn').length, History],
                  ] as const
                ).map(([k, label, n, Icon]) => (
                  <button
                    key={k}
                    aria-pressed={filter === k}
                    onClick={() => setFilter(filter === k ? '' : k)}
                  >
                    <span>
                      <Icon size={17} />
                      {label}
                    </span>
                    <strong>{n}</strong>
                  </button>
                ))}
              </section>
              <section className={b.paper}>
                <div className={b.types}>
                  {types.map(([k, label]) => (
                    <button aria-label={label} key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>
                      {label}
                      <small>{k ? all.filter((r) => (r.medium || 'tool') === k).length : all.length}</small>
                    </button>
                  ))}
                </div>
                <div className={b.tools}>
                  <label>
                    <Search size={17} />
                    <input
                      type="search"
                      aria-label="搜索作品或署名"
                      placeholder="搜索作品、作者或投稿编号"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </label>
                  <select aria-label="审核状态" value={filter} onChange={(e) => setFilter(e.target.value)}>
                    <option value="">全部状态</option>
                    {(['pending', 'approved', 'returned', 'withdrawn'] as const).map((k) => (
                      <option value={k} key={k}>
                        {statuses[k]}
                      </option>
                    ))}
                  </select>
                </div>
                {error ? <p role="alert">{error}</p> : !ready ? <p>正在读取投稿…</p> : null}
                {message && (
                  <p role="status" className={s.banner}>
                    {message}
                  </p>
                )}
                <div className={b.columns}>
                  <span>作品 / 版本</span>
                  <span>类型</span>
                  <span>作者</span>
                  <span>提交日期</span>
                  <span>状态</span>
                  <span>操作</span>
                </div>
                {rows.map((row) => {
                  const Icon = row.medium === 'video' ? Video : row.medium === 'post' ? PenLine : Wrench;
                  return (
                    <button
                      key={key(row)}
                      className={b.work}
                      disabled={busy}
                      onClick={() => {
                        select(key(row));
                        setFeedback('');
                        setConfirm('');
                        setMessage('');
                      }}
                    >
                      <span className={b.name}>
                        <i data-kind={row.medium}>
                          <Icon size={18} />
                        </i>
                        <span>
                          {row.name}
                          <small>
                            V{row.version}　·　{row.id.slice(0, 8)}
                          </small>
                        </span>
                      </span>
                      <span>
                        {row.medium === 'post'
                          ? '说说'
                          : row.medium === 'video'
                            ? '视频'
                            : row.source === 'file'
                              ? '文件工具'
                              : '网址工具'}
                      </span>
                      <span>{row.creatorAlias || row.author}</span>
                      <span>{new Date(row.created).toLocaleDateString('zh-CN')}</span>
                      <span>
                        <em className={b.badge} data-state={row.status}>
                          {statuses[row.status]}
                        </em>
                      </span>
                      <span>
                        {row.status === 'pending' ? '审核' : '查看'}
                        <ChevronRight size={15} />
                      </span>
                    </button>
                  );
                })}
                {!rows.length && ready && (
                  <div className={b.empty}>
                    <Inbox size={31} />
                    <p>{search || filter || kind ? '没有符合条件的投稿' : '还没有投稿'}</p>
                    {(search || filter || kind) && (
                      <button
                        onClick={() => {
                          setSearch('');
                          setFilter('');
                          setKind('');
                        }}
                      >
                        清除筛选
                      </button>
                    )}
                  </div>
                )}
                <div className={b.foot}>共 {rows.length} 条记录</div>
              </section>
              {current && (
                <dialog
                  ref={dialog}
                  className={b.drawer}
                  aria-label="作品详情与审核"
                  onCancel={(e) => {
                    e.preventDefault();
                    if (!busy) close();
                  }}
                  onClick={(e) => {
                    if (e.target === e.currentTarget && !busy) close();
                  }}
                >
                  <section>
                    <div className={b.drawerTop}>
                      <strong>
                        {current.medium === 'post' ? '说说' : current.medium === 'video' ? '视频' : '工具'} ·
                        V{current.version}　{statuses[current.status]}
                      </strong>
                      <button onClick={close} disabled={busy}>
                        <X size={18} />
                        关闭
                      </button>
                    </div>
                    {message && (
                      <p role="status" className={s.banner}>
                        {message}
                      </p>
                    )}
                    <Detail item={current} reviewer />
                    {(current.archivable || current.source === 'file') &&
                      current.status === 'approved' &&
                      localArchive && (
                        <div className={s.panel}>
                          {current.archived ? (
                            <p>此版本已同步至 GitHub 私有分支。</p>
                          ) : (
                            <>
                              <p>
                                核对代码与授权后，可以将已审核作品和附件单独保存到私有库。撤下作品不会清除 Git
                                历史。
                              </p>
                              <button className={s.primary} disabled={busy} onClick={() => syncFile(current)}>
                                同步到私有 GitHub
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    {prior && (
                      <details>
                        <summary>对照当前展示版本 V{prior.version}</summary>
                        <Detail item={prior} reviewer />
                      </details>
                    )}
                    {current.reason && <p>处理意见　{current.reason}</p>}
                    {current.self && <p>同邮箱或历史关联投稿 · 审核操作将标记为自审</p>}
                    {(current.status === 'pending' || current.status === 'approved') && (
                      <div className={s.panel}>
                        <h3>审核意见</h3>
                        <p>
                          {current.medium
                            ? '请核对正文、配图、视频及授权，确保没有患者或他人隐私。'
                            : current.source === 'file'
                              ? '请检查代码和资源授权，确认没有敏感内容后再试运行。审核通过后，所有访客均可查看并运行此网页。'
                              : '请核对原站、署名、图片授权、分类与数据说明。'}
                          收录不代表医学验证。
                        </p>
                        <textarea
                          aria-label="处理原因"
                          placeholder="打回或撤销上架时必须填写原因"
                          value={feedback}
                          maxLength={300}
                          onChange={(e) => {
                            setFeedback(e.target.value);
                            setConfirm('');
                          }}
                        />
                        {confirm.startsWith(key(current) + current.status) && (
                          <p role="status" className={s.banner}>
                            请再次确认「{current.name}」 V{current.version} · 投稿编号{' '}
                            {current.id.slice(0, 8)}。
                            {current.status === 'approved' ? '确认后此版本将立即停止展示。' : ''}
                          </p>
                        )}
                        <div className={s.line}>
                          {localArchive && current.status === 'pending' && current.source === 'file' && (
                            <button
                              className={s.primary}
                              disabled={busy}
                              onClick={() => decide('publishFile', current)}
                            >
                              {confirm === key(current) + current.status + 'publishFile'
                                ? '确认写入私有库并展示'
                                : '通过并同步到 GitHub'}
                            </button>
                          )}
                          {current.status === 'pending' && (
                            <button
                              className={localArchive && current.source === 'file' ? undefined : s.primary}
                              disabled={busy}
                              onClick={() => decide('approve', current)}
                            >
                              <Check size={18} />
                              {confirm === key(current) + current.status + 'approve'
                                ? '确认通过并展示'
                                : localArchive && current.source === 'file'
                                  ? '仅在本机通过'
                                  : '通过审核'}
                            </button>
                          )}
                          {['pending', 'approved'].map(
                            (status, i) =>
                              (status === current.status || !i) && (
                                <button
                                  key={status}
                                  disabled={busy || !feedback.trim()}
                                  onClick={() => decide(i ? 'withdraw' : 'return', current)}
                                >
                                  {confirm === key(current) + current.status + (i ? 'withdraw' : 'return')
                                    ? '确认'
                                    : ''}
                                  {i ? '撤销上架' : current.status === 'approved' ? '下架并打回' : '退回修改'}
                                  {confirm === key(current) + current.status + (i ? 'withdraw' : 'return') &&
                                    ' · ' + current.id.slice(0, 8)}
                                </button>
                              ),
                          )}
                        </div>
                      </div>
                    )}
                  </section>
                </dialog>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
export function CommunityDetail() {
  const { rows, error, ready } = useEntries('list');
  const [id, setId] = useState('');
  useEffect(() => setId(new URLSearchParams(location.search).get('id') || ''), []);
  const tool = rows.find((r) => r.id === id);
  return (
    <Frame title="社区共创">
      <p className={s.lead}>
        {tool?.medium
          ? '山甲医生 · ' + (tool.medium === 'post' ? '说说' : '视频')
          : tool?.source === 'file'
            ? '文件工具 · 仅用虚构资料体验，请勿输入真实患者信息'
            : '外部网站 · 访问原站前请了解数据处理与使用限制'}
      </p>
      <div className={s.detail}>
        {tool ? (
          <Social key={tool.id + tool.version} item={tool} />
        ) : (
          <p>{error || (ready ? '作品尚未公开或已撤下。' : '正在读取…')}</p>
        )}
      </div>
    </Frame>
  );
}
