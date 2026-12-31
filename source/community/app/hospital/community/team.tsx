'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { UserPlus, Copy, Mail, ShieldCheck, RefreshCw } from 'lucide-react';
import { request } from './model';
import b from './console.module.css';
import s from './community.module.css';
const roles = { admin: '管理员', reviewer: '审核员' };
type Role = keyof typeof roles;
type Member = { id: string; account: string; role: Role; bound: boolean };
type Invitation = Omit<Member, 'bound'> & { expires: number };
type TeamData = { members: Member[]; invitations: Invitation[] };
export function Team() {
  const [data, setData] = useState<TeamData>(),
    [error, fail] = useState(''),
    [notice, tell] = useState(''),
    [busy, lock] = useState(false);
  const [tick, refresh] = useState(0);
  const [share, setShare] = useState<{ link: string; account: string; expires: number }>();
  useEffect(() => {
    let live = true;
    const load = () =>
      request('team')
        .then((r: TeamData) => {
          if (!live) return;
          setData(r);
          setShare((prev) =>
            prev &&
            r.invitations.some(
              (i) => i.account === prev.account && i.expires === prev.expires && i.expires > Date.now(),
            )
              ? prev
              : undefined,
          );
        })
        .catch((e) => {
          if (live) fail(e.message);
        });
    void load();
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, 15000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [tick]);
  async function change(action: string, account: string, body: object, prompt: string) {
    if (busy || !window.confirm(prompt)) return;
    fail('');
    tell('');
    lock(true);
    try {
      const result = await request(action, { account, ...body, confirmed: true });
      if (result.token) {
        setShare({
          account,
          expires: result.expires,
          link: location.origin + '/hospital/review/#accept=' + result.token,
        });
      } else {
        setShare((prev) => (prev?.account === account ? undefined : prev));
        tell('操作已完成，已写入操作日志。');
      }
      refresh((n) => n + 1);
      return true;
    } catch (e) {
      fail((e as Error).message);
    } finally {
      lock(false);
    }
  }
  async function invite(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      values = new FormData(form),
      account = String(values.get('email')).trim().toLowerCase(),
      role = values.get('role') as Role;
    if (
      await change(
        'teamInvite',
        account,
        { role },
        '确认邀请 ' + account + ' 成为' + roles[role] + '？请核对收件邮箱。',
      )
    )
      form.reset();
  }
  function revoke(row: Member | Invitation) {
    const pending = 'expires' in row;
    const reason = window.prompt('请填写撤销理由（最多 300 字）')?.trim();
    if (!reason) return;
    void change(
      pending ? 'teamCancel' : 'grant',
      row.account,
      { id: row.id, role: 'none', expected: row.role, reason },
      '确认撤销 ' + row.account + ' 的' + (pending ? '邀请' : '管理权限') + '？立即生效。\n理由：' + reason,
    );
  }
  return (
    <>
      <form onSubmit={invite} className={s.panel}>
        <h2>邀请成员</h2>
        <p>
          仅主管理员可邀请和调整权限。管理员可查看医生名册、处理内容和查阅日志，审核员仅能审核作品与评论。
        </p>
        <div className={b.invite}>
          <label>
            受邀邮箱
            <input
              type="email"
              name="email"
              required
              maxLength={190}
              placeholder="输入成员的邮箱"
              autoComplete="off"
            />
          </label>
          <label>
            管理角色
            <select name="role" defaultValue="reviewer">
              <option value="reviewer">审核员</option>
              <option value="admin">管理员</option>
            </select>
          </label>
          <button disabled={busy} className={s.primary}>
            <UserPlus size={17} />
            生成邀请
          </button>
        </div>
        {share && (
          <div className={b.share}>
            <strong>请将专属链接发送至 {share.account}</strong>
            <p>
              链接仅在此处显示一次，48
              小时内有效。请核对邮箱后亲自发送，系统不会自动发信。重新生成后旧链接失效。
            </p>
            {share.link.startsWith('http://127.0.0.1:') && (
              <p>本机预览链接只能在这台电脑上打开，远程使用需要部署独立的 HTTPS 服务。</p>
            )}
            <input
              readOnly
              aria-label="专属邀请链接"
              value={share.link}
              onFocus={(e) => e.currentTarget.select()}
            />
            <div className={s.line}>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(share.link);
                    tell('已复制专属链接。');
                  } catch {
                    fail('请手动复制专属邀请链接。');
                  }
                }}
              >
                <Copy size={15} />
                复制链接
              </button>
              <a
                href={
                  'mailto:' +
                  encodeURIComponent(share.account).replace('%40', '@') +
                  '?subject=' +
                  encodeURIComponent('山甲医院管理团队邀请') +
                  '&body=' +
                  encodeURIComponent(
                    '请使用收件邮箱设置独立的管理密码并绑定 FreeOTP。链接仅供本人使用，48 小时内有效，请勿转发。\n' +
                      share.link,
                  )
                }
              >
                <Mail size={15} />
                打开邮件草稿
              </a>
              <button
                type="button"
                onClick={() => {
                  setShare(undefined);
                  tell('');
                }}
              >
                收起并隐藏链接
              </button>
            </div>
          </div>
        )}
        {notice && <p role="status">{notice}</p>}
        {error && <p role="alert">{error}</p>}
      </form>
      <section className={s.panel}>
        <div className={s.line}>
          <h2>待接受邀请 · {data?.invitations.length ?? '…'}</h2>
          <button onClick={() => refresh((n) => n + 1)}>
            <RefreshCw size={15} />
            刷新
          </button>
        </div>
        {data?.invitations.map((row) => (
          <div key={row.id} className={s.record}>
            <div>
              <strong>{row.account}</strong>
              <p>
                {roles[row.role]} ·{' '}
                {row.expires > Date.now()
                  ? new Date(row.expires).toLocaleString('zh-CN') + ' 到期'
                  : '已过期'}
              </p>
            </div>
            <div className={b.links}>
              <button
                disabled={busy}
                onClick={() =>
                  change(
                    'teamInvite',
                    row.account,
                    { id: row.id, role: row.role },
                    '重新生成 ' + row.account + ' 的邀请？旧链接和未完成的绑定将立即失效。',
                  )
                }
              >
                重新生成
              </button>
              <button disabled={busy} onClick={() => revoke(row)}>
                撤销邀请
              </button>
            </div>
          </div>
        ))}
        {!data?.invitations.length && <p>{data ? '暂无待接受邀请。' : '正在读取…'}</p>}
      </section>
      <section className={s.panel}>
        <h2>管理成员</h2>
        <div className={b.links}>
          <ShieldCheck size={18} />你 · 主管理员
        </div>
        {data?.members.map((row) => {
          const next = row.role === 'admin' ? 'reviewer' : 'admin';
          return (
            <div key={row.id} className={s.record}>
              <div>
                <strong>{row.account}</strong>
                <p>
                  {roles[row.role]} · {row.bound ? '已绑定 FreeOTP' : '旧授权未激活，请撤销后重新邀请'}
                </p>
              </div>
              <div className={b.links}>
                {!!row.bound && (
                  <button
                    disabled={busy}
                    onClick={() =>
                      change(
                        'grant',
                        row.account,
                        { id: row.id, role: next, expected: row.role },
                        '确认将 ' + row.account + ' 调整为' + roles[next] + '？当前管理会话将失效。',
                      )
                    }
                  >
                    改为{roles[next]}
                  </button>
                )}
                <button disabled={busy} onClick={() => revoke(row)}>
                  撤销权限
                </button>
              </div>
            </div>
          );
        })}
      </section>
    </>
  );
}
