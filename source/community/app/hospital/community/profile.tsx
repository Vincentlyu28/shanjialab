'use client';
import { useState, useEffect } from 'react';
import { Avatar, Landscape } from './directory';
import { ProfileEditor } from './profile-editor';
import { ThumbsUp, Heart, Bookmark, Mail, UserPlus, Check } from 'lucide-react';
import { Frame } from './frame';
import { request, type Entry } from './model';
import { useDoctor } from './display';
import c from './creator.module.css';
import s from './community.module.css';
type Work = Entry & {
  hearts: number;
  hearted: boolean;
  likes: number;
  saves: number;
  liked: boolean;
  saved: boolean;
};
type Profile = {
  profileId: string;
  alias: string;
  bio: string;
  mine: boolean;
  legacy: boolean;
  logged: boolean;
  fans: number;
  following: number;
  likes: number;
  saves: number;
  followed: boolean;
  works: Work[];
  library: string;
  avatar?: string;
  background?: string;
};
type MailItem = {
  profileId: string;
  alias: string;
  id: number;
  sent: boolean;
  created: number;
  body: string;
};
export function ProfilePage() {
  const { doctor } = useDoctor();
  const [p, set] = useState<Profile>();
  const [category, filter] = useState('all');
  const [tab, change] = useState('');
  const [note, tell] = useState('');
  const [busy, lock] = useState(false);
  const [messages, inbox] = useState<MailItem[]>([]);
  const [tick, reload] = useState(0);
  const [back, go] = useState('');
  useEffect(() => {
    set(undefined);
    change('');
    inbox([]);
    tell('');
  }, [doctor?.profileId, doctor === null]);
  useEffect(() => {
    let active = true;
    let epoch = 0;
    const read = async () => {
      const seq = ++epoch;
      try {
        const profileId = new URLSearchParams(location.search).get('id') || doctor?.profileId;
        if (!profileId) {
          if (doctor === null) tell('请先登录或从作品进入作者主页。');
          return;
        }
        const hash = new URLSearchParams(location.hash.slice(1));
        const data = await request('profile', { profileId, library: hash.get('library') });
        if (!active || seq !== epoch) return;
        set(data);
        filter(hash.get('type') || 'all');
        go(hash.get('return') || '');
        if (data.mine && hash.has('messages')) {
          const list = await request('inbox');
          if (active && seq === epoch) inbox(list);
        }
        if (active && seq === epoch)
          change(
            data.mine
              ? hash.has('messages')
                ? 'messages'
                : hash.has('edit')
                  ? 'edit'
                  : ''
              : hash.has('contact')
                ? 'contact'
                : '',
          );
      } catch (e) {
        if (active && seq === epoch) {
          inbox([]);
          change('');
          tell(e instanceof Error ? e.message : '加载失败');
        }
      }
    };
    void read();
    const refresh = setInterval(() => {
      if (!document.hidden && !/^#(edit|messages|contact)/.test(location.hash)) void read();
    }, 12000);
    window.addEventListener('hashchange', read);
    window.addEventListener('focus', read);
    return () => {
      clearInterval(refresh);
      active = false;
      window.removeEventListener('hashchange', read);
      window.removeEventListener('focus', read);
    };
  }, [doctor?.profileId, doctor === null, tick]);
  async function run(action: string, params: object, text = '') {
    if (busy || !p) return false;
    lock(true);
    tell('');
    try {
      await request(action, {
        ...params,
        profileId: p.profileId,
        sender: doctor?.profileId,
        confirmed: true,
      });
      if (action === 'editProfile' || action === 'message') {
        if (action === 'editProfile' && back) {
          location.assign('/hospital/tool/?id=' + encodeURIComponent(back));
          return true;
        }
        location.replace('#works');
      }
      tell(text);
      reload((n) => n + 1);
      return true;
    } catch (e) {
      tell(e instanceof Error ? e.message : '请重试');
    } finally {
      lock(false);
    }
  }
  function react(w: Work, kind: 'likes' | 'saves' | 'hearts') {
    if (!p?.logged) {
      location.assign('/hospital/join/');
      return;
    }
    void run('activity', {
      id: w.id,
      version: w.version,
      kind,
      on: !(kind === 'hearts' ? w.hearted : kind === 'likes' ? w.liked : w.saved),
    });
  }
  return (
    <Frame title="" doctors>
      {!p ? (
        <p role="status">{note || '正在读取个人首页…'}</p>
      ) : (
        <>
          <div className={c.profile}>
            <Landscape background={p.background} />
            <header className={c.hero}>
              <Avatar person={p} />
              <div className={c.about}>
                <small>山甲医生　/　个人主页</small>
                <h1>{p.alias || (p.mine ? '待设置个人昵称' : '作品作者')}</h1>
                <p>{p.bio || (p.mine ? '用一句话介绍你关注的方向。' : '还没有填写个人简介。')}</p>
              </div>
              <div className={c.stats}>
                {[
                  ['粉丝', p.fans],
                  ['关注', p.following],
                  ['获赞', p.likes],
                  ['被收藏', p.saves],
                ].map(([k, n]) => (
                  <div key={k}>
                    <b>{n}</b>
                    {k}
                  </div>
                ))}
              </div>
              <div className={c.links}>
                {p.mine ? (
                  <>
                    <a href="#edit">编辑资料</a>
                    <a href="/hospital/drafts/">草稿箱</a>
                    <a href="#messages">
                      <Mail size={17} />
                      我的私信
                    </a>
                    <a href="/hospital/join/">投稿记录</a>
                  </>
                ) : !p.logged ? (
                  <a href="/hospital/join/">登录后关注与联系</a>
                ) : (
                  <>
                    <button
                      disabled={busy}
                      aria-pressed={!!p.followed}
                      onClick={() => run('follow', { on: !p.followed })}
                    >
                      {p.followed ? <Check size={17} /> : <UserPlus size={17} />}
                      {p.followed ? '已关注' : '关注作者'}
                    </button>
                    {p.legacy ? (
                      <small>历史署名，暂未开通私信</small>
                    ) : (
                      <a href="#contact">
                        <Mail size={17} />
                        联系作者
                      </a>
                    )}
                  </>
                )}
              </div>
            </header>
          </div>
          {note && (
            <p role="status" className={s.banner}>
              {note}
            </p>
          )}
          {tab && (
            <section className={s.history}>
              <div className={s.line}>
                <h2>{tab === 'messages' ? '我的私信' : tab === 'edit' ? '编辑个人资料' : '联系作者'}</h2>
                <a
                  href="#works"
                  onClick={(e) => {
                    if (
                      history.length > 1 &&
                      document.referrer.startsWith(location.origin + '/') &&
                      history.state?.sjStep
                    ) {
                      e.preventDefault();
                      history.back();
                    }
                  }}
                >
                  返回作品
                </a>
              </div>
              {tab === 'edit' && p.mine && doctor && doctor.profileId === p.profileId && (
                <ProfileEditor
                  key={p.profileId}
                  doctor={doctor}
                  profile={p}
                  busy={busy}
                  save={async (data) => !!(await run('editProfile', data, '已更新个人资料。'))}
                />
              )}
              {tab === 'messages' && p.mine && (
                <>
                  <div className={s.line}>
                    <p>最近 100 条往来 · 仅对话双方可见</p>
                    <button onClick={() => reload((n) => n + 1)}>刷新私信</button>
                  </div>
                  {!messages.length && <p>暂无私信。</p>}
                  {messages.map((m) => (
                    <article className={c.entry} key={m.id}>
                      <div className={s.line}>
                        <a href={'/hospital/profile/?id=' + m.profileId}>
                          {m.sent ? '发给' : '来自'} {m.alias || '个人用户'}
                        </a>
                        <small>{new Date(m.created).toLocaleString('zh-CN')}</small>
                      </div>
                      <p>{m.body}</p>
                      <a href={'/hospital/profile/?id=' + m.profileId + '#contact'}>回复 ↗</a>
                    </article>
                  ))}
                </>
              )}
              {tab === 'contact' &&
                !p.mine &&
                !p.legacy &&
                p.logged &&
                (doctor?.alias ? (
                  <form
                    className={c.form}
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (window.confirm('确定以「' + doctor.alias + '」向「' + p.alias + '」发送这条私信？'))
                        void run(
                          'message',
                          Object.fromEntries(new FormData(e.currentTarget)),
                          '私信已发送，可在我的私信中查看。',
                        );
                    }}
                  >
                    <label>
                      给 {p.alias || '作者'} 的站内私信
                      <textarea
                        className={c.input}
                        required
                        name="body"
                        maxLength={400}
                        placeholder="介绍你的合作想法，请勿发送个人敏感信息或病例。最多 400 字。"
                      />
                    </label>
                    <button disabled={busy} className={s.primary}>
                      发送私信
                    </button>
                  </form>
                ) : (
                  <a href="/hospital/profile/#edit">先设置个人昵称 →</a>
                ))}
            </section>
          )}
          <div className={c.heading}>
            <nav className={c.tabs} aria-label="个人作品">
              {Object.entries(
                p.mine ? { works: '作品', hearts: '喜欢', saves: '收藏', likes: '点赞' } : { works: '作品' },
              ).map(([key, title]) => (
                <a
                  href={key === 'works' ? '#works' : '#library=' + key}
                  key={key}
                  aria-current={(p.library || 'works') === key ? 'page' : undefined}
                >
                  {title}
                </a>
              ))}
            </nav>
            {p.mine && (
              <div className={c.create}>
                <a href="/hospital/compose/?type=post">＋ 新增说说</a>
                <a href="/hospital/compose/?type=video">＋ 新增视频</a>
                <a href="/hospital/submit/">＋ 新增工具</a>
              </div>
            )}
          </div>
          <div className={c.filters}>
            {Object.entries({ all: '全部', post: '说说', video: '视频', tool: '工具' }).map(
              ([key, label]) => (
                <a
                  key={key}
                  aria-current={category === key ? 'page' : undefined}
                  href={'#library=' + p.library + '&type=' + key}
                >
                  {label} {p.works.filter((w) => key === 'all' || (w.medium || 'tool') === key).length}
                </a>
              ),
            )}
            {p.library && <small>仅自己可见</small>}
          </div>
          {!p.works.some((w) => category === 'all' || (w.medium || 'tool') === category) && (
            <p>这里还没有作品。</p>
          )}
          <div className={c.gallery}>
            {p.works
              .filter((w) => category === 'all' || (w.medium || 'tool') === category)
              .map((w) => (
                <article key={w.id} className={c.tile}>
                  <a href={'/hospital/tool/?id=' + w.id}>
                    {w.image ? (
                      <img alt="" src={w.image} />
                    ) : (
                      <div>{w.medium === 'post' ? '说说' : w.medium === 'video' ? '▶ 视频' : w.name}</div>
                    )}
                    <h3>{w.name}</h3>
                    <p>{w.title || w.desc.slice(0, 84)}</p>
                  </a>
                  <footer>
                    <button disabled={busy} aria-pressed={!!w.hearted} onClick={() => react(w, 'hearts')}>
                      <Heart size={16} />
                      喜欢 {w.hearts}
                    </button>
                    <button disabled={busy} aria-pressed={!!w.liked} onClick={() => react(w, 'likes')}>
                      <ThumbsUp size={16} />
                      点赞 {w.likes}
                    </button>
                    <button disabled={busy} aria-pressed={!!w.saved} onClick={() => react(w, 'saves')}>
                      <Bookmark size={16} />
                      收藏 {w.saves}
                    </button>
                    {p.mine && !p.library && (
                      <a
                        href={(w.medium ? '/hospital/compose/' : '/hospital/submit/') + '?id=' + w.id}
                        onClick={(e) => {
                          if (!confirm('确定编辑这件作品？新版需要重新审核。')) e.preventDefault();
                        }}
                      >
                        编辑
                      </a>
                    )}
                  </footer>
                </article>
              ))}
          </div>
        </>
      )}
    </Frame>
  );
}
