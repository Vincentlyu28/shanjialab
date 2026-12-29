import {drugBySlug,type PharmaLocale} from '@/lib/pharma-catalog';
import PharmaDetail from './pharma-detail';
import PharmaDirectory from './pharma-directory';
import {SiteHeader,SiteFooter} from '@/components/site-header';
import {SiteLanguageProvider} from '@/components/site-language';
import './pharma.css';
export function PharmaEntry({locale,slug}:{locale:PharmaLocale,slug:string}){
 const drug=drugBySlug(slug);
 // Fixed locale on each static route, preserving existing public header/footer.
 return <SiteLanguageProvider fixedLocale={locale}><SiteHeader active="pharma"/><main id="main" className="pharma-root">{drug?<PharmaDetail drug={drug} locale={locale}/>:<PharmaDirectory locale={locale} listing={slug==='search'} module={slug==='search'?'':slug}/>}</main><SiteFooter/></SiteLanguageProvider>;
}
