export function hasEnglishRoute(path:string){return path==='/'||path==='/doctors/'||path==='/doctors'||/^\/evaluations\/?$/.test(path)||/^\/pharma(?:\/[a-z0-9-]+)?\/?$/.test(path)||/^\/hospital(?:\/tools\/[a-z0-9-]+)?\/?$/.test(path)||/^\/about(?:\/(?:vincent-lyu|junjie-pang))?\/?$/.test(path)||/^\/blog(?:\/[a-z0-9-]+)?\/?$/.test(path);}
export function localizedHref(path:string,locale:'zh'|'en'){const [pathname]=path.split(/[?#]/);return locale==='en'&&hasEnglishRoute(pathname)?'/en'+(path==='/'?'/':path):path;}
export function chineseHref(path:string){return path.replace(/^\/en(?=\/|$)/,'')||'/';}

// Fixed-language canonical routes override the visitor's previous preference.
export function routeLocaleForPath(path:string):'zh'|'en'|undefined {
 const chinese=chineseHref(path);
 if(!hasEnglishRoute(chinese))return undefined;
 return /^\/en(?:\/|$)/.test(path)?'en':'zh';
}
