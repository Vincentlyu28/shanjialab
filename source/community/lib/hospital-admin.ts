import { hosted, hostedKey, type CommunityDB } from './community-db';
import { createCipheriv, createDecipheriv, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import type { NextApiRequest, NextApiResponse } from 'next';
import { Secret, TOTP } from 'otpauth';
import { check, field, emailOf, derive, digest, throttle, cookie, Invalid } from './community-server';

const sessionName = 'sj_hospital_admin';
const challengeDuration = 300,
  sessionDuration = 3600;
export function installAdmin(db: DatabaseSync) {
  db.exec(`
CREATE TABLE IF NOT EXISTS hospital_admin (
 id INTEGER PRIMARY KEY CHECK(id=1), account TEXT NOT NULL, salt TEXT NOT NULL, verifier TEXT NOT NULL,
 seed TEXT NOT NULL, last_step INTEGER NOT NULL, recovery TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS review_team(
 account TEXT PRIMARY KEY,doctor TEXT UNIQUE NOT NULL,role TEXT NOT NULL,salt TEXT NOT NULL,verifier TEXT NOT NULL,seed TEXT,last_step INTEGER,recovery TEXT);
CREATE TABLE IF NOT EXISTS staff_invitations(
 id TEXT NOT NULL UNIQUE,account TEXT PRIMARY KEY,role TEXT NOT NULL CHECK(role IN ('reviewer','admin')),
 hash TEXT NOT NULL UNIQUE,expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS admin_tickets (
 token TEXT PRIMARY KEY, stage TEXT NOT NULL, expires INTEGER NOT NULL,
 account TEXT NOT NULL, salt TEXT, verifier TEXT, seed TEXT);
`);
}
function token(req: NextApiRequest) {
  return digest(req.cookies[sessionName] || '');
}
export async function adminSession(db: CommunityDB, req: NextApiRequest) {
  return await db
    .prepare(
      "SELECT t.account,t.expires,coalesce(r.role,'primary') AS role,r.doctor FROM admin_tickets t LEFT JOIN review_team r ON r.account=t.account WHERE stage='session' AND token=? AND expires>? AND (r.seed IS NOT NULL OR EXISTS(SELECT 1 FROM hospital_admin WHERE account=t.account))",
    )
    .get(token(req), Date.now());
}
export function seal(key: Buffer, value: string) {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key, iv);
  const content = Buffer.concat([c.update(value, 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), content]).toString('base64');
}
export function unseal(key: Buffer, encoded: string) {
  const bytes = Buffer.from(encoded, 'base64');
  const d = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12));
  d.setAuthTag(bytes.subarray(12, 28));
  return Buffer.concat([d.update(bytes.subarray(28)), d.final()]).toString('utf8');
}
function totp(account: string, secret: Secret | string) {
  return new TOTP({
    issuer: 'Shanjia Hospital',
    label: account,
    algorithm: 'SHA1',
    period: 30,
    digits: 6,
    secret,
  });
}
function validateOtp(account: string, secret: string, otp: unknown) {
  check(typeof otp === 'string' && /^\d{6}$/.test(otp), '请输入 FreeOTP 显示的 6 位动态码。');
  const clock = totp(account, secret),
    timestamp = Date.now();
  const delta = clock.validate({ token: otp, timestamp, window: 1 });
  check(delta !== null, '动态码不正确或已过期。请检查手机自动时间，再输入新码。');
  return clock.counter({ timestamp }) + delta;
}
function passwordOf(value: unknown) {
  check(
    typeof value === 'string' && value.trim().length >= 12 && value.length <= 128,
    '管理员密码须为 12 至 128 个字符。',
  );
  return value;
}
const equal = (a: string, b: string) => timingSafeEqual(Buffer.from(digest(a)), Buffer.from(digest(b)));
const expired = '验证已过期，请返回重新登录。';
export async function authenticateAdmin(
  db: CommunityDB,
  req: NextApiRequest,
  res: NextApiResponse,
  dir: string,
  local: boolean,
  secure: boolean,
) {
  const { action, account, password, otp, recovery, newPassword } = req.body;
  const keyPath = join(dir, 'admin.key');
  const primary = async () => await db.prepare('SELECT * FROM hospital_admin WHERE id=1').get();
  const ticketAccount = (await db.prepare('SELECT account FROM admin_tickets WHERE token=?').get(token(req)))
    ?.account;
  const who =
    action === 'adminLogin' || action === 'adminReplace' ? emailOf(account) : String(ticketAccount || '');
  const current = async () =>
    (await db.prepare('SELECT * FROM hospital_admin WHERE account=?').get(who)) ||
    (await db.prepare('SELECT * FROM review_team WHERE account=?').get(who));
  const admin = await current();
  const table = admin?.doctor ? 'review_team' : 'hospital_admin';
  const clear = async () => await db.prepare('DELETE FROM admin_tickets WHERE account=?').run(who);
  const existing = token(req);
  const key = () => {
    if (hosted()) return hostedKey();
    check(existsSync(keyPath), '本机缺少管理员加密文件，请从备份恢复。');
    return readFileSync(keyPath);
  };
  const issue = async (stage: string, user: string, salt = '', verifier = '', seed = '') => {
    const value = randomBytes(32).toString('base64url'),
      ttl = stage === 'session' ? sessionDuration : challengeDuration;
    const expires = Date.now() + ttl * 1000;
    await db.prepare('DELETE FROM admin_tickets WHERE token=? OR expires<=?').run(existing, Date.now());
    await db
      .prepare('INSERT INTO admin_tickets VALUES(?,?,?,?,?,?,?)')
      .run(digest(value), stage, expires, user, salt, verifier, seed);
    cookie(res, sessionName, value, ttl, secure);
    return { account: user, expires };
  };
  async function startBinding(
    stage: 'setup' | 'replace' | 'invited',
    user: string,
    salt: string,
    verifier: string,
  ) {
    const clock = totp(user, new Secret({ size: 20 }));
    const challenge = await issue(stage, user, salt, verifier, seal(key(), clock.secret.base32));
    return { ...challenge, uri: clock.toString() };
  }
  if (action === 'adminStatus') {
    return { configured: !!(await primary()), local, session: (await adminSession(db, req)) || null };
  }
  if (action === 'adminLogout') {
    await db.prepare('DELETE FROM admin_tickets WHERE token=?').run(existing);
    cookie(res, sessionName, '', 0, secure);
    return { ok: true };
  }
  if (action === 'adminSetup') {
    check(!(await primary()) && local, '管理员注册已关闭，请登录。');
    await throttle(db, 'admin:setup', 10);
    const user = emailOf(account);
    const salt = randomBytes(16).toString('hex'),
      verifier = (await derive(passwordOf(password), salt)).toString('hex');
    check(!(await primary()), '注册已完成，请刷新后登录。');
    if (!existsSync(keyPath)) writeFileSync(keyPath, randomBytes(32), { flag: 'wx', mode: 0o600 });
    return await startBinding('setup', user, salt, verifier);
  }
  if (action === 'adminAccept') {
    await throttle(db, 'admin:accept', 20);
    check((await primary()) && !(await adminSession(db, req)), '请先退出当前管理账号。');
    const user = emailOf(account),
      hash = digest(field(req.body.token, 64, '邀请链接'));
    const valid = async () =>
      check(
        await db
          .prepare('SELECT 1 FROM staff_invitations WHERE account=? AND hash=? AND expires>?')
          .get(user, hash, Date.now()),
        '邀请无效、已过期或邮箱不匹配，请联系主管理员。',
      );
    await valid();
    const salt = randomBytes(16).toString('hex'),
      verifier = (await derive(passwordOf(password), salt)).toString('hex');
    await db.exec('BEGIN IMMEDIATE');
    await valid();
    // A replacement or cancellation invalidates every outstanding challenge for this email.
    const binding = await startBinding('invited', user, salt, verifier);
    await db.exec('COMMIT');
    return binding;
  }
  if (action === 'adminLogin' || action === 'adminReplace' || action === 'adminPassword') {
    await throttle(db, 'admin:password', 15);
    const changing = action === 'adminPassword';
    if (changing) check(await adminSession(db, req), '请先登录管理员账号。');
    const user = who;
    check(typeof password === 'string' && password.length >= 10 && password.length <= 128, '请检查密码。');
    const verified = await derive(password, String(admin?.salt || randomBytes(16).toString('hex')));
    check(
      admin?.seed &&
        timingSafeEqual(verified, Buffer.from(String(admin.verifier), 'hex')) &&
        (changing || emailOf(account) === user),
      '管理员邮箱或密码不正确。',
    );
    check((await current())?.verifier === admin.verifier && (await current())?.seed === admin.seed, expired);
    if (action === 'adminLogin') return await issue('verify', user);
    if (action === 'adminReplace') {
      check(
        equal(digest(field(recovery, 96, '恢复码')), String(admin.recovery)) &&
          (await current())?.recovery === admin.recovery,
        '恢复码不正确或已失效。',
      );
      return await startBinding('replace', user, String(admin.salt), String(admin.verifier));
    }
    check(newPassword !== password, '请使用不同的新密码。');
    const salt = randomBytes(16).toString('hex'),
      verifier = (await derive(passwordOf(newPassword), salt)).toString('hex');
    await db.exec('BEGIN IMMEDIATE');
    check((await adminSession(db, req)) && (await current())?.verifier === admin.verifier, expired);
    const step = validateOtp(user, unseal(key(), String(admin.seed)), otp);
    check(
      (
        await db
          .prepare('UPDATE ' + table + ' SET salt=?,verifier=?,last_step=? WHERE last_step<? AND account=?')
          .run(salt, verifier, step, step, who)
      ).changes === 1,
      '请等待下一枚动态码。',
    );
    await clear();
    await db.exec('COMMIT');
    cookie(res, sessionName, '', 0, secure);
    return { ok: true };
  }
  if (action === 'adminVerify') {
    await throttle(db, 'admin:otp', 15);
    const challenge = await db
      .prepare(
        "SELECT * FROM admin_tickets WHERE token=? AND stage IN ('setup','replace','verify','invited') AND expires>?",
      )
      .get(existing, Date.now());
    check(challenge, expired);
    await throttle(db, 'admin:step:' + existing, 5);
    await db.exec('BEGIN IMMEDIATE');
    check(
      (await db.prepare('DELETE FROM admin_tickets WHERE token=? AND expires>?').run(existing, Date.now()))
        .changes === 1,
      expired,
    );
    const user = String(challenge.account);
    let backup: string | undefined;
    let role = admin?.role || 'primary';
    if (challenge.stage === 'verify') {
      const row = await current();
      check(row, expired);
      const step = validateOtp(user, unseal(key(), String(row.seed)), otp);
      check(
        (
          await db
            .prepare('UPDATE ' + table + ' SET last_step=? WHERE last_step<? AND account=?')
            .run(step, step, who)
        ).changes === 1,
        '该动态码已经使用，请等待下一枚动态码。',
      );
    } else {
      const initial = challenge.stage === 'setup';
      const invitation =
        challenge.stage === 'invited'
          ? await db
              .prepare('SELECT role FROM staff_invitations WHERE account=? AND expires>?')
              .get(user, Date.now())
          : undefined;
      if (challenge.stage === 'invited') check(invitation && !(await current()), expired);
      else
        check(
          initial
            ? local && !(await primary())
            : !!(await current()) && (await current())?.verifier === challenge.verifier,
          expired,
        );
      const step = validateOtp(user, unseal(key(), String(challenge.seed)), otp);
      backup = randomBytes(16).toString('hex').toUpperCase().match(/.{4}/g)!.join('-');
      if (initial)
        await db
          .prepare('INSERT INTO hospital_admin VALUES(1,?,?,?,?,?,?)')
          .run(user, challenge.salt, challenge.verifier, challenge.seed, step, digest(backup));
      else if (invitation) {
        role = String(invitation.role);
        // New members use an opaque staff identifier in the legacy doctor column.
        await db
          .prepare(
            'INSERT INTO review_team(account,doctor,role,salt,verifier,seed,last_step,recovery) VALUES(?,?,?,?,?,?,?,?)',
          )
          .run(
            user,
            'staff:' + randomUUID(),
            role,
            challenge.salt,
            challenge.verifier,
            challenge.seed,
            step,
            digest(backup),
          );
        await db.prepare('DELETE FROM staff_invitations WHERE account=?').run(user);
        await db
          .prepare('INSERT INTO hospital_log(actor,event,title,created) VALUES(?,?,?,?)')
          .run(user, '接受管理邀请', role === 'admin' ? '管理员' : '审核员', Date.now());
      } else
        check(
          (
            await db
              .prepare('UPDATE ' + table + ' SET seed=?,last_step=?,recovery=? WHERE account=?')
              .run(challenge.seed, step, digest(backup), user)
          ).changes === 1,
          expired,
        );
      await clear();
    }
    const session = await issue('session', user);
    await db.exec('COMMIT');
    return { session: { ...session, role }, backup };
  }
  throw new Invalid('未知管理员操作。');
}
