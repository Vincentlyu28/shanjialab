import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { URI } from 'otpauth';
import { zipSync, strToU8 } from 'fflate';
import sharp from 'sharp';

test('固定邀请码注册、审核、互动和版本更新使用独立数据库', async (t) => {
  if (process.env.RENDER || process.env.HOSPITAL_HOSTED || process.env.HOSPITAL_DATABASE_URL)
    throw new Error('Tests require an isolated environment');
  if (process.env.HOSPITAL_PG_TEST === '1') {
    const { ephemeralDatabase } = await import('./postgres.mjs');
    await ephemeralDatabase(t);
  }
  const dir = mkdtempSync(join(tmpdir(), 'hospital-test-'));
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address();
  const origin = 'http://127.0.0.1:' + port;
  process.env.HOSPITAL_DATA_DIR = dir;
  process.env.HOSPITAL_ORIGIN = origin;
  process.env.NODE_ENV = 'production';
  process.env.NEXT_TELEMETRY_DISABLED = '1';
  let app;
  t.after(async () => {
    server.closeAllConnections();
    server.close();
    await app?.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const { default: next } = await import('next');
  app = next({ dev: false, hostname: '127.0.0.1', port });
  await app.prepare();
  server.on('request', app.getRequestHandler());

  function client() {
    let cookie = '';
    return async (action, data = {}, expected = 200) => {
      const headers = { origin, 'Content-Type': 'application/json', cookie };
      const res = await fetch(origin + '/api/hospital/', {
        method: 'POST',
        headers,
        body: JSON.stringify({ action, ...data }),
      });
      assert.equal(res.status, expected, action);
      if (res.headers.has('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0];
      return res.json();
    };
  }
  const author = client(),
    reviewer = client(),
    reader = client(),
    guest = client();
  const terms = '1.3';
  const credentials = { account: 'reviewer@example.org', password: randomUUID() };
  const first = await reviewer('adminStatus');
  assert.equal(first.configured, false);
  await guest('queue', {}, 403);
  await guest('overview', {}, 403);
  await reviewer('adminSetup', { ...credentials, account: 'invalid' }, 400);
  const binding = await reviewer('adminSetup', credentials);
  const clock = URI.parse(binding.uri);
  assert.equal(clock.period, 30);
  assert.equal(clock.digits, 6);
  await reviewer('queue', {}, 403);
  await reviewer('adminVerify', { otp: 'invalid' }, 400);
  const otp = clock.generate();
  const { backup } = await reviewer('adminVerify', { otp });
  assert.ok(backup);
  assert.ok((await reviewer('adminStatus')).session);
  await guest('adminSetup', credentials, 400);
  await guest('adminLogin', { ...credentials, password: randomUUID() }, 400);
  await guest('adminLogin', credentials);
  await guest('queue', {}, 403);
  await guest('adminVerify', { otp }, 400);
  await guest('queue', {}, 403);
  const other = client();
  await other('adminLogin', credentials);
  await other('adminVerify', { otp: clock.generate({ timestamp: Date.now() + 30000 }) });
  await other('queue');
  await other('adminLogout');
  await other('queue', {}, 403);
  await other('adminReplace', { ...credentials, recovery: randomUUID() }, 400);
  const replaced = await other('adminReplace', { ...credentials, recovery: backup });
  const newClock = URI.parse(replaced.uri);
  await other('queue', {}, 403);
  const result = await other('adminVerify', { otp: newClock.generate({ timestamp: Date.now() - 30000 }) });
  assert.ok(result.backup && result.backup !== backup);
  await reviewer('queue', {}, 403);
  await reviewer('adminReplace', { ...credentials, recovery: backup }, 400);
  const newPassword = randomUUID();
  await other('adminPassword', { password: credentials.password, newPassword, otp: newClock.generate() });
  await other('queue', {}, 403);
  await reviewer('adminLogin', credentials, 400);
  await reviewer('adminLogin', { account: credentials.account, password: newPassword });
  await reviewer('adminVerify', { otp: newClock.generate({ timestamp: Date.now() + 30000 }) });

  const invite = randomUUID();
  await guest('inviteStatus', {}, 403);
  await guest('inviteConfigure', { invite, confirmed: true }, 403);
  await reviewer('inviteConfigure', { invite, confirmed: false }, 400);
  await reviewer('inviteConfigure', { invite, confirmed: true });
  assert.equal((await reviewer('inviteStatus')).invite, invite);
  async function enroll(call, email) {
    const profile = { email, password: randomUUID(), invite, terms };
    await call('register', { ...profile, invite: '' }, 400);
    await call('register', { ...profile, invite: randomUUID() }, 400);
    await call('register', profile);
    const { doctor } = await call('me');
    assert.equal(doctor.email, email);
    assert.ok(doctor.alias && !doctor.alias.includes('@'));
    assert.ok((await guest('directory')).some((p) => p.profileId === doctor.profileId));
    assert.equal(doctor.name, '');
    await call('editProfile', {
      profileId: doctor.profileId,
      confirmed: true,
      alias: '青禾',
      identity: 'doctor',
      name: '林清',
      hospital: '示例教学医院',
      specialty: '康复医学',
      age: '30',
      gender: '女',
    });
    assert.equal((await call('me')).doctor.hospital, '示例教学医院');
    await call('logout');
    await call('mine', {}, 401);
    await call('login', { email, password: profile.password });
    return { ...(await call('me')).doctor, password: profile.password };
  }
  async function cards(section) {
    const r = await fetch(origin + '/api/community/?section=' + section, {
      headers: { Origin: 'https://www.shanjialab.com' },
    });
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('access-control-allow-origin'), 'https://www.shanjialab.com');
    assert.equal(r.headers.has('set-cookie'), false);
    return r.json();
  }
  if (process.env.HOSPITAL_PG_TEST === '1') process.env.HOSPITAL_OPEN = 'true';
  const writer = await enroll(author, 'author@example.org');
  const fan = await enroll(reader, 'reader@example.org');

  // Optimized high-DPI profile media can be saved and shown anonymously.
  const profilePicture = async (width, height) => 'data:image/webp;base64,' +
    (await sharp({ create: { width, height, channels: 3, background: '#16529a' } }).webp().toBuffer()).toString('base64');
  await author('editProfile', {
    profileId: writer.profileId, confirmed: true, alias: writer.alias, bio: '高清头像与背景',
    avatar: await profilePicture(480, 480), background: await profilePicture(3200, 840),
    identity: 'doctor', name: writer.name, hospital: writer.hospital, specialty: writer.specialty,
    age: String(writer.age), gender: writer.gender,
  });
  const publicProfile = await guest('profile', { profileId: writer.profileId });
  assert.equal(publicProfile.bio, '高清头像与背景');
  for (const [role, width, height] of [['avatar', 480, 480], ['background', 3200, 840]]) {
    const metadata = await sharp(Buffer.from(publicProfile[role].split(',')[1], 'base64')).metadata();
    assert.equal(metadata.width, width);
    assert.equal(metadata.height, height);
    assert.equal(metadata.format, 'webp');
  }
  assert.equal((await guest('directory')).find(p => p.profileId === writer.profileId).avatar, publicProfile.avatar);

  await reviewer('inviteConfigure', { disable: true, confirmed: true });
  await guest('register', { email: 'paused@example.org', invite, terms, password: randomUUID() }, 400);
  await reviewer('inviteConfigure', { invite: randomUUID(), confirmed: true });
  await guest('register', { email: 'paused@example.org', invite, terms, password: randomUUID() }, 400);
  assert.ok(!JSON.stringify(await guest('directory')).includes('@'));
  const form = {
    url: 'https://example.org/rounds',
    name: '查房复习卡',
    title: '课堂复习',
    author: '教研组',
    desc: '将授课要点整理成卡片。',
    safety: '仅限教学。',
    specialty: '其他',
    customSpecialty: '康复医学',
    kind: 'other',
    customKind: '床旁教学',
  };
  const submission = { form, confirmed: true, accepted: true, terms, profileId: writer.profileId };
  const pending = { confirmed: true, expected: 'pending' },
    live = { confirmed: true, expected: 'approved' };
  await author('submit', { ...submission, accepted: false }, 400);
  await guest('submit', submission, 400);
  const v1 = await author('submit', submission);
  assert.equal((await guest('list')).length, 0);
  if (process.env.HOSPITAL_PG_TEST === '1') {
    assert.deepEqual(await cards('tools'), []);
    const people = await cards('doctors');
    assert.equal(people.length, 2);
    assert.deepEqual(Object.keys(people[0]).sort(), ['description','id','image','name']);
  }
  await author('approve', v1, 403);
  await reviewer('approve', { ...v1, ...pending });
  if (process.env.HOSPITAL_PG_TEST === '1') {
    const approved = await cards('tools');
    assert.equal(approved.length, 1);
    assert.equal(approved[0].id, v1.id);
    assert.deepEqual(Object.keys(approved[0]).sort(), ['author','description','id','image','name']);
  }
  assert.ok((await reviewer('queue')).find((x) => x.id === v1.id).archivable);
  await reviewer('archive', { ...v1, confirmed: false }, 400);
  assert.equal((await guest('list'))[0].version, 1);
  for (const kind of ['views', 'shares', 'clicks', 'likes', 'follows', 'saves']) {
    for (let i = 0; i < 2; i++) {
      const { counts } = await reader('activity', { ...v1, kind, on: true });
      assert.equal(counts[kind], 1);
    }
  }
  await reader('comment', {
    ...v1,
    profileId: fan.profileId,
    alias: fan.alias,
    body: '建议增加导出功能。',
    confirmed: true,
  });
  assert.equal((await guest('stats', v1)).comments.length, 0);
  const [comment] = await reviewer('commentsQueue');
  await reviewer('moderate', { id: comment.id, confirmed: true, decision: 'approved' });
  assert.equal((await guest('stats', v1)).comments.length, 1);
  await reader('submit', { ...submission, ...v1 }, 400);
  const v2 = await author('submit', { ...submission, ...v1 });
  assert.equal((await guest('list'))[0].version, 1);
  await reviewer('return', { ...v2, ...pending, reason: '补充适用范围' });
  const v3 = await author('submit', { ...submission, ...v2, form: { ...form, title: '仅限带教课堂' } });
  await reviewer('approve', { ...v3, ...pending });
  const saved = await reader('saved');
  assert.equal(saved.length, 2);
  assert.equal(saved.find((r) => r.kind === 'saves').version, 3);
  assert.equal(saved.find((r) => r.kind === 'follows').id, writer.profileId);
  const pid = { profileId: writer.profileId };
  const page = await guest('profile', pid);
  assert.equal(page.fans, 1);
  assert.equal(page.works.length, 1);
  assert.equal(page.works[0].version, 3);
  for (const key of ['email', 'name', 'hospital', 'age', 'gender', 'owner']) assert.ok(!(key in page));
  await reader('message', { ...pid, sender: fan.profileId, body: '教学交流', confirmed: true });
  assert.equal((await author('inbox'))[0].body, '教学交流');
  await reviewer('inbox', {}, 400);
  await guest('inbox', {}, 400);
  await author('follow', { ...pid, on: true }, 400);
  await reviewer('withdraw', { ...v3, ...live }, 400);
  await reviewer('withdraw', { ...v3, ...pending, reason: '旧状态' }, 400);
  await reader('recall', { ...v3, ...live, reason: '其他作者' }, 400);
  assert.equal((await reader('stats', v3)).comments.length, 0);
  assert.equal((await author('mine')).length, 3);
  await reviewer('withdraw', { ...live, ...v3, reason: '示例结束' });
  assert.equal((await guest('list')).length, 0);
  assert.equal((await reader('saved')).length, 1);
  assert.equal((await guest('profile', pid)).works.length, 0);
  await reader('follow', { ...pid, on: false });
  assert.equal((await reader('saved')).length, 0);
  const demo = await author('submit', submission);
  await reviewer('approve', demo, 400);
  await reviewer('approve', { ...demo, ...pending });
  const update = await author('submit', { ...submission, ...demo });
  await author('recall', { ...update, ...pending, reason: '重新填写' });
  assert.equal((await guest('list'))[0].version, 1);
  await reviewer('return', { ...demo, ...live, reason: '下架修改' });
  assert.equal((await guest('list')).length, 0);
  const v = await author('submit', { ...submission, ...update });
  await reviewer('approve', { ...v, ...pending });
  assert.equal((await reviewer('me')).doctor, null);
  await reviewer('comment', { ...v, ...pid, confirmed: true, alias: writer.alias, body: '交流' }, 400);
  await reviewer('submit', submission, 400);
  await reviewer('mine', {}, 401);
  await reviewer('editProfile', { ...pid, confirmed: true, alias: '测试' }, 400);
  await author('editProfile', { ...pid, confirmed: true, alias: '山甲共创团队' }, 400);
  await author('recall', { ...v, ...live, reason: '结束展示' });
  await author('logs', {}, 403);
  await guest('team', {}, 403);
  await author('doctors', {}, 403);
  const doctors = await reviewer('doctors');
  assert.equal(doctors.length, 2);
  assert.ok(doctors.some((d) => d.profileId === writer.profileId && d.specialty === '康复医学'));
  assert.ok(doctors.every((d) => !('age' in d || 'email' in d || 'verifier' in d)));
  const role = { account: writer.email, role: 'reviewer', confirmed: true };
  await reviewer('grant', { ...pid, ...role, expected: 'none' }, 400);
  await author('teamInvite', role, 403);
  await reviewer('teamInvite', { ...role, account: credentials.account }, 400);
  await reviewer('teamInvite', { ...role, role: 'primary' }, 400);
  const team = client(),
    pw = randomUUID();
  const invite1 = await reviewer('teamInvite', role);
  const accept = { account: writer.email, password: pw, token: invite1.token };
  await team('adminAccept', { ...accept, account: fan.email }, 400);
  await team('adminAccept', { ...accept, token: randomUUID() }, 400);
  await team('adminLogin', { account: writer.email, password: writer.password }, 400);
  const qr1 = await team('adminAccept', accept);
  const invited = await reviewer('team');
  assert.ok(!JSON.stringify(invited).includes(invite1.token));
  const id = invited.invitations[0].id;
  const invite2 = await reviewer('teamInvite', { ...role, id });
  await team('adminVerify', { otp: URI.parse(qr1.uri).generate() }, 400);
  await team('adminAccept', accept, 400);
  await reviewer('teamCancel', { ...role, id, reason: '过期记录' }, 400);
  const id2 = (await reviewer('team')).invitations[0].id;
  await reviewer('teamCancel', { ...role, id: id2 }, 400);
  await reviewer('teamCancel', { ...role, id: id2, reason: '取消邀请' });
  await team('adminAccept', { ...accept, token: invite2.token }, 400);
  const { token } = await reviewer('teamInvite', role);
  const binding2 = await team('adminAccept', { ...accept, token });
  await team('queue', {}, 403);
  const seed = URI.parse(binding2.uri);
  await team('adminVerify', { otp: seed.generate() });
  await guest('adminAccept', { ...accept, token }, 400);
  assert.equal((await team('me')).doctor, null);
  await team('inviteStatus', {}, 403);
  await team('grant', role, 403);
  await team('teamInvite', role, 403);
  await team('doctors', {}, 403);
  await team('logs', {}, 403);
  const own = await author('submit', submission);
  assert.ok((await team('queue')).find((r) => r.id === own.id).self);
  await team('approve', { ...own, ...pending });
  await team('withdraw', { ...own, ...live, reason: '完成' });
  const member = (await reviewer('team')).members[0];
  const change = {
    account: member.account,
    confirmed: true,
    id: member.id,
    expected: 'reviewer',
    role: 'admin',
  };
  await reviewer('grant', change);
  await team('queue', {}, 403);
  await team('adminLogin', { account: writer.email, password: writer.password }, 400);
  await team('adminLogin', { account: writer.email, password: pw });
  await team('adminVerify', { otp: seed.generate({ timestamp: Date.now() + 30000 }) });
  await team('teamInvite', { ...role, account: fan.email }, 403);
  await team('team', {}, 403);
  await team('grant', change, 403);
  await team('inviteConfigure', { invite: randomUUID(), confirmed: true }, 400);
  await team('doctors');
  const logs = await team('logs');
  assert.ok(logs.some((l) => l.event === '审核通过（自审）'));
  assert.ok(logs.some((l) => l.event === '作者撤回' && l.reason === '结束展示'));
  assert.ok(logs.some((l) => l.event === '下架并打回' && l.reason === '下架修改'));
  assert.ok(logs.some((l) => l.event === '接受管理邀请'));
  assert.ok(!JSON.stringify(logs).includes(token));
  await reviewer('grant', { ...change, expected: 'admin', role: 'none', reason: '离任' });
  await team('queue', {}, 403);
  const external = { account: 'external@example.org', role: 'admin', confirmed: true };
  const fresh = await reviewer('teamInvite', external);
  const ext = client();
  const code = await ext('adminAccept', {
    account: external.account,
    password: randomUUID(),
    token: fresh.token,
  });
  await ext('adminVerify', { otp: URI.parse(code.uri).generate() });
  await ext('queue');
  assert.equal((await ext('me')).doctor, null);
  assert.equal((await reviewer('doctors')).length, 2);

  const pack = (entries) => ({
    name: 'tool.zip',
    data: Buffer.from(
      zipSync(Object.fromEntries(Object.entries(entries).map(([key, body]) => [key, strToU8(body)]))),
    ).toString('base64'),
  });
  const html = readFileSync(join('public', 'hospital-example.html'), 'utf8');
  const file = { name: 'lesson.html', data: Buffer.from(html).toString('base64') };
  const offline = {
    ...submission,
    form: { ...form, url: '', source: 'file' },
    file,
    tried: true,
    fileTerms: 'file-1.0',
  };
  await author('submit', { ...offline, tried: false }, 400);
  await author('submit', { ...offline, fileTerms: '' }, 400);
  for (const entries of [
    { 'page.html': html },
    { 'index.html': '<html><script src="app.js"></script></html>' },
    { 'index.html': html, 'setup.exe': 'wrong file' },
    { 'index.html': html, 'photo.png': 'x'.repeat(2_000_001) },
    { 'index.html': '<div>hello</div><script src="https://example.org/app.js"></script>' },
  ])
    await author('submit', { ...offline, file: pack(entries) }, 400);
  const one = await author('submit', offline);
  await guest('file', one, 400);
  await reader('file', one, 400);
  await reader('reviewFile', one, 403);
  await guest('archive', one, 403);
  await reviewer('archive', { ...one, confirmed: true }, 400);
  assert.ok((await reviewer('reviewFile', one)).html.includes('课堂计分板'));
  await reviewer('approve', { ...one, ...pending });
  const snapshot = (await guest('file', one)).html;
  assert.ok(snapshot.includes('课堂计分板'));
  const zip = pack({
    'lesson/index.html': '<div>课堂新版</div><script src="app.js"></script>',
    'lesson/app.js': 'document.title="lesson"',
    'lesson/unused.js': 'unused content',
  });
  const two = await author('submit', { ...offline, ...one, file: zip });
  assert.equal((await guest('file', one)).html, snapshot);
  await guest('file', two, 400);
  await reviewer('approve', { ...two, ...pending });
  await guest('file', one, 400);
  const combined = (await guest('file', two)).html;
  assert.ok(
    combined.includes('课堂新版') &&
      combined.includes('data:text/javascript') &&
      !combined.includes('unused content'),
  );
  assert.ok(!('html' in (await guest('list'))[0]));
  await reviewer('withdraw', { ...live, ...two, reason: '示例结束' });
  await guest('file', two, 400);
  for (const medium of ['post', 'video']) {
    const entry = await author('submit', {
      ...submission,
      form: { medium, name: '教学笔记', desc: '示例', url: 'https://example.org/watch' },
    });
    assert.equal((await reviewer('queue')).find((row) => row.id === entry.id).medium, medium);
    await guest('archive', entry, 403);
    await reviewer('archive', { ...entry, confirmed: true }, 400);
    await guest('video', entry, 400);
    assert.equal((await guest('list', { detail: entry.id })).length, 0);
    await reviewer('approve', { ...entry, ...pending });
    assert.equal((await guest('list', { detail: entry.id }))[0].medium, medium);
    assert.ok(!(await guest('list')).some((x) => x.id === entry.id));
    for (const kind of ['hearts', 'saves', 'likes']) {
      await reader('activity', { ...entry, kind, on: true });
      assert.ok(
        (await reader('profile', { profileId: fan.profileId, library: kind })).works.some(
          (x) => x.id === entry.id,
        ),
      );
      assert.ok(
        !(await guest('profile', { profileId: fan.profileId, library: kind })).works.some(
          (x) => x.id === entry.id,
        ),
      );
    }
    await author('recall', { ...live, ...entry, reason: '结束' });
    assert.equal((await guest('list', { detail: entry.id })).length, 0);
  }
  const summary = await reviewer('overview');
  assert.equal(summary.doctors, 2);
  assert.ok(!JSON.stringify(await reviewer('logs')).includes(invite));
  assert.equal(summary.pending, 0);
});
