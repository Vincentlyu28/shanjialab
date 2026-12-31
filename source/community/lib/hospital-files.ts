import { fromBufferPromise } from 'yauzl';
import { crc32 } from 'node:zlib';
import { parse, serialize, type DefaultTreeAdapterMap } from 'parse5';
import { posix } from 'node:path';
import { check, Invalid, field } from './community-server';

const limit = 2_000_000;
const images: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
};
const ext = (path: string) => posix.extname(path).slice(1).toLowerCase();
function readText(bytes: Buffer) {
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  check(!text.includes('\0'), '发现非文本内容。请将 HTML、CSS 和 JS 另存为 UTF-8。');
  check(
    !/(-----BEGIN [^-\n]*PRIVATE KEY-----|(?:api[_-]?key|access[_-]?token|client[_-]?secret|password)\s*['"]?\s*[:=]\s*['"][^'"]{6,}|(?:sk-|ghp_|github_pat_)[a-z\d_-]{18,})/i.test(
      text,
    ),
    '发现疑似密钥或密码。请移除凭证，涉及服务端接口的工具请使用网址提交。',
  );
  return text;
}
async function unpack(bytes: Buffer) {
  const zip = await fromBufferPromise(bytes, { strictFileNames: true });
  const files = new Map<string, Buffer>();
  let total = 0;
  try {
    check(zip.entryCount <= 100, '压缩包条目超过 100 个，请仅压缩网页和用到的资源。');
    for await (const entry of zip.eachEntry()) {
      const name = entry.fileName;
      if (name.startsWith('__MACOSX/') || /(^|\/)\.DS_Store$/.test(name)) continue;
      check(
        name.length <= 180 &&
          !/(^|\/)(\.|node_modules(?:\/|$))|[\\:#?%\x00-\x1f]/i.test(name) &&
          posix.normalize(name) === name,
        '请移除隐藏文件、开发目录及特殊路径，只打包可运行的网页。',
      );
      check(
        !entry.isEncrypted() && ((entry.externalFileAttributes >>> 16) & 0xf000) !== 0xa000,
        '不支持加密压缩包或快捷链接，请重新压缩原文件。',
      );
      if (name.endsWith('/')) continue;
      check(!files.has(name), '压缩包有重名文件，请检查 ' + name);
      check(
        /^(html|htm|css|js|png|jpe?g|webp|gif)$/.test(ext(name)),
        '不支持 ' + name + '。请只保留 HTML、CSS、普通 JS 和 PNG/JPG/WebP/GIF 图片。',
      );
      check(
        total + entry.uncompressedSize <= limit && files.size < 60,
        '解压后最多 2 MB、60 个文件。请压缩图片或改用网址。',
      );
      const chunks: Buffer[] = [];
      const stream = await zip.openReadStreamPromise(entry);
      for await (const chunk of stream) {
        total += chunk.length;
        check(total <= limit, '解压后超过 2 MB，请精简文件。');
        chunks.push(chunk);
      }
      const data = Buffer.concat(chunks);
      check(crc32(data) === entry.crc32, '压缩文件损坏，请重新压缩。');
      files.set(name, data);
    }
  } finally {
    zip.close();
  }
  return files;
}

export async function packFile(input: { name: string; data: string }) {
  check(input && typeof input === 'object', '请选择要提交的 HTML 或 ZIP。');
  const name = field(input.name, 150, '文件名');
  check(/\.(html?|zip)$/i.test(name), '只接受 HTML 或 ZIP。请导出静态网页，不能直接上传软件或源代码工程。');
  check(
    typeof input.data === 'string' && input.data.length <= 2666670 && /^[\da-z+/]+=*$/i.test(input.data),
    '文件为空或超过 2 MB。',
  );
  const raw = Buffer.from(input.data, 'base64');
  check(raw.length > 0 && raw.length <= limit, '文件为空或超过 2 MB。');
  try {
    const files = ext(name) === 'zip' ? await unpack(raw) : new Map([['index.html', raw]]);
    const pages = [...files.keys()].filter((k) => /\.html?$/i.test(k));
    check(
      pages.length === 1 && /(^|\/)index\.html$/i.test(pages[0]),
      'ZIP 中需有且只有一个入口 index.html。请把首页改成这个名字，与所需资源一起压缩。',
    );
    const page = pages[0];
    const source = readText(files.get(page)!);
    check(
      /<(?:html|body|main|div|section|p|h1|button|canvas|script|form|input|article|table)\b/i.test(source),
      '没有找到网页内容。请从编辑器导出可在浏览器打开的 HTML。',
    );
    const doc = parse(source);
    const used = new Set([page]);
    let budget = 3_000_000 - source.length;
    const asset = (base: string, ref: string, kind: 'img' | 'style' | 'script') => {
      if (kind === 'img' && /^data:image\/(png|jpeg|webp|gif);base64,/i.test(ref)) return ref;
      check(
        ref && !/^([a-z]+:|\/|\\)/i.test(ref),
        '不能加载外部资源 ' + ref.slice(0, 80) + '。请把资源放入 ZIP 并用相对路径引用，或改用网址提交。',
      );
      const key = posix.join(posix.dirname(base), decodeURIComponent(ref.split(/[?#]/)[0]));
      const bytes = files.get(key);
      check(bytes, '缺少 ' + key.slice(0, 140) + '。请检查大小写和路径，把它与 index.html 一起压缩为 ZIP。');
      used.add(key);
      budget -= bytes.length;
      check(budget >= 0, '资源重复引用过多。请缩小图片或改用网址。');
      const type = ext(key);
      if (kind === 'img') {
        check(Object.hasOwn(images, type), '图片仅支持 PNG、JPG、WebP 或 GIF。');
        return 'data:' + images[type] + ';base64,' + bytes.toString('base64');
      }
      check(type === (kind === 'style' ? 'css' : 'js'), '样式请使用 .css 文件，脚本请使用 .js 文件。');
      const text = readText(bytes);
      if (kind === 'style')
        return 'data:text/css;charset=utf-8;base64,' + Buffer.from(css(text, key)).toString('base64');
      return 'data:text/javascript;charset=utf-8;base64,' + bytes.toString('base64');
    };
    function css(text: string, base: string): string {
      check(!/@import\b/i.test(text), '请将 @import 引用的样式直接合并到 CSS 文件。');
      return text.replace(/url\(\s*['"]?([^'")]+)['"]?\s*\)/gi, (_, v: string) =>
        v.startsWith('#') ? _ : 'url("' + asset(base, v.trim(), 'img') + '")',
      );
    }
    let count = 0;
    function walk(n: DefaultTreeAdapterMap['node'], depth: number) {
      check(depth <= 100 && ++count <= 20000, '页面层级或元素过多，请精简后重试。');
      if ('tagName' in n) {
        const tag = n.tagName;
        const attr = (key: string) => n.attrs.find((a) => a.name === key);
        check(
          ![
            'iframe',
            'frame',
            'frameset',
            'object',
            'embed',
            'base',
            'portal',
            'video',
            'audio',
            'template',
          ].includes(tag) &&
            !attr('http-equiv') &&
            !attr('srcset') &&
            !attr('action') &&
            !attr('formaction'),
          '不支持嵌入页面、自动跳转、表单外发或多媒体。请改用网址或提交单页离线版。',
        );
        if (tag === 'script')
          check(attr('type')?.value !== 'module', '请先将模块工程打包为普通 JS，或改用网址提交。');
        const src = attr('src'),
          href = attr('href'),
          style = attr('style');
        if (src) {
          check(tag === 'script' || tag === 'img', '只支持本地图片和普通 JS 资源。');
          src.value = asset(page, src.value, tag === 'img' ? 'img' : 'script');
        }
        if (href && !href.value.startsWith('#')) {
          check(
            tag === 'link' && attr('rel')?.value === 'stylesheet',
            '不支持跳转到其他页面或在线依赖。请移除外链、图标链接，或使用网址提交。',
          );
          href.value = asset(page, href.value, 'style');
        }
        if (style) style.value = css(style.value, page);
        if (tag === 'style') for (const c of n.childNodes) if ('value' in c) c.value = css(c.value, page);
      }
      if ('childNodes' in n) for (const child of n.childNodes) walk(child, depth + 1);
    }
    walk(doc, 0);
    const html = serialize(doc);
    check(Buffer.byteLength(html) <= 3_000_000, '打包后超过 3 MB，请精简图片和脚本。');
    return { html, count: used.size, unused: files.size - used.size };
  } catch (e) {
    if (e instanceof Invalid) throw e;
    throw new Invalid('无法读取文件。请使用 UTF-8 编码的 HTML 或未加密的标准 ZIP，检查文件是否损坏。');
  }
}
