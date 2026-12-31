import { type CommunityDB } from './community-db';
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { NextApiRequest, NextApiResponse } from 'next';
import { agreementVersion } from '@/app/hospital/community/model';

const day = 86400000;
export const digest = (value: string) => createHash('sha256').update(value).digest('hex');
export class Invalid extends Error {}
export function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Invalid(message);
}
export function field(value: unknown, max: number, label: string) {
  check(typeof value === 'string' && value.trim() && value.trim().length <= max, '请检查' + label + '。');
  return value.trim();
}
export function install(db: DatabaseSync) {
  db.exec(`
 PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS registration_invite(id INTEGER PRIMARY KEY CHECK(id=1),secret TEXT NOT NULL,hash TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS tool_files(
 tool TEXT,version INTEGER,html TEXT NOT NULL,github TEXT,PRIMARY KEY(tool,version));
 CREATE TABLE IF NOT EXISTS applications(
 id TEXT PRIMARY KEY,email TEXT NOT NULL, intro TEXT NOT NULL,state TEXT NOT NULL,created INTEGER NOT NULL,
 invite TEXT UNIQUE,expires INTEGER,consent TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS invitation_notes(application TEXT PRIMARY KEY,note TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS doctors(
 id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,name TEXT NOT NULL,alias TEXT NOT NULL,
 hospital TEXT NOT NULL,specialty TEXT NOT NULL,age INTEGER,gender TEXT,salt TEXT NOT NULL,
 verifier TEXT NOT NULL,created INTEGER NOT NULL,consent TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS logins(
 token TEXT PRIMARY KEY,doctor TEXT NOT NULL,expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS attempts(bucket TEXT PRIMARY KEY,tries INTEGER NOT NULL,expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS declarations(tool TEXT,version INTEGER,terms TEXT,created INTEGER,PRIMARY KEY(tool,version));
 CREATE TABLE IF NOT EXISTS activity(
 tool TEXT,version INTEGER,actor TEXT,kind TEXT,created INTEGER,
 PRIMARY KEY(tool,version,actor,kind));
 CREATE TABLE IF NOT EXISTS remarks(
 id TEXT PRIMARY KEY,tool TEXT,version INTEGER,doctor TEXT,alias TEXT,body TEXT,status TEXT,created INTEGER);
 CREATE INDEX IF NOT EXISTS remarks_by_tool ON remarks(tool,status,created);
 CREATE INDEX IF NOT EXISTS revisions_by_owner ON revisions(owner,created);
 `);
}
export function emailOf(value: unknown) {
  const email = field(value, 190, '邮箱').toLowerCase();
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), '请使用有效的邮箱地址。');
  return email;
}
export function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }, (err, key) =>
      err ? reject(err) : resolve(key),
    ),
  );
}
export async function throttle(db: CommunityDB, bucket: string, limit: number) {
  await db.prepare('DELETE FROM attempts WHERE expires<=?').run(Date.now());
  const r = await db
    .prepare(
      'INSERT INTO attempts VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET tries=attempts.tries+1 RETURNING tries',
    )
    .get(digest(bucket), Date.now() + 10 * 60000);
  check(Number(r?.tries) <= limit, '操作较频繁，请稍后再试。');
}
export function cookie(res: NextApiResponse, name: string, value: string, seconds: number, secure: boolean) {
  res.setHeader(
    'Set-Cookie',
    name +
      '=' +
      value +
      '; Path=/api/hospital; HttpOnly; SameSite=Strict; Max-Age=' +
      seconds +
      (secure ? '; Secure' : ''),
  );
}
export async function session(db: CommunityDB, req: NextApiRequest) {
  const token = digest(req.cookies.sj_session || '');
  return await db
    .prepare(
      'SELECT id,email,name,alias,hospital,specialty,age,gender,created FROM doctors WHERE id=(SELECT doctor FROM logins WHERE token=? AND expires>?)',
    )
    .get(token, Date.now());
}
export function personalAlias(input: unknown) {
  const alias = field(input, 32, '个人昵称');
  check(
    !alias.replace(/[\s\u200B-\u200D\uFEFF]/gu, '').includes('山甲共创团队'),
    '请使用个人昵称，不可使用团队署名。',
  );
  return alias;
}
export const privileged = [
  'logs',
  'team',
  'grant',
  'teamInvite',
  'teamCancel',
  'doctors',
  'linkLegacy',
  'overview',
  'queue',
  'reviewFile',
  'archive',
  'approve',
  'return',
  'withdraw',
  'inviteStatus',
  'inviteConfigure',
  'moderate',
  'commentsQueue',
];
export async function accounts(
  req: NextApiRequest,
  res: NextApiResponse,
  db: CommunityDB,
  owner: string | undefined,
  secure: boolean,
) {
  const { action, id, terms } = req.body;
  const now = Date.now();
  if (action === 'logout') {
    await db.prepare('DELETE FROM logins WHERE token=?').run(digest(req.cookies.sj_session || ''));
    cookie(res, 'sj_session', '', 0, secure);
    return { ok: true };
  }
  if (action === 'login' || action === 'register') {
    const email = emailOf(req.body.email);
    await throttle(db, 'auth:' + req.socket.remoteAddress, 60);
    await throttle(db, 'mail:' + email, 12);
    const password = req.body.password;
    check(
      typeof password === 'string' && password.length >= 10 && password.length <= 128,
      '密码须为 10 至 128 个字符。',
    );
    let doctor: string;
    if (action === 'register') {
      check(terms === agreementVersion, '请阅读并同意共创须知及个人信息说明。');
      const invite = digest(field(req.body.invite, 64, '管理员提供的固定邀请码'));
      const valid = async () =>
        check(
          await db.prepare('SELECT 1 FROM registration_invite WHERE id=1 AND hash=?').get(invite),
          '邀请码不正确或尚未启用，请联系管理员。',
        );
      await valid();
      const alias = req.body.alias?.trim()
        ? personalAlias(req.body.alias)
        : '山甲医生·' + randomUUID().slice(0, 6);
      const salt = randomBytes(16).toString('hex');
      const verifier = (await derive(password, salt)).toString('hex');
      doctor = randomUUID();
      await db.exec('BEGIN IMMEDIATE');
      await valid();
      check(!(await db.prepare('SELECT id FROM doctors WHERE email=?').get(email)), '该邮箱已注册。');
      await db
        .prepare("INSERT INTO doctors VALUES(?,?,'',?,'','',NULL,NULL,?,?,?,?)")
        .run(doctor, email, alias, salt, verifier, now, terms);
      await db
        .prepare('INSERT INTO creators(owner,public_id,alias,created) VALUES(?,?,?,?)')
        .run(doctor, randomUUID(), alias, now);
    } else {
      const user = await db.prepare('SELECT id,salt,verifier FROM doctors WHERE email=?').get(email);
      const actual = await derive(password, String(user?.salt || randomBytes(16).toString('hex')));
      check(user && timingSafeEqual(actual, Buffer.from(String(user.verifier), 'hex')), '邮箱或密码不正确。');
      doctor = String(user.id);
      await db.exec('BEGIN IMMEDIATE');
    }
    const value = randomBytes(32).toString('base64url');
    await db
      .prepare('DELETE FROM logins WHERE token=? OR expires<=?')
      .run(digest(req.cookies.sj_session || ''), now);
    await db.prepare('INSERT INTO logins VALUES(?,?,?)').run(digest(value), doctor, now + 7 * day);
    await db.exec('COMMIT');
    cookie(res, 'sj_session', value, 604800, secure);
    return { ok: true };
  }
  if (action === 'commentsQueue') {
    return await db
      .prepare(
        "SELECT m.*,json_extract(r.payload,'$.name') AS name FROM remarks m JOIN revisions r ON r.id=m.tool AND r.version=m.version WHERE m.status='pending' ORDER BY m.created",
      )
      .all();
  }
  if (action === 'moderate') {
    const { decision } = req.body;
    check(req.body.confirmed === true && ['approved', 'returned'].includes(decision), '请选择处理方式。');
    const result = await db
      .prepare("UPDATE remarks SET status=? WHERE id=? AND status='pending' AND doctor<>?")
      .run(decision, field(id, 40, '评论'), owner || '');
    check(result.changes, '不能审核自己的评论或该评论已处理。');
    return { ok: true };
  }
}

export async function metrics(db: CommunityDB, id: string, version: number, owner?: string) {
  const rows = await db
    .prepare(
      'SELECT kind,count(*) AS n,max(CASE WHEN actor=? THEN 1 ELSE 0 END) AS active FROM activity WHERE tool=? AND version=? GROUP BY kind',
    )
    .all(owner || '', id, version);
  const author = await db.prepare('SELECT owner FROM revisions WHERE id=? AND version=?').get(id, version);
  const fans = (await db
    .prepare(
      'SELECT count(*) AS n,max(CASE WHEN actor=? THEN 1 ELSE 0 END) AS active FROM subscriptions WHERE author=?',
    )
    .get(owner || '', author?.owner || ''))!;
  const activity = rows.filter((r) => r.kind !== 'follows');
  activity.push({ ...fans, kind: 'follows' });
  const comments = await db
    .prepare(
      'SELECT id,alias,body,created,(SELECT public_id FROM creators WHERE owner=remarks.doctor) AS "profileId" FROM remarks WHERE tool=? AND version=? AND status=\'approved\' ORDER BY created DESC',
    )
    .all(id, version);
  return {
    counts: { ...Object.fromEntries(activity.map((row) => [row.kind, row.n])), comments: comments.length },
    comments,
    active: activity.filter((row) => row.active).map((row) => row.kind),
  };
}
export async function interact(
  req: NextApiRequest,
  res: NextApiResponse,
  db: CommunityDB,
  owner: string | undefined,
  secure: boolean,
) {
  const { action, version, kind } = req.body;
  const id = field(req.body.id, 40, '工具编号');
  check(Number.isInteger(version), '无效版本。');
  const tool = await db
    .prepare("SELECT owner FROM revisions WHERE id=? AND version=? AND status='approved'")
    .get(id, version);
  check(tool, '该版本已下线，请刷新。');
  if (action === 'comment') {
    check(owner, '请先登录。');
    const author = await db.prepare('SELECT public_id,alias FROM creators WHERE owner=?').get(owner);
    check(author && author.alias, '请先设置个人昵称。');
    personalAlias(author.alias);
    check(
      req.body.profileId === author.public_id && req.body.alias === author.alias,
      '当前个人身份已变化，请刷新并重新确认。',
    );
    const body = field(req.body.body, 400, '评论内容');
    check(req.body.confirmed === true, '请先确认评论不含敏感信息。');
    await throttle(db, 'comment:' + owner, 15);
    await db
      .prepare("INSERT INTO remarks SELECT ?,?,?,owner,alias,?,'pending',? FROM creators WHERE owner=?")
      .run(randomUUID(), id, version, body, Date.now(), owner);
  } else if (action === 'activity') {
    check(['views', 'clicks', 'shares', 'hearts', 'likes', 'saves', 'follows'].includes(kind), '无效操作。');
    const toggle = ['hearts', 'likes', 'saves', 'follows'].includes(kind);
    if (toggle) check(owner && typeof req.body.on === 'boolean', '请先登录。');
    if (kind === 'follows') {
      check(owner && owner !== tool.owner, '不能关注自己。');
      if (req.body.on)
        await db
          .prepare('INSERT INTO subscriptions VALUES(?,?,?) ON CONFLICT DO NOTHING')
          .run(owner, tool.owner, Date.now());
      else await db.prepare('DELETE FROM subscriptions WHERE actor=? AND author=?').run(owner, tool.owner);
      return await metrics(db, id, version, owner);
    }
    let actor = owner || req.cookies.sj_reader;
    if (!actor) {
      actor = randomUUID();
      cookie(res, 'sj_reader', actor, 86400, secure);
    }
    if (!toggle) actor = digest(actor + Math.floor(Date.now() / day));
    if (toggle && !req.body.on)
      await db
        .prepare('DELETE FROM activity WHERE tool=? AND version=? AND actor=? AND kind=?')
        .run(id, version, actor, kind);
    else
      await db
        .prepare('INSERT INTO activity VALUES(?,?,?,?,?) ON CONFLICT DO NOTHING')
        .run(id, version, actor, kind, Date.now());
  }
  return await metrics(db, id, version, owner);
}
