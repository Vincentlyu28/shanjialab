import { randomBytes } from 'node:crypto';
import { connectCommunity, hostedKey } from './community-db';
import { digest } from './community-server';
import { seal, unseal } from './hospital-admin';
import { audit } from './hospital-social';

// Run under the same transaction lock used for manual invitation changes.
export async function initializeRegistration() {
  const db = await connectCommunity();
  try {
    await db.exec('BEGIN IMMEDIATE');
    const mark = await db
      .prepare("INSERT INTO hospital_updates(name) VALUES('registration_launch_v1') ON CONFLICT DO NOTHING")
      .run();
    if (mark.changes && !(await db.prepare('SELECT 1 FROM registration_invite').get()) &&
        !(await db.prepare("SELECT 1 FROM hospital_log WHERE event IN ('停用固定邀请码','设置固定邀请码') LIMIT 1").get())) {
      if (!(await db.prepare('SELECT 1 FROM hospital_admin WHERE id=1').get())) throw Error('Owner required');
      const code = randomBytes(10).toString('hex');
      const key = hostedKey();
      const encrypted = seal(key, code);
      if (unseal(key, encrypted) !== code) throw Error('Invitation setup failed');
      await db.prepare('INSERT INTO registration_invite VALUES(1,?,?)').run(encrypted, digest(code));
      await audit(db, '系统', '首次开放医生注册并生成固定邀请码');
    }
    await db.exec('COMMIT');
  } catch {
    if (db.isTransaction) await db.exec('ROLLBACK');
    throw Error('Community startup check failed');
  } finally {
    db.close();
  }
}
