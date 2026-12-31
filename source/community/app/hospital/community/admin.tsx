'use client';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowRight,
  ArrowLeft,
  KeyRound,
  LogOut,
  ShieldCheck,
  Smartphone,
  LockKeyhole,
  Eye,
  EyeOff,
} from 'lucide-react';
import { request } from './model';
import b from './console.module.css';
import s from './community.module.css';
import a from './admin.module.css';

type Session = { account: string; expires: number; role?: string };
const titles = {
  loading: '正在连接…',
  setup: '注册主管理员',
  login: '管理员与审核员登录',
  enroll: '接受管理邀请',
  bind: '绑定 FreeOTP',
  verify: '验证动态码',
  replace: '更换验证设备',
  backup: '保存恢复码',
  password: '修改管理员密码',
  desk: '管理工作台',
  offline: '暂时无法连接',
};
type Step = keyof typeof titles;
function Password({ name, label, fresh = false }: { name: string; label: string; fresh?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={name}>{label}</label>
      <div className={a.password}>
        <input
          name={name}
          id={name}
          required
          minLength={fresh ? 12 : 10}
          maxLength={128}
          type={show ? 'text' : 'password'}
          placeholder={fresh ? '至少 12 个字符' : '请输入' + label}
          autoComplete={fresh ? 'new-password' : 'current-password'}
        />
        <button type="button" aria-label={show ? '隐藏密码' : '显示密码'} onClick={() => setShow(!show)}>
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}
export function AdminGate({ children }: { children: (role: string) => ReactNode }) {
  const [step, setStep] = useState<Step>('loading'),
    [busy, setBusy] = useState(false),
    [error, fail] = useState(''),
    [notice, inform] = useState('');
  const [session, setSession] = useState<Session | null>(null);
  const [qr, setQR] = useState(''),
    [backup, setBackup] = useState(''),
    [expiry, setExpiry] = useState(0);
  const [configured, setConfigured] = useState(false);
  const [invitation, setInvitation] = useState('');
  function move(to: Step) {
    fail('');
    inform('');
    setStep(to);
    if (to !== 'bind') setQR('');
    if (to !== 'backup') setBackup('');
    if (to !== 'verify' && to !== 'bind') setExpiry(0);
  }
  useEffect(() => {
    let active = true;
    request('adminStatus')
      .then((data) => {
        if (!active) return;
        setConfigured(data.configured);
        setSession(data.session);
        if (!data.configured && !data.local) {
          move('offline');
          fail('管理员注册仅在本机开放。');
          return;
        }
        const token = /^#accept=([\w-]{43})$/.exec(location.hash)?.[1];
        if (token && !data.session && data.configured) {
          setInvitation(token);
          history.replaceState(null, '', location.pathname);
          move('enroll');
        } else {
          move(data.session ? 'desk' : data.configured ? 'login' : 'setup');
          if (token && data.session) {
            history.replaceState(null, '', location.pathname);
            fail('请先退出当前管理账号，再重新打开邀请链接。');
          }
        }
      })
      .catch(() => {
        if (active) {
          move('offline');
          fail('暂时无法连接管理服务，请稍后刷新重试。');
        }
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    function handleInvitation() {
      if (!/^#accept=[\w-]{43}$/.test(location.hash)) return;
      // An invitation may be opened in an existing login tab.
      location.reload();
    }
    window.addEventListener('hashchange', handleInvitation);
    return () => window.removeEventListener('hashchange', handleInvitation);
  }, []);
  useEffect(() => {
    if (!session && !expiry) return;
    const deadline = session?.expires || expiry;
    const expire = () => {
      setSession(null);
      move(configured ? 'login' : 'setup');
      fail('验证已过期，请重新开始。');
    };
    const timer = setTimeout(expire, Math.max(deadline - Date.now(), 0));
    const check = () => {
      if (session)
        request('adminStatus')
          .then((r) => {
            if (!r.session || r.session.account !== session.account || r.session.role !== session.role)
              expire();
          })
          .catch(() => {});
    };
    const heartbeat = setInterval(check, 15000);
    window.addEventListener('sj-admin-check', check);
    window.addEventListener('pageshow', check);
    window.addEventListener('focus', check);
    return () => {
      clearTimeout(timer);
      clearInterval(heartbeat);
      window.removeEventListener('sj-admin-check', check);
      window.removeEventListener('pageshow', check);
      window.removeEventListener('focus', check);
    };
  }, [session, expiry, configured]);
  async function logout() {
    setBusy(true);
    try {
      await request('adminLogout');
      history.replaceState(null, '', location.pathname);
      setSession(null);
      move(configured ? 'login' : 'setup');
    } catch {
      fail('暂时无法退出，请检查连接后重试。');
    } finally {
      setBusy(false);
    }
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const values = Object.fromEntries(new FormData(form)) as Record<string, string>;
    fail('');
    inform('');
    if (values.repeat && values.repeat !== (values.newPassword || values.password)) {
      fail('两次密码不一致。');
      return;
    }
    delete values.repeat;
    setBusy(true);
    try {
      if (step === 'backup') {
        move('desk');
        return;
      }
      if (step === 'password') {
        await request('adminPassword', values);
        setSession(null);
        move('login');
        inform('密码已更新，所有管理会话已退出。请使用新密码和下一枚动态码登录。');
        return;
      }
      if (step === 'bind' || step === 'verify') {
        const result = await request('adminVerify', values);
        if (location.hash === '#register' || location.hash === '#login')
          history.replaceState(null, '', location.pathname);
        setConfigured(true);
        setSession(result.session);
        move(result.backup ? 'backup' : 'desk');
        setBackup(result.backup || '');
        return;
      }
      const action =
        step === 'setup'
          ? 'adminSetup'
          : step === 'enroll'
            ? 'adminAccept'
            : step === 'replace'
              ? 'adminReplace'
              : 'adminLogin';
      const result = await request(action, {
        ...values,
        account: values.account.trim(),
        ...(step === 'enroll' ? { token: invitation } : {}),
      });
      setInvitation('');
      move(result.uri ? 'bind' : 'verify');
      setQR(result.uri || '');
      setExpiry(result.expires);
    } catch (err) {
      fail(err instanceof Error ? err.message : '请稍后重试。');
      form.querySelector<HTMLInputElement>('[name=otp]')?.select();
    } finally {
      setBusy(false);
    }
  }
  if (step === 'desk' && session)
    return (
      <main id="main" className={s.shell + ' ' + b.console}>
        <div className={b.top}>
          <div className={b.brand}>
            <span>
              <ShieldCheck size={22} />
            </span>
            山甲医院 <i /> 管理后台
          </div>
          <div className={b.account}>
            <div>
              <strong>
                {session.role === 'primary' ? '主管理员' : session.role === 'admin' ? '管理员' : '审核员'}
              </strong>{' '}
              {session.account}
              <small>
                已双重验证 ·{' '}
                {new Date(session.expires).toLocaleTimeString('zh-CN', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}{' '}
                到期
              </small>
            </div>
            <button disabled={busy} onClick={() => move('password')}>
              <KeyRound size={16} />
              修改密码
            </button>
            <button disabled={busy} onClick={logout}>
              <LogOut size={16} />
              退出管理
            </button>
          </div>
        </div>
        {error && <p role="alert">{error}</p>}
        {children(session.role || 'reviewer')}
      </main>
    );
  const enrolling = ['setup', 'enroll', 'bind', 'backup'].includes(step);
  const verifying = step === 'verify' || step === 'bind';
  const actionText = {
    setup: '下一步，绑定 FreeOTP',
    login: '下一步，验证动态码',
    enroll: '下一步，绑定 FreeOTP',
    bind: '确认绑定',
    verify: '登录管理工作台',
    replace: '验证并重新绑定',
    backup: '进入管理工作台',
    password: '更新密码并退出',
    loading: '',
    offline: '',
    desk: '',
  }[step];
  return (
    <main id="main" className={s.shell}>
      <section className={a.entry}>
        <div className={a.intro}>
          <span>
            <ShieldCheck size={22} />
            山甲医院　/　管理员
          </span>
          <h1>{enrolling ? '加入管理团队' : '欢迎回来'}</h1>
          <p>
            {enrolling
              ? configured
                ? '管理团队成员需要绑定自己的 FreeOTP，每次登录使用动态码验证。'
                : '首次注册主管理员后，可设置固定邀请码、审核作品和管理团队。'
              : '管理共创团队，审核作品与社区评论。'}
          </p>
          <ol>
            {(enrolling
              ? [configured ? '设置管理密码' : '填写邮箱与密码', '扫码绑定 FreeOTP', '离线保存恢复码']
              : ['验证邮箱与密码', '输入 FreeOTP 动态码', '进入管理工作台']
            ).map((item, i) => (
              <li key={item} data-now={i === (step === 'backup' ? 2 : verifying ? 1 : 0)}>
                <b>0{i + 1}</b>
                {item}
              </li>
            ))}
          </ol>
          <svg className={a.landscape} viewBox="0 0 460 165" preserveAspectRatio="none" aria-hidden="true">
            <circle cx="370" cy="55" r="29" fill="#fff" opacity=".87" />
            <path d="M0 99 Q60 81 113 103 T240 76 T360 89 T460 52 V165 H0Z" fill="#c3dafa" opacity=".64" />
            <path d="M0 122 Q64 77 150 111 T305 105 T460 82 V165 H0Z" fill="#a0c7f0" opacity=".52" />
            {Array.from({ length: 15 }, (_, i) => (
              <path
                key={i}
                d={
                  'M-5 ' +
                  (95 + 5 * i) +
                  ' Q98 ' +
                  (61 + i * 7) +
                  ' 175 ' +
                  (117 + i * 4) +
                  ' T334 ' +
                  (113 + 4 * i) +
                  ' T468 ' +
                  (107 + 6 * i)
                }
                stroke="#fff"
                opacity=".66"
                fill="none"
              />
            ))}
          </svg>
          <small>
            <LockKeyhole size={14} /> 仅限授权成员　·　会话有效期 1 小时
          </small>
        </div>
        <form className={s.panel + ' ' + a.form} onSubmit={submit} key={step}>
          <h2>{titles[step]}</h2>
          {step === 'login' && <p>仅限管理团队登录。首次加入请打开主管理员发给你的专属邀请链接。</p>}
          {step === 'setup' && <p>仅限本机首次设置。完成后，只有主管理员可以邀请新成员。</p>}
          {step === 'enroll' && <p>输入受邀邮箱，设置独立的管理密码。请勿复用其他账号的密码。</p>}
          {step === 'offline' && (
            <button type="button" onClick={() => location.reload()}>
              重新连接
            </button>
          )}
          {['setup', 'login', 'enroll', 'replace'].includes(step) && (
            <label>
              {step === 'enroll' ? '受邀邮箱' : '管理员邮箱'}
              <input
                type="email"
                name="account"
                required
                minLength={3}
                maxLength={190}
                autoComplete="username"
                placeholder="请输入邮箱地址"
              />
            </label>
          )}
          {['setup', 'login', 'enroll', 'replace', 'password'].includes(step) && (
            <Password
              name="password"
              fresh={step === 'setup' || step === 'enroll'}
              label={step === 'password' ? '当前密码' : step === 'enroll' ? '设置管理密码' : '管理员密码'}
            />
          )}
          {step === 'password' && <Password fresh name="newPassword" label="新密码" />}
          {(step === 'setup' || step === 'enroll' || step === 'password') && (
            <Password fresh name="repeat" label="确认密码" />
          )}
          {step === 'replace' && (
            <>
              <label>
                恢复码
                <input name="recovery" required autoComplete="off" placeholder="输入绑定时保存的恢复码" />
              </label>
              <p>验证后请用新设备扫码。新设备绑定成功后，原设备、旧恢复码和所有旧管理会话失效。</p>
            </>
          )}
          {step === 'bind' && qr && (
            <>
              <p>用手机打开 FreeOTP，点扫码按钮添加「Shanjia Hospital」。请勿截图或分享二维码。</p>
              <div className={a.qr}>
                <QRCodeSVG value={qr} size={202} marginSize={4} level="M" title="FreeOTP 绑定二维码" />
              </div>
              <details>
                <summary>无法扫码？手动输入密钥</summary>
                <code>{new URL(qr).searchParams.get('secret')}</code>
                <p>选择 TOTP · SHA1 · 6 位 · 30 秒。</p>
              </details>
            </>
          )}
          {(verifying || step === 'password') && (
            <>
              <label>
                <span>
                  <Smartphone size={16} /> FreeOTP 动态码
                </span>
                <input
                  name="otp"
                  className={a.otp}
                  type="text"
                  required
                  pattern="[0-9]{6}"
                  maxLength={6}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="000000"
                />
              </label>
              <p>动态码每 30 秒更新，仅可使用一次。{verifying ? '请在 5 分钟内完成验证。' : ''}</p>
            </>
          )}
          {step === 'backup' && (
            <>
              <p>
                绑定成功。恢复码只显示一次。请将它保存在密码管理器或其他安全位置，换手机时需要同时提供邮箱、密码和恢复码。
              </p>
              <code className={a.backup}>{backup}</code>
              <label className={s.check}>
                <input type="checkbox" required />
                我已安全保存恢复码
              </label>
            </>
          )}
          {notice && <p role="status">{notice}</p>}
          {error && <p role="alert">{error}</p>}
          {actionText && (
            <button disabled={busy} className={s.primary}>
              {busy ? '请稍候…' : actionText}
              <ArrowRight size={17} />
            </button>
          )}
          {step === 'login' && (
            <button type="button" disabled={busy} onClick={() => move('replace')}>
              换手机或丢失验证器？使用恢复码
            </button>
          )}
          {(step === 'replace' || step === 'enroll' || step === 'password' || verifying) && (
            <button
              type="button"
              disabled={busy}
              onClick={() => (step === 'password' ? move('desk') : verifying ? logout() : move('login'))}
            >
              <ArrowLeft size={16} />
              返回
            </button>
          )}
        </form>
      </section>
    </main>
  );
}
