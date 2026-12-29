import {readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=new URL('../out/en/',import.meta.url);
let count=0;
function visit(dir){
 for(const ent of readdirSync(dir,{withFileTypes:true})){
  const path=join(dir,ent.name);
  if(ent.isDirectory())visit(path);
  else if(ent.name.endsWith('.html')){
   const html=readFileSync(path,'utf8');
   if(!/<html\b[^>]*\blang="(?:zh-CN|en)"/.test(html))throw new Error('Missing expected html lang: '+path);
   const fixed=html.replace(/(<html\b[^>]*\blang=")zh-CN(")/,'$1en$2');
   if(fixed!==html)writeFileSync(path,fixed);
   count++;
  }
 }
}
visit(fileURLToPath(root));
if(count<1)throw new Error('No English HTML exported');
console.log('English HTML language verified:',count,'pages');
