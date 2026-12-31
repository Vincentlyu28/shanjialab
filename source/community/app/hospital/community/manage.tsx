'use client';
import { useState, useEffect, type FormEvent } from 'react';
import { request } from './model';
import s from './community.module.css';
import c from './creator.module.css';
import a from './admin.module.css';
export function InviteSettings() {
  const [code, setCode] = useState<string>(),
    [note, tell] = useState(''),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    request('inviteStatus')
      .then((r) => setCode(r.invite))
      .catch((e) => tell(e.message));
  }, []);
  async function change(invite: string, disable = false) {
    if (
      busy ||
      !confirm(
        disable
          ? '确定暂停新注册？已有账号仍可登录。'
          : '确认设置固定邀请码？旧码将立即失效，已有账号不受影响。',
      )
    )
      return;
    setBusy(true);
    try {
      const result = await request('inviteConfigure', { invite, disable, confirmed: true });
      setCode(result.invite);
      tell(disable ? '已暂停新注册。' : '已保存，可复制给受邀医生。');
    } catch (e) {
      tell((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={s.panel}>
      <h2>固定邀请码</h2>
      <p>一个邀请码可供多人免费注册，长期有效。仅向受邀人提供，请勿公开发布。</p>
      {code !== undefined && (
        <>
          <div className={s.actions}>
            {code ? (
              <>
                <strong>{code}</strong>
                <button
                  onClick={() =>
                    navigator.clipboard
                      .writeText(code)
                      .then(() => tell('已复制邀请码。'))
                      .catch(() => tell('请手动复制。'))
                  }
                >
                  复制邀请码
                </button>
                <button disabled={busy} onClick={() => change('', true)}>
                  停用
                </button>
              </>
            ) : (
              <p>尚未启用，请先设置一个固定邀请码。</p>
            )}
          </div>
          <form
            key={code}
            className={s.control}
            onSubmit={(e: FormEvent<HTMLFormElement>) => {
              e.preventDefault();
              void change(String(new FormData(e.currentTarget).get('invite')));
            }}
          >
            <label>
              设置新邀请码
              <input
                required
                name="invite"
                autoComplete="off"
                minLength={6}
                maxLength={64}
                placeholder="6–64 位字母、数字、短横线或下划线"
              />
            </label>
            <button className={s.primary} disabled={busy}>
              保存固定邀请码
            </button>
          </form>
        </>
      )}
      <p role="status">{note}</p>
    </section>
  );
}
type Row = { id: string; alias: string; name: string; version: number; created: number; body: string };
export function Comments({ changed }: { changed: () => void }) {
  const [rows, set] = useState<Row[]>([]);
  const [query, search] = useState('');
  const [msg, show] = useState('');
  const [busy, lock] = useState(false);
  const [epoch, refresh] = useState(0);
  useEffect(() => {
    let active = true;
    const load = () =>
      request('commentsQueue')
        .then((data) => {
          if (active) set(data);
        })
        .catch((e) => {
          if (active) show(e.message);
        });
    void load();
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, 6000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [epoch]);
  async function handle(r: Row, decision: string) {
    if (busy || !window.confirm('确认' + (decision === 'approved' ? '通过' : '退回') + '这条评论？')) return;
    lock(true);
    show('');
    try {
      await request('moderate', { id: r.id, decision, confirmed: true });
      changed();
      refresh((n) => n + 1);
      show('处理完成。');
    } catch (e) {
      show(e instanceof Error ? e.message : '处理失败');
    } finally {
      lock(false);
    }
  }
  const visible = rows.filter((r) =>
    [r.name, r.alias, r.body].join(' ').toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <section className={s.history + ' ' + a.records}>
      <div className={s.line}>
        <h2>待审核评论</h2>
        <button onClick={() => refresh((n) => n + 1)}>刷新</button>
      </div>
      {msg && <p role="status">{msg}</p>}
      <div className={a.filter}>
        <input
          type="search"
          aria-label="搜索记录"
          placeholder="搜索作品、昵称或评论"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </div>
      {!visible.length && <p>{query ? '没有匹配的记录。' : '没有待审核评论。'}</p>}
      {visible.map((r) => (
        <div key={r.id} className={s.record}>
          <div>
            <h3>
              {r.name} · V{r.version} · {r.alias}
            </h3>
            <p>{r.body}</p>
            <small>{new Date(r.created).toLocaleString('zh-CN')}</small>
          </div>
          <div className={s.actions}>
            <button disabled={busy} onClick={() => handle(r, 'approved')}>
              通过评论
            </button>
            <button disabled={busy} onClick={() => handle(r, 'returned')}>
              退回评论
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}
