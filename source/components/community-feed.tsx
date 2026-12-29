'use client';

import { useEffect, useState } from 'react';
import { ArrowUpRight, Stethoscope } from 'lucide-react';
import s from './community-feed.module.css';

type Card = { id: string; name: string; description: string; image: string; author?: string };
const community = 'https://shanjia-community.onrender.com';

export default function CommunityFeed({ section, en, search = '' }: {
  section: 'doctors' | 'tools';
  en: boolean;
  search?: string;
}) {
  const doctors = section === 'doctors';
  const [rows, setRows] = useState<Card[]>([]);
  const [offline, setOffline] = useState(false);
  const t = (zh: string, english: string) => (en ? english : zh);
  useEffect(() => {
    let busy = false;
    const controller = new AbortController();
    async function refresh() {
      if (document.hidden || busy) return;
      busy = true;
      try {
        const res = await fetch(community + '/api/community/?section=' + section, {
          credentials: 'omit',
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(60000)]),
        });
        if (!res.ok) throw Error();
        const data: Card[] = await res.json();
        if (!Array.isArray(data)) throw Error();
        if (doctors) data.sort((a,b) => a.name.localeCompare(b.name, 'zh-Hans-u-co-pinyin'));
        setRows(data);
        setOffline(false);
      } catch {
        if (!controller.signal.aborted) {
          setRows([]);
          setOffline(true);
        }
      } finally {
        busy = false;
      }
    }
    void refresh();
    const interval = window.setInterval(refresh, 30000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [section, doctors]);

  const words = search.trim().toLowerCase().split(/\s+/);
  const cards = rows.filter(item => words.every(word =>
    [item.name,item.author,item.description].join(' ').toLowerCase().includes(word)));
  const heading = doctors ? t('认识山甲医生', 'Meet the community') : t('社区共创工具', 'Community tools');
  return (
    <section className={s.section} aria-label={heading}>
      <div className={s.bar}>
        <h2>{heading}</h2>
        <a href={community + (doctors ? '/doctors/' : '/hospital/#hospital-directory')}>
          {doctors ? t('全部医生', 'All clinicians') : t('全部工具', 'All tools')}
          <ArrowUpRight size={16} aria-hidden />
        </a>
      </div>
      {cards.length ? (
        <div className={s.grid}>
          {cards.map(item => (
            <a key={item.id} className={s.card}
              href={community + (doctors ? '/hospital/profile/?id=' : '/hospital/tool/?id=') + encodeURIComponent(item.id)}>
              <span className={doctors ? s.avatar : s.cover}>
                {item.image?.startsWith('data:image/webp;base64,') ? <img alt="" src={item.image} /> :
                  doctors ? Array.from(item.name)[0] : <Stethoscope aria-hidden size={22} />}
              </span>
              <div>
                <strong>{item.name}</strong>
                {item.description && <p>{item.description}</p>}
                {item.author && <small>{item.author}</small>}
              </div>
            </a>
          ))}
        </div>
      ) : <p>{offline ? t('暂时无法加载，请通过上方链接访问社区。', 'Open the community using the link above.')
          : search.trim() ? t('近期共创工具中没有匹配项。', 'No recent community tools match your search.')
          : doctors ? t('注册后，同行就能在这里找到你的公开主页。', 'Register to share your public profile here.')
          : t('医生提交的工具经审核通过后，会在这里展示。', 'Approved tools from the community appear here.')}</p>}
    </section>
  );
}
