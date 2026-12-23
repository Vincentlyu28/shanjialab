import {SiteLanguageProvider} from '@/components/site-language';
export default function EnglishLayout({children}:{children:React.ReactNode}){
 return <SiteLanguageProvider fixedLocale="en"><div lang="en">{children}</div></SiteLanguageProvider>;
}
