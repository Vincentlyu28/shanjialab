import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'node:http';

test('Hosted standby never serves login, admin or registration', async (t) => {
  if (process.env.HOSPITAL_DATABASE_URL || process.env.HOSPITAL_KEY)
    throw new Error('Use an isolated environment');
  process.env.HOSPITAL_HOSTED = 'true';
  process.env.HOSPITAL_OPEN = 'false';
  process.env.NEXT_TELEMETRY_DISABLED = '1';
  const server = createServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const { default: next } = await import('next');
  const app = next({ dev: false, hostname: '127.0.0.1', port });
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await app.close();
  });
  await app.prepare();
  server.on('request', app.getRequestHandler());
  const url = 'http://127.0.0.1:' + port;
  const health = await fetch(url + '/api/health');
  assert.equal(health.status, 200);
  assert.equal(await health.text(), 'standby');
  for (const path of ['/doctors/', '/hospital/join/', '/hospital/review/', '/papers/', '/api/hospital/']) {
    const r = await fetch(url + path, { redirect: 'manual', method: path.includes('api/') ? 'POST' : 'GET' });
    await r.text();
    assert.equal(r.status, 503, path);
    assert.equal(r.headers.has('set-cookie'), false);
  }
});
