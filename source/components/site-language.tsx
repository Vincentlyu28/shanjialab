'use client';
import {createContext,useContext,useEffect,useMemo,useSyncExternalStore,type ReactNode} from 'react';
import {hasEnglishRoute,localizedHref,chineseHref,routeLocaleForPath} from '@/lib/language-routes';
import {translate} from '@/lib/site-language-strings';
type Locale='zh'|'en';
const key='shanjia-language';
const event='shanjia-language-change';
let fallback:Locale='zh';
const serverLocale=():Locale=>'zh';
function browserLocale():Locale{const routeLocale=routeLocaleForPath(window.location.pathname);if(routeLocale)return routeLocale;try{return window.localStorage.getItem(key)==='en'?'en':fallback;}catch{return fallback;}}
function subscribe(fn:()=>void){window.addEventListener(event,fn);window.addEventListener('storage',fn);return()=>{window.removeEventListener(event,fn);window.removeEventListener('storage',fn);};}
function setLocale(value:Locale){fallback=value;try{window.localStorage.setItem(key,value);}catch{}window.dispatchEvent(new Event(event));}
const Context=createContext<{locale:Locale;tr:<T>(text:T)=>T}>({locale:'zh',tr:text=>text});
export function SiteLanguageProvider({children,fixedLocale}:{children:ReactNode;fixedLocale?:Locale}){
  const preference=useSyncExternalStore(subscribe,browserLocale,serverLocale);
  const locale=fixedLocale??preference;
  const value=useMemo(()=>({locale,tr:<T,>(text:T)=>translate(locale,text)}),[locale]);
  useEffect(()=>{document.documentElement.lang=(routeLocaleForPath(location.pathname)??locale)==='en'?'en':'zh-CN';},[locale]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export const useSiteLanguage=()=>useContext(Context);
export function SiteLanguageSwitch(){
  const {locale,tr}=useSiteLanguage();
  return <div className="site-language-switch" aria-label={tr('语言')} role="group">
    <button type="button" onClick={()=>{setLocale('zh');if(location.pathname.startsWith('/en/'))location.assign(chineseHref(location.pathname)+location.search+location.hash)}} lang="zh-CN" aria-label="中文" aria-pressed={locale==='zh'}>中</button>
    <button type="button" onClick={()=>{setLocale('en');if(hasEnglishRoute(location.pathname))location.assign(localizedHref(location.pathname,'en')+location.search+location.hash)}} lang="en" aria-label="English" aria-pressed={locale==='en'}>EN</button>
  </div>;
}
