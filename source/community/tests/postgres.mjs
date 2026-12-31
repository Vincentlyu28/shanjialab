import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

export async function ephemeralDatabase(t) {
  const db = await PGlite.create();
  const server = new PGLiteSocketServer({ db, port: 0, host: '127.0.0.1' });
  t.after(async () => {
    await server.stop();
    await db.close();
  });
  await db.exec('CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;');
  const sql = readFileSync('scripts/community.sql', 'utf8');
  await db.exec(sql);
  await db.exec(sql);
  for (const role of ['anon', 'authenticated', 'service_role']) {
    const result = await db.query("SELECT has_schema_privilege($1,'shanjia','usage') AS allowed", [role]);
    assert.equal(result.rows[0].allowed, false);
  }
  await db.exec('ALTER ROLE community_app LOGIN; GRANT INSERT ON shanjia.hospital_admin TO community_app;');
  await server.start();
  process.env.HOSPITAL_DATABASE_URL = 'postgresql://community_app@' + server.getServerConn() + '/postgres';
  return db;
}
