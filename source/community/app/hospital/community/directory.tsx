'use client';
import { useState, useEffect } from 'react';
import { Search, ArrowUpRight, UserRound } from 'lucide-react';
import { SiteHeader, SiteFooter } from '@/components/site-header';
import { Pangolin } from './pangolin';
import { request } from './model';
import { useDoctor } from './display';
import s from './community.module.css';
import c from './creator.module.css';
type Person = { profileId: string; alias: string; bio: string; avatar: string; works: number; fans: number };
export function Avatar({ person }: { person: { alias: string; avatar?: string } }) {
  return (
    <div className={c.avatar} aria-hidden>
      {person.avatar ? <img src={person.avatar} alt="" /> : Array.from(person.alias || '山')[0]}
    </div>
  );
}
export function Landscape({ background, children }: { background?: string; children?: React.ReactNode }) {
  return (
    <div className={c.landscape}>
      {background ? (
        <img className={c.wall} src={background} alt="" />
      ) : (
        <>
          <div className={c.hill} />
          <div className={c.mascot}>
            <Pangolin privateMode={false} />
          </div>
        </>
      )}
      {children}
    </div>
  );
}
export default function Directory() {
  const { doctor } = useDoctor();
  const [people, set] = useState<Person[]>(),
    [query, type] = useState(''),
    [error, fail] = useState('');
  useEffect(() => {
    let live = true,
      busy = false;
    async function load() {
      if (document.hidden || busy) return;
      busy = true;
      try {
        const rows = await request('directory');
        if (live) {
          set(rows);
          fail('');
        }
      } catch (e) {
        if (live) fail((e as Error).message);
      } finally {
        busy = false;
      }
    }
    void load();
    const timer = setInterval(load, 4000);
    window.addEventListener('focus', load);
    document.addEventListener('visibilitychange', load);
    return () => {
      live = false;
      clearInterval(timer);
      window.removeEventListener('focus', load);
      document.removeEventListener('visibilitychange', load);
    };
  }, []);
  const rows = people?.filter((p) => (p.alias + p.bio).toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <>
      <SiteHeader active="doctors" />
      <main id="main" className={s.shell}>
        <Landscape>
          <div className={c.welcome}>
            <small>PANGOLINLAB　/　COMMUNITY</small>
            <h1>山甲医生</h1>
            <p>认识同行，看看大家在写什么、做什么。</p>
            <div className={c.links}>
              {doctor ? (
                <>
                  <a href={'/hospital/profile/?id=' + doctor.profileId}>
                    <UserRound size={16} />
                    我的主页
                  </a>
                  <a href="/hospital/join/">工作台</a>
                </>
              ) : (
                <>
                  <a href="/hospital/join/#register">
                    山甲医生注册 <ArrowUpRight size={16} />
                  </a>
                  <a href="/hospital/join/">登录</a>
                </>
              )}
            </div>
          </div>
        </Landscape>
        <div className={c.heading}>
          <h2>医生名录 {people && <small> · {people.length} 位</small>}</h2>
          <label className={c.search}>
            <Search size={17} />
            <input
              aria-label="搜索医生"
              placeholder="搜索昵称或简介"
              type="search"
              value={query}
              onChange={(e) => type(e.target.value)}
            />
          </label>
        </div>
        {error && <p role="alert">{error}</p>}
        {!people && !error && <p>正在读取名录…</p>}
        {rows?.length === 0 && <p>{query ? '没有符合条件的医生，请换个关键词。' : '暂时还没有医生加入。'}</p>}
        <div className={c.gallery}>
          {rows?.map((p) => (
            <a className={c.person} key={p.profileId} href={'/hospital/profile/?id=' + p.profileId}>
              <Avatar person={p} />
              <h3>
                {p.alias} <ArrowUpRight size={16} />
              </h3>
              <p>{p.bio || '还没有填写简介'}</p>
              <small>
                {p.works} 件作品　·　{p.fans} 位粉丝
              </small>
            </a>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
