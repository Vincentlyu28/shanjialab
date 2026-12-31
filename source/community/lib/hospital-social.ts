import { type CommunityDB } from './community-db';
import { pinyin } from 'pinyin-pro';
import { picture } from './doctor-media';
import { randomUUID, randomBytes } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { NextApiRequest } from 'next';
import { check, personalAlias, field, throttle, session, emailOf, digest } from './community-server';
import { adminSession } from './hospital-admin';

type Staff = Awaited<ReturnType<typeof adminSession>>;
export const staffOwner = 'staff:primary';
export function installSocial(db: DatabaseSync) {
  db.exec(`
 CREATE TABLE IF NOT EXISTS creators(owner TEXT PRIMARY KEY,public_id TEXT UNIQUE NOT NULL,alias TEXT NOT NULL,bio TEXT NOT NULL DEFAULT '',legacy INTEGER NOT NULL DEFAULT 0,created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS subscriptions(actor TEXT,author TEXT,created INTEGER,PRIMARY KEY(actor,author));
 CREATE INDEX IF NOT EXISTS author_fans ON subscriptions(author);
 CREATE TABLE IF NOT EXISTS correspondence(id INTEGER PRIMARY KEY,sender TEXT NOT NULL,receiver TEXT NOT NULL,body TEXT NOT NULL,created INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS mail_to ON correspondence(receiver,id);
 CREATE INDEX IF NOT EXISTS mail_from ON correspondence(sender,id);
 CREATE TABLE IF NOT EXISTS hospital_log(seq INTEGER PRIMARY KEY AUTOINCREMENT,actor TEXT NOT NULL,event TEXT NOT NULL,tool TEXT,version INTEGER,title TEXT,reason TEXT,created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS portraits(owner TEXT PRIMARY KEY,avatar TEXT NOT NULL DEFAULT '',background TEXT NOT NULL DEFAULT '');
 CREATE TABLE IF NOT EXISTS work_media(tool TEXT,version INTEGER,video BLOB,github TEXT,PRIMARY KEY(tool,version));
 CREATE TABLE IF NOT EXISTS hospital_updates(name TEXT PRIMARY KEY);
 `);
  if (db.prepare("SELECT 1 FROM hospital_updates WHERE name='personal2'").get()) return;
  db.exec('BEGIN IMMEDIATE');
  if (db.prepare("INSERT OR IGNORE INTO hospital_updates VALUES('profiles1')").run().changes) {
    db.exec(`
 INSERT OR IGNORE INTO creators(owner,public_id,alias,created) SELECT id,lower(hex(randomblob(16))),alias,created FROM doctors;
 INSERT OR IGNORE INTO creators(owner,public_id,alias,legacy,created) SELECT owner,lower(hex(randomblob(16))),json_extract(payload,'$.author'),1,created FROM revisions ORDER BY status='approved' DESC, created DESC;
 INSERT OR IGNORE INTO subscriptions SELECT a.actor,r.owner,a.created FROM activity a JOIN revisions r ON r.id=a.tool AND r.version=a.version JOIN creators c ON c.owner=a.actor WHERE a.kind='follows' AND a.actor<>r.owner AND r.version=(SELECT max(version) FROM revisions WHERE id=r.id AND status IN ('approved','withdrawn','replaced'));
 INSERT INTO hospital_log(actor,event,tool,version,title,reason,created) SELECT '历史记录','历史投稿',id,version,json_extract(payload,'$.name'),'',created FROM revisions;
 INSERT INTO hospital_log(actor,event,tool,version,title,reason,created) SELECT '历史记录','历史处理',id,version,json_extract(payload,'$.name'),reason,decided FROM revisions WHERE decided IS NOT NULL;
 `);
    db.prepare('INSERT INTO creators(owner,public_id,alias,created) VALUES(?,?,?,?)').run(
      staffOwner,
      randomUUID(),
      '',
      Date.now(),
    );
  }
  db.exec(`
  UPDATE creators SET alias='' WHERE alias='山甲共创团队';
  UPDATE doctors SET alias='' WHERE alias='山甲共创团队';
  UPDATE remarks SET alias='个人用户' WHERE alias='山甲共创团队';
  INSERT OR IGNORE INTO hospital_updates VALUES('personal2');
  COMMIT;`);
}
export async function audit(
  db: CommunityDB,
  actor: string,
  event: string,
  id = '',
  version = 0,
  reason = '',
  title = '',
) {
  const row =
    id && version
      ? await db
          .prepare("SELECT json_extract(payload,'$.name') AS name FROM revisions WHERE id=? AND version=?")
          .get(id, version)
      : undefined;
  await db
    .prepare('INSERT INTO hospital_log(actor,event,tool,version,title,reason,created) VALUES(?,?,?,?,?,?,?)')
    .run(actor, event, id, version, String(row?.name || title), reason, Date.now());
}
export async function creator(db: CommunityDB, owner: string) {
  return await db
    .prepare('SELECT public_id AS \"creatorId\",alias AS \"creatorAlias\",legacy FROM creators WHERE owner=?')
    .get(owner);
}
export function staffLabel(staff: Staff) {
  return (staff?.role === 'reviewer' ? '审核员' : '管理员') + ' · ' + String(staff?.account);
}
export async function people(db: CommunityDB, req: NextApiRequest, owner: string | undefined, staff: Staff) {
  const { action, profileId, confirmed, id, version } = req.body;
  const person = async () =>
    await db.prepare('SELECT * FROM creators WHERE public_id=?').get(field(profileId, 50, '主页编号'));
  if (action === 'directory') {
    const rows = await db
      .prepare(
        `SELECT public_id AS \"profileId\", coalesce(nullif(c.alias,''),'山甲医生·'||substr(public_id,1,6)) AS alias,c.bio,coalesce(p.avatar,'') AS avatar,
 (SELECT count(*) FROM subscriptions WHERE author=c.owner) AS fans,
 (SELECT count(*) FROM revisions WHERE owner=c.owner AND status='approved') AS works
 FROM creators c JOIN doctors d ON d.id=c.owner LEFT JOIN portraits p ON p.owner=c.owner`,
      )
      .all();
    const ordered = rows.map((row) => ({
      row,
      key: pinyin(String(row.alias), { toneType: 'none', separator: '' }),
    }));
    return ordered
      .sort(
        (a, b) =>
          a.key.localeCompare(b.key, 'en', { numeric: true, sensitivity: 'base' }) ||
          String(a.row.profileId).localeCompare(String(b.row.profileId)),
      )
      .map((o) => o.row);
  }
  if (action === 'profile') {
    const p = await person();
    check(
      p &&
        (!p.legacy ||
          (await db.prepare("SELECT 1 FROM revisions WHERE owner=? AND status='approved'").get(p.owner))),
      '该作者暂无公开主页。',
    );
    const count = await db
      .prepare(
        `SELECT (SELECT count(*) FROM subscriptions WHERE author=?) AS fans,
 (SELECT count(*) FROM subscriptions WHERE actor=?) AS following,
 EXISTS(SELECT 1 FROM subscriptions WHERE actor=? AND author=?) AS followed,
 (SELECT count(*) FROM activity a JOIN revisions r ON a.tool=r.id AND a.version=r.version WHERE r.owner=? AND r.status='approved' AND a.kind='likes') AS likes,
 (SELECT count(*) FROM activity a JOIN revisions r ON a.tool=r.id AND a.version=r.version WHERE r.owner=? AND r.status='approved' AND a.kind='saves') AS saves`,
      )
      .get(p.owner, p.owner, owner || '', p.owner, p.owner, p.owner);
    const library =
      owner === p.owner && ['hearts', 'likes', 'saves'].includes(req.body.library) ? req.body.library : '';
    const works = (
      await db
        .prepare(
          `SELECT r.id,r.version,r.created,r.payload,
 (SELECT count(*) FROM activity WHERE tool=r.id AND version=r.version AND kind='hearts') AS hearts,
 EXISTS(SELECT 1 FROM activity WHERE tool=r.id AND version=r.version AND kind='hearts' AND actor=?) AS hearted,
 (SELECT count(*) FROM activity WHERE tool=r.id AND version=r.version AND kind='likes') AS likes,
 (SELECT count(*) FROM activity WHERE tool=r.id AND version=r.version AND kind='saves') AS saves,
 EXISTS(SELECT 1 FROM activity WHERE tool=r.id AND version=r.version AND kind='likes' AND actor=?) AS liked,
 EXISTS(SELECT 1 FROM activity WHERE tool=r.id AND version=r.version AND kind='saves' AND actor=?) AS saved
 FROM revisions r WHERE status='approved' AND
 ((?='' AND owner=?) OR EXISTS(SELECT 1 FROM activity a WHERE a.tool=r.id AND a.version=r.version AND a.actor=? AND a.kind=?)) ORDER BY decided DESC`,
        )
        .all(owner || '', owner || '', owner || '', library, p.owner, p.owner, library)
    ).map(({ payload, ...r }) => ({ ...JSON.parse(String(payload)), ...r }));
    return {
      ...(await db.prepare('SELECT avatar,background FROM portraits WHERE owner=?').get(p.owner)),
      library,
      profileId: p.public_id,
      alias: p.alias || '山甲医生·' + String(p.public_id).slice(0, 6),
      bio: p.bio,
      mine: p.owner === owner,
      legacy: !!p.legacy,
      logged: !!owner,
      ...count,
      works,
    };
  }
  if (action === 'editProfile') {
    check(owner && confirmed === true, '请登录后确认修改。');
    check((await creator(db, owner))?.creatorId === profileId, '请刷新后确认个人身份。');
    const alias = personalAlias(req.body.alias),
      bio = req.body.bio?.trim() ? field(req.body.bio, 90, '一句话简介') : '';
    const avatar = req.body.avatar === undefined ? null : await picture(req.body.avatar, 'avatar');
    const background =
      req.body.background === undefined ? null : await picture(req.body.background, 'background');
    check((await session(db, req))?.id === owner, '请重新登录。');
    await db.exec('BEGIN IMMEDIATE');
    await db.prepare('INSERT INTO portraits(owner) VALUES(?) ON CONFLICT DO NOTHING').run(owner);
    await db
      .prepare(
        'UPDATE portraits SET avatar=coalesce(?,avatar),background=coalesce(?,background) WHERE owner=?',
      )
      .run(avatar, background, owner);
    await db.prepare('UPDATE creators SET alias=?,bio=? WHERE owner=?').run(alias, bio, owner);
    if (req.body.identity === 'doctor') {
      const optional = (key: string, n: number, label: string) =>
        req.body[key]?.trim() ? field(req.body[key], n, label) : '';
      const age = req.body.age ? Number(req.body.age) : null,
        gender = req.body.gender || null;
      check(age === null || (Number.isInteger(age) && age >= 18 && age <= 110), '请输入有效的年龄。');
      check([null, '女', '男', '其他'].includes(gender), '请检查性别。');
      check(
        (
          await db
            .prepare('UPDATE doctors SET alias=?,name=?,hospital=?,specialty=?,age=?,gender=? WHERE id=?')
            .run(
              alias,
              optional('name', 36, '姓名'),
              optional('hospital', 100, '医院'),
              optional('specialty', 48, '专科'),
              age,
              gender,
              owner,
            )
        ).changes,
        '请确认医生身份。',
      );
    } else await db.prepare('UPDATE doctors SET alias=? WHERE id=?').run(alias, owner);
    await db.prepare('UPDATE remarks SET alias=? WHERE doctor=?').run(alias, owner);
    await db.exec('COMMIT');
    return { ok: true };
  }
  if (action === 'follow') {
    const p = await person();
    check(owner && p && p.owner !== owner && typeof req.body.on === 'boolean', '登录后才能关注其他作者。');
    if (req.body.on)
      await db
        .prepare('INSERT INTO subscriptions VALUES(?,?,?) ON CONFLICT DO NOTHING')
        .run(owner, p.owner, Date.now());
    else await db.prepare('DELETE FROM subscriptions WHERE actor=? AND author=?').run(owner, p.owner);
    return { ok: true };
  }
  if (action === 'inbox' || action === 'message') {
    check(owner, '请先登录。');
    if (action === 'message') {
      check((await creator(db, owner))?.creatorAlias, '请先在我的主页设置个人昵称。');
      check(req.body.sender === (await creator(db, owner))?.creatorId, '当前个人身份已变化，请刷新。');
      const to = await person();
      check(to && !to.legacy && to.owner !== owner, '暂时不能联系该作者。');
      const body = field(req.body.body, 400, '私信');
      check(confirmed === true, '请确认发送。');
      await throttle(db, 'message:' + owner, 20);
      await db
        .prepare('INSERT INTO correspondence(sender,receiver,body,created) VALUES(?,?,?,?)')
        .run(owner, to.owner, body, Date.now());
      return { ok: true };
    }
    return await db
      .prepare(
        `SELECT m.id,m.body,m.created,c.public_id AS \"profileId\",c.alias,m.sender=? AS sent FROM correspondence m JOIN creators c ON c.owner=CASE WHEN m.sender=? THEN m.receiver ELSE m.sender END WHERE m.receiver=? OR m.sender=? ORDER BY m.id DESC LIMIT 100`,
      )
      .all(owner, owner, owner, owner);
  }
  if (!staff) return;
  if (action === 'logs') {
    const before = Number(req.body.before) || Number.MAX_SAFE_INTEGER;
    const q = String(req.body.search || '')
      .trim()
      .slice(0, 80);
    return await db
      .prepare(
        "SELECT * FROM hospital_log WHERE seq<? AND instr(actor||event||coalesce(title,'')||coalesce(reason,'')||coalesce(tool,''),?)>0 ORDER BY seq DESC LIMIT 51",
      )
      .all(before, q);
  }
  if (action === 'doctors') {
    check(staff.role !== 'reviewer', '仅管理员可查看医生列表。');
    return await db
      .prepare(
        `
      SELECT c.alias,c.public_id AS \"profileId\",d.hospital,d.specialty,d.created,
        (SELECT count(*) FROM revisions WHERE owner=d.id AND status='approved') AS live,
        (SELECT count(*) FROM revisions WHERE owner=d.id AND status='pending') AS pending,
        (SELECT count(*) FROM subscriptions WHERE author=d.id) AS fans
      FROM doctors d JOIN creators c ON c.owner=d.id ORDER BY d.created DESC`,
      )
      .all();
  }
  if (['team', 'grant', 'teamInvite', 'teamCancel'].includes(action)) {
    check(staff.role === 'primary', '只有主管理员可以管理团队。');
    if (action === 'team') {
      return {
        members: await db
          .prepare(
            'SELECT doctor AS id,account,role,seed IS NOT NULL AS bound FROM review_team ORDER BY account',
          )
          .all(),
        invitations: await db
          .prepare('SELECT id,account,role,expires FROM staff_invitations ORDER BY expires DESC')
          .all(),
      };
    }
    check(confirmed === true, '请确认管理操作。');
    const account = emailOf(req.body.account),
      role = req.body.role;
    await db.exec('BEGIN IMMEDIATE');
    check((await adminSession(db, req))?.role === 'primary', '请重新登录主管理员账号。');
    check(
      !(await db.prepare('SELECT 1 FROM hospital_admin WHERE account=?').get(account)),
      '不能更改主管理员。',
    );
    const member = await db
      .prepare('SELECT doctor,role,seed IS NOT NULL AS bound FROM review_team WHERE account=?')
      .get(account);
    const invitation = await db.prepare('SELECT id FROM staff_invitations WHERE account=?').get(account);
    let result: object = { ok: true };
    if (action === 'teamInvite') {
      check(!/[,;<>]/.test(account), '每次只能邀请一个邮箱。');
      check(!member && ['admin', 'reviewer'].includes(role), '请检查邮箱与角色，已加入的成员无需邀请。');
      check((invitation?.id || '') === (id ?? ''), '邀请已变更，请刷新后重试。');
      const token = randomBytes(32).toString('base64url'),
        expires = Date.now() + 48 * 3600000;
      await db
        .prepare(
          'INSERT INTO staff_invitations(id,account,role,hash,expires) VALUES(?,?,?,?,?) ON CONFLICT(account) DO UPDATE SET id=excluded.id,role=excluded.role,hash=excluded.hash,expires=excluded.expires',
        )
        .run(randomUUID(), account, role, digest(token), expires);
      await audit(
        db,
        staffLabel(staff),
        invitation ? '重新邀请' : '邀请成员',
        '',
        0,
        role === 'admin' ? '管理员' : '审核员',
        account,
      );
      result = { token, expires };
    } else if (action === 'teamCancel') {
      check(invitation && invitation.id === id, '邀请已处理，请刷新。');
      await db.prepare('DELETE FROM staff_invitations WHERE account=?').run(account);
      await audit(db, staffLabel(staff), '撤销邀请', '', 0, field(req.body.reason, 300, '撤销理由'), account);
    } else {
      check(
        member &&
          member.doctor === id &&
          member.role === req.body.expected &&
          role !== member.role &&
          (role === 'none' || (member.bound && ['admin', 'reviewer'].includes(role))),
        '请刷新成员状态后重试。',
      );
      const note = role === 'none' ? field(req.body.reason, 300, '撤销理由') : '';
      if (role === 'none') await db.prepare('DELETE FROM review_team WHERE account=?').run(account);
      else await db.prepare('UPDATE review_team SET role=? WHERE account=?').run(role, account);
      await audit(
        db,
        staffLabel(staff),
        role === 'none' ? '撤销管理权限' : role === 'admin' ? '授予管理权限' : '授予审核权限',
        '',
        0,
        note,
        account,
      );
    }
    await db.prepare('DELETE FROM admin_tickets WHERE account=?').run(account);
    await db.exec('COMMIT');
    return result;
  }
  if (action === 'linkLegacy') {
    check(
      staff.role !== 'reviewer' && confirmed === true && typeof id === 'string' && Number.isInteger(version),
      '仅管理员可关联历史作者。',
    );
    const p = await person();
    check(
      p && !p.legacy && (await db.prepare('SELECT 1 FROM doctors WHERE id=?').get(p.owner)),
      '请选择已注册的作者。',
    );
    const note = field(req.body.reason, 300, '关联依据');
    await db.exec('BEGIN IMMEDIATE');
    const old = await db
      .prepare(
        'SELECT r.owner FROM revisions r JOIN creators c ON c.owner=r.owner WHERE r.id=? AND r.version=? AND c.legacy=1',
      )
      .get(id, version);
    check(old, '该投稿已经关联或不存在。');
    await db.prepare('UPDATE revisions SET owner=? WHERE id=? AND owner=?').run(p.owner, id, old.owner);
    await db
      .prepare(
        'INSERT INTO subscriptions SELECT actor,?,created FROM subscriptions WHERE author=? AND actor<>? ON CONFLICT DO NOTHING',
      )
      .run(p.owner, old.owner, p.owner);
    if (!(await db.prepare('SELECT 1 FROM revisions WHERE owner=?').get(old.owner)))
      await db.prepare('DELETE FROM subscriptions WHERE author=?').run(old.owner);
    await audit(
      db,
      staffLabel(staff),
      '关联历史作者',
      id,
      version,
      String(p.alias) + ' · ' + String(p.public_id).slice(0, 8) + ' · ' + note,
    );
    await db.exec('COMMIT');
    return { ok: true };
  }
}
