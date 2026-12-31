import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ephemeralDatabase } from './postgres.mjs';

test('First launch issues one private invitation and respects later deactivation', async t => {
  if (process.env.RENDER || process.env.HOSPITAL_HOSTED || process.env.HOSPITAL_DATABASE_URL)
    throw Error('Only run with an isolated database');
  process.env.HOSPITAL_PG_TEST = '1';
  const client = await ephemeralDatabase(t);
  await client.query("INSERT INTO shanjia.hospital_admin VALUES(1,'example','test','test','test',0,'test')");
  process.env.HOSPITAL_KEY = randomBytes(32).toString('hex');
  process.env.npm_lifecycle_event = 'start:hosted';
  process.env.NEXT_RUNTIME = 'nodejs';
  const { register } = createRequire(import.meta.url)('../.next/server/instrumentation.js');
  const count = async () => (await client.query('SELECT 1 FROM shanjia.registration_invite')).rows.length;
  process.env.HOSPITAL_OPEN = 'false';
  await register();
  assert.equal(await count(), 0);
  process.env.HOSPITAL_OPEN = 'true';
  await register();
  await register();
  assert.equal(await count(), 1);
  assert.equal((await client.query('SELECT 1 FROM shanjia.hospital_log')).rows.length, 1);
  await client.query('DELETE FROM shanjia.registration_invite');
  await register();
  assert.equal(await count(), 0);
});
