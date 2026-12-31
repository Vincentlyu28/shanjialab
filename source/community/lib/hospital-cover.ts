import { lookup } from 'node:dns/promises';
import { Agent, get } from 'node:https';
import { isIP } from 'node:net';
import ipaddr from 'ipaddr.js';
import { chromium, type BrowserContext } from 'playwright-core';
import sharp from 'sharp';
import { check, Invalid } from './community-server';

export function publicPage(value: string) {
  const url = URL.parse(value);
  check(
    url &&
      url.protocol === 'https:' &&
      !url.port &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      url.hostname.includes('.') &&
      !isIP(url.hostname) &&
      !/\.(local|internal|localhost|test|invalid|lan|home|onion)\.?$/i.test(url.hostname),
    '请填写公开的 HTTPS 网页地址，移除端口、账号、参数和片段。',
  );
  return url;
}

// Only the Node transport can access the network. Do not forward browser headers or credentials.
async function publicResources(context: BrowserContext, site: URL, signal: AbortSignal) {
  const addresses = await lookup(site.hostname, { family: 4, all: true });
  check(
    addresses.length && addresses.every(({ address }) => ipaddr.parse(address).range() === 'unicast'),
    '仅支持可公开访问的网页。',
  );
  const agent = new Agent({ keepAlive: true, maxSockets: 10 });
  signal.addEventListener('abort', () => agent.destroy(), { once: true });
  let requests = 0,
    total = 0;
  await context.route('**/*', async (route) => {
    const r = route.request(),
      url = new URL(r.url());
    try {
      if (
        ++requests > 85 ||
        r.method() !== 'GET' ||
        url.origin !== site.origin ||
        url.username ||
        url.password ||
        !['document', 'stylesheet', 'image', 'font', 'script', 'fetch', 'xhr'].includes(r.resourceType())
      )
        return await route.abort();
      const result = await new Promise<{ body: Buffer; status: number; contentType: string }>(
        (resolve, reject) => {
          const req = get(
            {
              hostname: addresses[0].address,
              servername: site.hostname,
              agent,
              signal,
              path: url.pathname + url.search,
              headers: {
                Host: site.host,
                Accept: '*/*',
                'Accept-Encoding': 'identity',
                'User-Agent': 'Mozilla/5.0 ShanjiaPreview/1.0',
              },
            },
            (res) => {
              const chunks: Buffer[] = [];
              let size = 0;
              res.on('data', (chunk: Buffer) => {
                size += chunk.length;
                total += chunk.length;
                if (size > 6_000_000 || total > 24_000_000) res.destroy(Error('size'));
                else chunks.push(chunk);
              });
              res.on('error', reject);
              res.on('end', () =>
                resolve({
                  body: Buffer.concat(chunks),
                  status: res.statusCode || 500,
                  contentType: res.headers['content-type'] || 'application/octet-stream',
                }),
              );
            },
          );
          req.on('error', reject);
        },
      );
      if (
        result.status !== 200 ||
        (r.resourceType() === 'document' && !/^text\/html/i.test(result.contentType))
      )
        return await route.abort();
      await route.fulfill(result);
    } catch {
      await route.abort().catch(() => {});
    }
  });
}

let active = 0;
async function render(source: URL | string) {
  check(active < 2, '正在生成其他封面，请稍后刷新。');
  active++;
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 16000);
  let browser;
  try {
    browser = await chromium.launch({
      chromiumSandbox: true,
      timeout: 8000,
      proxy: { server: 'http://127.0.0.1:1', bypass: '<-loopback>' },
      args: ['--force-webrtc-ip-handling-policy=disable_non_proxied_udp', '--disable-background-networking'],
    });
    const remote = source instanceof URL;
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      locale: 'zh-CN',
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
      acceptDownloads: false,
      javaScriptEnabled: remote,
    });
    if (remote) await publicResources(context, source, stop.signal);
    else await context.route('**/*', (r) => r.abort());
    await context.routeWebSocket('**/*', (ws) => ws.close());
    const page = await context.newPage();
    context.on('page', (popup) => {
      if (popup !== page) void popup.close().catch(() => {});
    });
    if (remote) {
      const response = await page.goto(source.href, { waitUntil: 'domcontentloaded', timeout: 14000 });
      check(response?.ok(), '网页没有返回可显示的首页。');
      await page.waitForLoadState('load', { timeout: 2300 }).catch(() => {});
      await page.waitForTimeout(650);
      check(new URL(page.url()).origin === source.origin, '网页跳转到了其他站点，请直接粘贴最终网址。');
    } else await page.setContent(source, { waitUntil: 'load', timeout: 4500 });
    const image = await page.screenshot({ type: 'jpeg', quality: 88, animations: 'disabled', timeout: 3500 });
    const stats = await sharp(image).stats();
    check(
      stats.channels.some((c) => c.stdev > 3),
      '页面没有可见内容，请上传主页封面。',
    );
    const webp = await sharp(image).webp({ quality: 84 }).toBuffer();
    return 'data:image/webp;base64,' + webp.toString('base64');
  } catch (error) {
    if (error instanceof Invalid) throw error;
    throw new Invalid('无法截取该页面，请检查是否需要登录或发生跳转。可刷新重试，或上传主页封面。');
  } finally {
    clearTimeout(timer);
    stop.abort();
    await browser?.close().catch(() => {});
    active--;
  }
}

const cache = new Map<string, { at: number; image: string }>();
export async function capturePage(address: string, refresh: boolean) {
  const site = publicPage(address);
  const hit = cache.get(site.href);
  if (!refresh && hit && Date.now() - hit.at < 600000) return hit.image;
  const image = await render(site);
  if (cache.size >= 24) cache.delete(cache.keys().next().value!);
  cache.set(site.href, { at: Date.now(), image });
  return image;
}

// Uploaded JavaScript is disabled when making thumbnails. Execution is opt-in in the viewer.
export const captureFile = (html: string) => render(html).catch(() => '');
