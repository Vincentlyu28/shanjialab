import { Back } from './back';
import { UserRound } from 'lucide-react';
import { SiteHeader, SiteFooter } from '@/components/site-header';
import s from './community.module.css';
export function Frame({
  children,
  title,
  doctors = false,
  toolbar,
}: {
  doctors?: boolean;
  toolbar?: React.ReactNode;
  children: React.ReactNode;
  title: string;
}) {
  return (
    <>
      <SiteHeader active={doctors ? 'doctors' : 'hospital'} />
      <main id="main" className={s.shell}>
        <div className={s.bar}>
          <Back fallback={doctors ? '/doctors/' : '/hospital/'} />
          {toolbar ?? (
            <a href="/hospital/join/">
              <UserRound size={16} />
              山甲医生工作台
            </a>
          )}
        </div>
        {title && <h1>{title}</h1>}
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
