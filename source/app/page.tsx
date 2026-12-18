import {SiteHeader,SiteFooter} from '@/components/site-header';
import {ResearchHome} from '@/components/home-page';
import './garden.css';

export default function Home() {
  return <div className="garden-atlas" data-home-theme="white">
    <SiteHeader active="home"/>
    <main id="main" className="home-main" tabIndex={-1}><ResearchHome/></main>
    <SiteFooter home/>
  </div>;
}
