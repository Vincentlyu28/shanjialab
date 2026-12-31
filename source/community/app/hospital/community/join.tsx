'use client';
import { Back } from './back';
import { useState, useEffect, type FormEvent } from 'react';
import {
  ArrowRight,
  Ticket,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  Moon,
  Sun,
  Activity,
  ChevronRight,
  FilePlus2,
  Star,
  LogOut,
  Stethoscope,
  CircleHelp,
  PencilLine,
  UserRound,
  Cake,
  CalendarDays,
  NotebookPen,
  Plus,
  ChevronDown,
  PenLine,
  Video,
  ShieldCheck,
  ArrowUpRight,
} from 'lucide-react';
import { agreementVersion, request, statuses, type Doctor, type Entry } from './model';
import { useDoctor, Numbers, Replies, Preview } from './display';
import { Frame } from './frame';
import s from './community.module.css';
import c from './access.module.css';
import d from './desk.module.css';
import { Pangolin } from './pangolin';

function Aurora() {
  return (
    <div className={s.aurora} aria-hidden="true">
      <i />
      <i />
      <svg viewBox="0 0 1200 730" preserveAspectRatio="xMidYMid slice">
        {Array.from({ length: 36 }, (_, i) => (
          <path
            key={i}
            fill="none"
            stroke="currentColor"
            strokeWidth=".8"
            opacity={0.18 + i * 0.009}
            d={
              'M -40 ' +
              (475 + i * 9) +
              ' Q 210 ' +
              (230 + i * 10) +
              ' 520 ' +
              (490 + i * 6) +
              ' T 990 ' +
              (440 + i * 3) +
              ' T 1400 ' +
              (210 + i * 5)
            }
          />
        ))}
        {[
          [160, 180],
          [870, 100],
          [290, 500],
          [760, 575],
          [1040, 330],
          [510, 130],
          [890, 380],
          [100, 365],
          [995, 200],
          [640, 620],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 3 === 1 ? 2.4 : 1.2} fill="white" />
        ))}
      </svg>
    </div>
  );
}
function salutation(name: string) {
  const surname = ['欧阳', '司马', '诸葛', '上官', '夏侯', '慕容', '东方', '皇甫'].find((s) =>
    name.startsWith(s),
  );
  return (surname || (/^[\u3400-\u9fff]/.test(name) ? name.slice(0, 1) : name.split(/\s+/).pop())) + '医生';
}
function Welcome({ doctor, finish }: { doctor: Doctor; finish: () => void }) {
  useEffect(() => {
    const timer = setTimeout(finish, matchMedia('(prefers-reduced-motion: reduce)').matches ? 2400 : 5500);
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish();
    };
    window.addEventListener('keydown', escape);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', escape);
    };
  }, []);
  const greeting = doctor.name
    ? '欢迎，' + salutation(doctor.name)
    : doctor.alias
      ? '欢迎，' + doctor.alias
      : '欢迎加入山甲医院';
  return (
    <main className={s.welcome} id="main">
      <Aurora />
      <div className={s.signature}>山甲医院　 /　 山甲医生</div>
      <div className={s.greeting}>
        <h1 aria-label={greeting}>
          {Array.from(greeting).map((c, i) => (
            <span aria-hidden="true" key={i} style={{ animationDelay: i * 0.115 + 0.2 + 's' }}>
              {c}
            </span>
          ))}
        </h1>
        <p>
          每次相见，见证 AI 走近临床。
          <br />
          每次共创，让同行多一件好工具。
        </p>
      </div>
      <button onClick={finish}>
        进入工作台 <ArrowRight size={20} />
      </button>
    </main>
  );
}
const options = { login: '登录', register: '邀请码注册' };
type Mode = keyof typeof options;
function accessTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem('hospital-access-theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {}
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}
function Access({ enter }: { enter: (d: Doctor) => void }) {
  const [theme, setTheme] = useState(accessTheme);
  const [secretFocus, setSecretFocus] = useState(false);
  const [revealed, reveal] = useState(false);
  const [mode, setMode] = useState<Mode>('login');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const registering = mode === 'register';
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const syncTheme = () => setTheme(accessTheme());
    media.addEventListener('change', syncTheme);
    const syncMode = () => {
      setMode(['#apply', '#register'].includes(location.hash) ? 'register' : 'login');
      setError('');
      reveal(false);
      setSecretFocus(false);
    };
    syncMode();
    window.addEventListener('hashchange', syncMode);
    return () => {
      media.removeEventListener('change', syncTheme);
      window.removeEventListener('hashchange', syncMode);
    };
  }, []);
  function switchMode(next: Mode) {
    setError('');
    reveal(false);
    setSecretFocus(false);
    location.hash = next;
  }
  const dark = theme === 'dark';
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (mode === 'register' && data.password !== data.repeat) {
      setError('两次密码输入不一致。');
      return;
    }
    delete data.repeat;
    setBusy(true);
    setError('');
    try {
      await request(mode, {
        ...data,

        terms: data.terms ? agreementVersion : undefined,
      });

      const { doctor } = await request('me');
      if (!doctor) throw Error('请允许本站使用登录 Cookie。');
      enter(doctor);
    } catch (err) {
      setError(err instanceof Error ? err.message : '请稍后重试。');
    } finally {
      setBusy(false);
    }
  }
  return (
    <main id="main" className={c.page} data-theme={theme}>
      <header className={c.top}>
        <a className={c.brand} href="/hospital/">
          <img src="/assets/shanjia-logo.png" width="56" height="36" alt="" />
          山甲医院
        </a>
        <Back className={c.back} fallback="/doctors/" />
        <button
          className={c.switcher}
          type="button"
          title={dark ? '切换至浅色模式' : '切换至深色模式'}
          aria-label={dark ? '切换至浅色模式' : '切换至深色模式'}
          onClick={() => {
            const next = dark ? 'light' : 'dark';
            setTheme(next);
            try {
              localStorage.setItem('hospital-access-theme', next);
            } catch {}
          }}
        >
          {dark ? <Sun size={19} /> : <Moon size={19} />}
        </button>
      </header>
      <div className={c.layout}>
        <div className={c.scene}>
          <Pangolin privateMode={secretFocus || revealed} />
        </div>
        <form
          key={mode}
          className={c.panel}
          onSubmit={send}
          onFocus={(e) => setSecretFocus(['password', 'repeat', 'invite'].includes(e.target.name))}
          onBlur={() => setSecretFocus(false)}
        >
          <div className={c.heading}>
            <div>
              <Activity size={19} strokeWidth={2.4} />
              山甲医生
            </div>
            <h1>{mode === 'login' ? '欢迎回来' : '山甲医生注册'}</h1>
            {registering && <p>向管理员索取固定邀请码，绑定邮箱和密码免费加入。</p>}
            {mode === 'login' && <p>登录山甲医生账号，继续你的共创之旅。</p>}
          </div>
          <div className={c.tabs}>
            {(Object.keys(options) as Mode[]).map((k) => (
              <button
                key={k}
                disabled={busy}
                type="button"
                aria-pressed={mode === k}
                onClick={() => {
                  if (mode !== k) switchMode(k);
                }}
              >
                {options[k]}
              </button>
            ))}
          </div>
          {registering && (
            <label>
              固定邀请码
              <span className={c.control}>
                <Ticket size={18} />
                <input
                  required
                  name="invite"
                  autoComplete="off"
                  maxLength={64}
                  placeholder="输入管理员提供的邀请码"
                />
              </span>
            </label>
          )}
          <label>
            登录邮箱
            <span className={c.control}>
              <Mail size={18} />
              <input
                name="email"
                readOnly={registering && busy}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
                type="email"
                maxLength={190}
                required
                autoComplete="username"
                placeholder="请输入邮箱地址"
              />
            </span>
          </label>

          {registering && (
            <label>
              公开昵称（选填）
              <input name="alias" maxLength={32} placeholder="留空自动生成，之后可以修改" />
            </label>
          )}
          <div className={c.field}>
            <label htmlFor="sj-password">密码</label>
            <span className={c.control}>
              <LockKeyhole size={18} />
              <input
                id="sj-password"
                name="password"
                required
                minLength={10}
                maxLength={128}
                type={revealed ? 'text' : 'password'}
                placeholder={mode === 'login' ? '请输入密码' : '至少 10 个字符'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
              <button
                type="button"
                className={c.eye}
                aria-label={revealed ? '隐藏密码' : '显示密码'}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => reveal((v) => !v)}
              >
                {revealed ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
          </div>
          {mode === 'register' && (
            <label>
              确认密码
              <input
                name="repeat"
                required
                minLength={10}
                maxLength={128}
                type="password"
                autoComplete="new-password"
              />
            </label>
          )}
          {mode === 'register' && (
            <label className={c.check}>
              <input required name="terms" type="checkbox" />
              <span>
                我已年满 18 岁，已阅读并同意
                <a target="_blank" rel="noopener" href="/hospital/terms/">
                  《共创须知与个人信息说明》
                </a>
                ，同意在医生名录公开昵称，邮箱仅用于账号登录与管理。
              </span>
            </label>
          )}
          {error && <p role="alert">{error}</p>}
          <button className={c.primary} disabled={busy}>
            {busy ? '处理中…' : mode === 'login' ? '登录山甲医生' : '免费注册并登录'} <ArrowRight size={17} />
          </button>
          {mode === 'login' && (
            <p className={c.hint}>
              还没有账号？
              <button type="button" disabled={busy} onClick={() => switchMode('register')}>
                山甲医生注册 <ArrowUpRight size={15} />
              </button>
            </p>
          )}
        </form>
      </div>
      <footer className={c.bottom}>
        <a href="/hospital/review/" style={{ marginRight: 20 }}>
          管理员登录
        </a>
        <a href="/hospital/terms/" target="_blank" rel="noopener">
          <ShieldCheck size={15} />
          共创须知与个人信息说明
        </a>
      </footer>
    </main>
  );
}

function editLink(r: Entry) {
  return (r.medium ? '/hospital/compose/?id=' : '/hospital/submit/?id=') + r.id;
}
function Identity({ doctor, live, home }: { doctor: Doctor; live: number; home: string }) {
  const half = Math.min(10, 1 + live);
  const title = half < 3 ? '共创初行者' : half < 6 ? '同行贡献者' : '共创引领者';
  const [visible, reveal] = useState(false);
  const [account, domain] = doctor.email.split('@');
  return (
    <div className={d.cards}>
      <section className={d.pass}>
        <svg className={d.scenery} viewBox="0 0 580 316" preserveAspectRatio="none" aria-hidden>
          <g fill="#fff" opacity=".87">
            <path d="M322 74a18 17 0 0 1 18-13a26 26 0 0 1 49 2a16 16 0 0 1 17 11Z" />
            <path d="M500 120a13 13 0 0 1 14-11a23 22 0 0 1 41 0a15 15 0 0 1 15 11Z" />
          </g>
          <path d="M110 256Q243 206 324 221T501 188T580 165V316H0Z" fill="#b5e1e5" />
          <path d="M0 222Q93 210 197 248T426 228T580 201V316H0Z" fill="#9ed8c7" />
          <path d="M0 255Q90 236 219 280T455 268T580 253V316H0Z" fill="#cff1d8" />
          <path d="M0 284Q101 250 219 293T481 307T580 278V316H0Z" fill="#eaf9dd" />
          <g stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none">
            <path d="M523 43v13m-6.5-6.5h13m-205 84v10m-5-5h10M389 29v8m-4-4h8" />
          </g>
        </svg>
        <div className={d.pet}>
          <Pangolin privateMode={false} />
        </div>
        <div className={d.brand}>
          <Stethoscope size={19} /> 山甲医生 <span> · </span> 身份卡
        </div>
        <div className={d.person}>
          <h2>{doctor.alias || doctor.name || '山甲医生'}</h2>
          <p>
            {[doctor.hospital, doctor.specialty].filter(Boolean).join(' · ') ||
              '可在编辑资料中补充医院和专科'}
          </p>
        </div>
        <div className={d.grade}>
          <div className={d.stars} aria-label={half / 2 + ' 星'}>
            {[0, 2, 4, 6, 8].map((n) => (
              <span key={n}>
                <Star size={18} fill="currentColor" />
                {n < half && (
                  <Star
                    size={18}
                    fill="currentColor"
                    style={{ clipPath: n + 1 === half ? 'inset(0 50% 0 0)' : undefined }}
                  />
                )}
              </span>
            ))}
          </div>
          <b>{half / 2} 星</b>
          <span>{title}</span>
          <details>
            <summary aria-label="星阶说明">
              <CircleHelp size={15} />
            </summary>
            <p>加入时为半星，每件在架作品增加半星，最高五星。星阶仅记录共创贡献，与医疗资质无关。</p>
          </details>
        </div>
        <div className={d.serial}>ID　{doctor.id.slice(0, 8).toUpperCase()}</div>
      </section>
      <section className={d.info}>
        <header>
          <h2>个人资料</h2>
          <span>
            <LockKeyhole size={13} />
            仅本人可见
          </span>
          <a href={home + '#edit'}>
            <PencilLine size={15} />
            编辑资料
          </a>
        </header>
        <dl>
          <div>
            <dt>
              <UserRound size={17} />
              姓名
            </dt>
            <dd>{doctor.name || '未填写'}</dd>
          </div>
          <div>
            <dt>
              <Mail size={17} />
              登录邮箱
            </dt>
            <dd className={d.email}>
              <span>{visible ? doctor.email : account.slice(0, 2) + '••••@' + domain}</span>
              <button
                type="button"
                aria-label={visible ? '隐藏邮箱' : '显示邮箱'}
                aria-pressed={visible}
                onClick={() => reveal(!visible)}
              >
                {visible ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </dd>
          </div>
          <div className={d.pair}>
            <dt>
              <Cake size={17} />
              年龄
            </dt>
            <dd>{doctor.age ? doctor.age + ' 岁' : '未填写'}</dd>
            <dt>性别</dt>
            <dd>{doctor.gender || '未填写'}</dd>
          </div>
          <div>
            <dt>
              <CalendarDays size={17} />
              加入日期
            </dt>
            <dd>
              {new Date(doctor.created).toLocaleDateString('zh-CN', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
function Dashboard({ doctor }: { doctor: Doctor }) {
  const [rows, setRows] = useState<Entry[]>([]);
  const [error, setError] = useState('');
  const [previewId, setPreviewId] = useState('');
  const preview = rows.find((row) => row.id + '-' + row.version === previewId);
  function show(row?: Entry) {
    if (row) {
      const hash = new URLSearchParams(location.hash.slice(1));
      hash.set('preview', row.id + '-' + row.version);
      location.hash = hash.toString();
    } else if (history.length > 1) history.back();
    else location.replace('#tab=all');
  }
  const [saved, setSaved] = useState<{ id: string; name: string; version: number; kind: string }[]>([]);
  const [tab, changeTab] = useState('all');
  function setTab(next: string) {
    location.hash = 'tab=' + next;
  }
  useEffect(() => {
    const read = () => {
      const hash = new URLSearchParams(location.hash.slice(1));
      changeTab(hash.get('tab') || 'all');
      setPreviewId(hash.get('preview') || '');
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const [items, stars] = await Promise.all([request('mine'), request('saved')]);
        if (active) {
          setRows(items);
          setSaved(stars);
          setError('');
        }
      } catch (e) {
        if (active) {
          setRows([]);
          setSaved([]);
          setError(e instanceof Error ? e.message : '无法加载');
        }
      }
    };
    refresh();
    const timer = setInterval(() => {
      if (!document.hidden) refresh();
    }, 6000);
    window.addEventListener('focus', refresh);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [doctor.id]);
  const home = '/hospital/profile/?id=' + doctor.profileId;
  const [failure, fail] = useState('');
  const [working, work] = useState(false);
  async function recall(r: Entry, edit: boolean) {
    const title = '「' + r.name + '」 V' + r.version;
    const reason = window
      .prompt('请填写撤回 ' + title + ' 的原因（1–300 字，将记录在操作日志中）', edit ? '修改后重新送审' : '')
      ?.trim();
    if (reason === undefined) return;
    if (!reason || reason.length > 300) {
      fail('撤回原因需要 1–300 字。');
      return;
    }
    if (
      !window.confirm(
        '确定撤回' +
          title +
          (edit ? '并继续修改' : '') +
          '？\n' +
          (r.status === 'approved' ? '该版会立即停止公开展示。' : '只撤回此待审版，已展示版本保持不变。') +
          '\n原因：' +
          reason,
      )
    )
      return;
    work(true);
    fail('');
    try {
      await request('recall', { id: r.id, version: r.version, expected: r.status, confirmed: true, reason });
      if (edit) location.assign(editLink(r));
      else {
        setRows(await request('mine'));
        setTab('withdrawn');
      }
    } catch (e) {
      fail(e instanceof Error ? e.message : '请重试');
    } finally {
      work(false);
    }
  }
  const live = rows.filter((r) => r.status === 'approved').length;
  const visible = rows.filter((r) => tab === 'all' || tab === r.status);
  return (
    <Frame
      title=""
      doctors
      toolbar={
        <div className={d.utility}>
          <a href="/hospital/review/">
            <ShieldCheck size={17} />
            管理员入口
          </a>
          <button
            onClick={async () => {
              try {
                await request('logout');
                location.replace('/hospital/join/');
              } catch {
                setError('退出失败，请重试。');
              }
            }}
          >
            <LogOut size={16} />
            退出登录
          </button>
        </div>
      }
    >
      <div className={d.heading}>
        <h1>我的工作台</h1>
        <a href={home}>
          我的主页 <ArrowUpRight size={17} />
        </a>
      </div>
      <Identity key={doctor.profileId} doctor={doctor} live={live} home={home} />
      <section className={s.history + ' ' + d.history}>
        <div className={d.headRow}>
          <h2>我的共创</h2>
          <span>
            在架 {live} 件　·　共 {rows.length} 次提交
          </span>
          <nav aria-label="创作管理">
            <a href="/hospital/drafts/">
              <NotebookPen size={17} />
              草稿箱
            </a>
            <a href={home + '#messages'}>
              <Mail size={17} />
              我的私信
            </a>
            <details
              className={d.newWork}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false;
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.currentTarget.open = false;
                  e.currentTarget.querySelector('summary')?.focus();
                }
              }}
            >
              <summary>
                <Plus size={18} />
                新增作品
                <ChevronDown size={15} />
              </summary>
              <div>
                <a href="/hospital/compose/?type=post">
                  <PenLine size={16} />
                  写说说
                </a>
                <a href="/hospital/compose/?type=video">
                  <Video size={16} />
                  发布视频
                </a>
                <a href="/hospital/submit/">
                  <FilePlus2 size={16} />
                  提交我的工具
                </a>
              </div>
            </details>
          </nav>
        </div>
        <div className={d.tabs}>
          {Object.entries({
            all: '全部投稿',
            pending: '待审核',
            approved: '已展示',
            returned: '退回修改',
            withdrawn: '已撤回',
            saves: '我的收藏',
            follows: '我的关注',
          }).map(([id, label]) => (
            <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>
        {error && <p role="alert">{error}</p>}
        {failure && <p role="alert">{failure}</p>}
        {tab === 'saves' || tab === 'follows' ? (
          <>
            {!saved.some((r) => r.kind === tab) && <p>还没有记录，去工具广场看看吧。</p>}
            {saved
              .filter((r) => r.kind === tab)
              .map((r) => (
                <a
                  key={r.kind + r.id}
                  href={(r.kind === 'follows' ? '/hospital/profile/?id=' : '/hospital/tool/?id=') + r.id}
                >
                  {r.name}
                  {r.version && ' · V' + r.version} <ArrowUpRight size={16} />
                </a>
              ))}
          </>
        ) : (
          <>
            {!visible.length && <p>暂无投稿记录。提交后可在此查看审核进度、每个版本的互动和评论。</p>}
            {visible.map((r) => (
              <details key={r.id + r.version} className={s.revision}>
                <summary>
                  {r.image ? (
                    <img alt="" className={d.thumb} src={r.image} />
                  ) : (
                    <i className={d.thumb}>
                      {r.medium === 'post' ? (
                        <PenLine size={20} />
                      ) : r.medium === 'video' ? (
                        <Video size={21} />
                      ) : (
                        <Stethoscope size={20} />
                      )}
                    </i>
                  )}
                  <strong>
                    {r.name}
                    <small>V{r.version}</small>
                  </strong>
                  <span>
                    <time>{new Date(r.created).toLocaleDateString('zh-CN')}</time>
                    <b data-state={r.status}>{statuses[r.status]}</b>
                  </span>
                  <ChevronRight size={18} />
                </summary>
                {r.reason && <p>处理说明　{r.reason}</p>}
                <Numbers stats={r.stats} />
                <Replies stats={r.stats} />
                <div className={s.actions}>
                  <button onClick={() => show(r)}>查看投稿详情</button>
                  {r.status === 'approved' && <a href={'/hospital/tool/?id=' + r.id}>查看在架页面 ↗</a>}
                  {(r.status === 'approved' || r.status === 'pending') && (
                    <button disabled={working} onClick={() => recall(r, false)}>
                      撤回此版本
                    </button>
                  )}
                  {r.status === 'pending' && (
                    <button disabled={working} onClick={() => recall(r, true)}>
                      撤回并修改
                    </button>
                  )}
                  {r.status !== 'pending' && !rows.some((o) => o.id === r.id && o.version > r.version) && (
                    <a
                      onClick={(e) => {
                        if (!window.confirm('确定修改「' + r.name + '」并创建新版本？提交后需重新审核。'))
                          e.preventDefault();
                      }}
                      href={editLink(r)}
                    >
                      {r.status === 'returned' ? '修改重投' : '修改作品'}
                    </a>
                  )}
                </div>
              </details>
            ))}
            <details className={d.rules}>
              <summary>统计说明</summary>
              <p>
                按版本统计。喜欢和收藏随作品更新保留，关注与粉丝数按作者统计。浏览、工具打开和分享按账号或浏览器每日去重，分享包含复制链接与调用系统分享。评论仅统计审核通过的内容。
              </p>
            </details>
          </>
        )}
        <a href="/hospital/#hospital-directory">
          浏览工具广场 <ArrowRight size={15} />
        </a>
      </section>
      {preview && <Preview item={preview} close={() => show(undefined)} />}
    </Frame>
  );
}
function afterLogin() {
  const to = new URLSearchParams(location.search).get('next') || '';
  return /^\/hospital\/(submit|compose)\/(\?[^#]*)?$/.test(to) ? to : '/hospital/join/';
}
export default function Join() {
  const { doctor, error } = useDoctor();
  const [entered, setEntered] = useState<Doctor>();
  if (entered) return <Welcome doctor={entered} finish={() => location.replace(afterLogin())} />;
  if (doctor === undefined)
    return (
      <main id="main" className={c.loading}>
        <p role="status">{error || '正在读取账号…'}</p>
        {error && <a href="/hospital/join/">重新连接</a>}
      </main>
    );
  return doctor ? <Dashboard doctor={doctor} /> : <Access enter={setEntered} />;
}
