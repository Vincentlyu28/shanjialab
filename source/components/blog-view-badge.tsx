import {Eye} from 'lucide-react';

export function BlogViewBadge({total,locale}:{total:number|null;locale:'zh'|'en'}){
  if(total===null) return null;
  const number=total.toLocaleString(locale==='en'?'en-US':'zh-CN');
  return <span className="blog-view-count"><Eye size={14} aria-hidden="true"/><span>{locale==='en'?number+' '+(total===1?'view':'views'):'阅读 '+number}</span></span>;
}
