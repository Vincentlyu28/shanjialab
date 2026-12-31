import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';

test('Community pages use the public navigation and hand off bilingual pharma links', async t => {
  if (process.env.HOSPITAL_DATABASE_URL || process.env.HOSPITAL_KEY || process.env.RENDER)
    throw Error('Use an isolated environment');
  process.env.HOSPITAL_HOSTED = 'true';
  process.env.HOSPITAL_OPEN = 'true';
  process.env.NEXT_TELEMETRY_DISABLED = '1';
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const { default: next } = await import('next');
  const app = next({ dev: false, hostname: '127.0.0.1', port });
  t.after(async () => {
    server.closeAllConnections();
    server.close();
    await app.close();
  });
  await app.prepare();
  server.on('request', app.getRequestHandler());
  const origin = 'http://127.0.0.1:' + port;
  for (const route of ['join', 'submit', 'review', 'profile', 'terms']) {
    const res = await fetch(origin + '/hospital/' + route + '/');
    assert.equal(res.status, 200, route);
    assert.match(res.headers.get('x-robots-tag') || '', /noindex/);
    const html = await res.text();
    // These two routes render their own sign-in UI before a session is available.
    if (route === 'join' || route === 'review') {
      assert.match(html, route === 'join' ? /正在读取账号/ : /管理员/);
      continue;
    }
    const nav = html.match(/<nav[^>]*>([\s\S]*?)<\/nav>/)?.[1] || '';
    assert.match(nav, /href="\/pharma\/"/);
    assert.doesNotMatch(nav, /href="\/papers\/"/);
  }
  for (const route of ['/pharma/', '/en/pharma/', '/blog/', '/en/doctors/']) {
    const res = await fetch(origin + route, { redirect: 'manual' });
    assert.equal(res.status, 307);
    assert.equal(res.headers.get('location'), 'https://www.shanjialab.com' + route);
  }
});
