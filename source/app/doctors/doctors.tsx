import { ArrowUpRight, ChevronDown, PenLine, Video, Wrench, ShieldCheck } from 'lucide-react';
import { SiteHeader, SiteFooter } from '@/components/site-header';
import { localizedHref } from '@/lib/language-routes';
import CommunityFeed from '@/components/community-feed';
import { Pangolin } from '../hospital/community/pangolin';
import s from './doctors.module.css';

export function Doctors({ locale }: { locale: 'zh' | 'en' }) {
  const en = locale === 'en';
  const t = (zh: string, english: string) => (en ? english : zh);
  const community = 'https://shanjia-community.onrender.com';
  const formats = [
    [
      PenLine,
      community + '/hospital/compose/?type=post',
      t('写说说', 'Write a post'),
      t('说说', 'Posts'),
      t(
        '聊聊带教或值班时常遇到的小问题。',
        'Describe a recurring challenge on a shift or in a teaching session.',
      ),
      t(
        '从一个具体场景写起，介绍你试过的方法和仍想请教同行的问题。请勿引用真实病历或聊天记录。',
        'Explain what happened, what you tried and what you would like to ask colleagues. Leave out real clinical records and private conversations.',
      ),
    ],
    [
      Video,
      community + '/hospital/compose/?type=video',
      t('发布视频', 'Submit a video'),
      t('视频', 'Videos'),
      t('录一段操作演示，把关键步骤讲给同行。', 'Record a short walkthrough and explain the key steps.'),
      t(
        '可以准备 MP4 或公开的 HTTPS 视频链接。录屏前请关闭通知，用虚构资料演示，逐帧检查姓名、编号和人脸。',
        'Prepare an MP4 or a public HTTPS video link. Turn off notifications, use fictional examples and check the footage for names, identifiers and faces.',
      ),
    ],
    [
      Wrench,
      community + '/hospital/submit/',
      t('提交工具', 'Submit a tool'),
      t('工具', 'Tools'),
      t('把重复的工作做成一个可以分享的小工具。', 'Turn a repetitive task into a tool others can use.'),
      t(
        '准备公开的 HTTPS 网址、单个 HTML 文件，或包含 index.html 的 ZIP 包。说明谁会用、如何操作、数据保存在哪里，以及适用范围。请移除密钥。',
        'Prepare a public HTTPS link, one HTML file or a ZIP with index.html. Describe the audience, workflow, data storage and limitations. Remove all secrets.',
      ),
    ],
  ] as const;
  return (
    <>
      <SiteHeader active="doctors" />
      <main id="main" className={s.page}>
        <section className={s.hero}>
          <div className={s.hill} />
          <div className={s.mascot}>
            <Pangolin privateMode={false} />
          </div>
          <div className={s.intro}>
            <small>PANGOLINLAB　/　COMMUNITY</small>
            <h1>{t('山甲医生', 'Clinician Community')}</h1>
            <p>{t('把临床里的好办法，分享给更多同行。', 'Share practical ideas from your clinical work.')}</p>
            <div className={s.actions}>
              <a href={community + '/hospital/join/#register'}>
                {t('邀请码注册', 'Register with invite')} <ArrowUpRight size={17} />
              </a>
              <a href={community + '/hospital/join/'}>{t('登录工作台', 'Sign in')}</a>
            </div>
          </div>
        </section>
        <CommunityFeed section="doctors" en={en} />
        <section aria-labelledby="guide">
          <h2 id="guide">{t('共创指南', 'How to contribute')}</h2>
          <p>
            {t(
              '向管理员获取固定邀请码，用邮箱和密码免费注册。登录后选择一种方式投稿。',
              'Ask an administrator for an invite code. Register for free with your email and password, then sign in to submit in Chinese.',
            )}
          </p>
          <div className={s.more}>
            <a href={localizedHref('/about/', locale) + '#join'}>{t('联系山甲', 'Contact us')} ↗</a>
            <a href={localizedHref('/hospital/', locale) + '#hospital-directory'}>{t('浏览医生工具', 'Explore tools')} ↗</a>
          </div>
          <div className={s.cards}>
            {formats.map(([Icon, href, label, title, description, guide]) => (
              <article key={title}>
                <h3>
                  <span>
                    <Icon size={21} aria-hidden />
                  </span>
                  {title}
                </h3>
                <p>{description}</p>
                <details>
                  <summary>
                    {t('准备要点', 'Preparation tips')}
                    <ChevronDown size={16} aria-hidden />
                  </summary>
                  <p>{guide}</p>
                </details>
                <a className={s.submit} href={href}>{label} <ArrowUpRight size={16} aria-hidden /></a>
              </article>
            ))}
          </div>
        </section>
        <aside className={s.notice}>
          <ShieldCheck size={20} aria-hidden />
          <p>
            {t(
              '请只使用虚构示例和有权分享的素材。不要发送患者信息、密码或验证码。作品和后续修改均需审核通过后才会公开。',
              'Use fictional examples and materials you have permission to share. Never send patient data, passwords or verification codes. All submissions and revisions require review before publication.',
            )}
          </p>
        </aside>
      </main>
      <SiteFooter />
    </>
  );
}
