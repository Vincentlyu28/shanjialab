import {
  connectCommunity,
  communityOrigin,
  hosted,
  hostedKey,
  usesPostgres,
  type CommunityDB,
} from '@/lib/community-db';
import type { NextApiRequest, NextApiResponse } from 'next';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { adminSession, authenticateAdmin, installAdmin } from '@/lib/hospital-admin';
import { installSocial, creator, people, audit, staffLabel, staffOwner } from '@/lib/hospital-social';
import { seal, unseal } from '@/lib/hospital-admin';
import { readFileSync } from 'node:fs';
import { digest, session } from '@/lib/community-server';
import { picture, videoBytes } from '@/lib/doctor-media';
import { packFile } from '@/lib/hospital-files';
import { archive } from '@/lib/hospital-archive';
import { captureFile, capturePage, publicPage } from '@/lib/hospital-cover';
import { categories, tools } from '@/app/hospital/v4/curated-tools';
import {
  accounts,
  install,
  privileged,
  interact,
  metrics,
  throttle,
  Invalid,
  check as requireInput,
  field,
} from '@/lib/community-server';
import {
  agreementVersion,
  fileAgreement,
  fields,
  specialties,
  type Submission,
} from '@/app/hospital/community/model';

export const config = { api: { bodyParser: { sizeLimit: '20mb' }, responseLimit: '14mb' } };
const local = resolve(process.env.HOSPITAL_DATA_DIR || resolve(process.cwd(), '..', '.preview'));

const syncing = new Set<string>();
function initialize() {
  mkdirSync(local, { recursive: true });
  const db = new DatabaseSync(join(local, 'hospital.sqlite'));
  db.exec(`CREATE TABLE IF NOT EXISTS revisions(
    id TEXT NOT NULL, version INTEGER NOT NULL, owner TEXT NOT NULL, url TEXT NOT NULL,
    payload TEXT NOT NULL, created INTEGER NOT NULL, status TEXT NOT NULL,
    reason TEXT, decided INTEGER, PRIMARY KEY(id,version));
    CREATE UNIQUE INDEX IF NOT EXISTS one_live ON revisions(id) WHERE status='approved';
    CREATE UNIQUE INDEX IF NOT EXISTS one_pending ON revisions(id) WHERE status='pending';`);
  install(db);
  installAdmin(db);

  installSocial(db);
  return db;
}

async function validate(raw: Submission) {
  requireInput(raw && typeof raw === 'object', '请填写工具资料。');
  const item = {} as Submission;
  for (const key of Object.keys(fields) as (keyof typeof fields)[]) {
    if (raw.source === 'file' && key === 'url') continue;
    const value = raw[key],
      [label, limit] = fields[key];
    requireInput(
      typeof value === 'string' && value.trim() && value.trim().length <= limit,
      '请检查' + label + '。',
    );
    item[key] = value.trim();
  }
  item.coverMode = raw.coverMode === 'auto' ? 'auto' : 'custom';
  if (raw.source === 'file') {
    item.source = 'file';
    item.url = '';
  } else {
    item.url = publicPage(item.url).href;
    requireInput(!tools.some((t) => new URL(t.url).href === item.url), '广场已收录这个网址。');
  }
  requireInput(
    specialties.includes(raw.specialty) && (raw.kind === 'other' || Object.hasOwn(categories, raw.kind)),
    '请选择专科与场景。',
  );
  item.specialty = raw.specialty;
  item.kind = raw.kind;
  if (raw.kind === 'other') item.customKind = field(raw.customKind, 24, '自定义场景');
  if (raw.specialty === '其他') item.customSpecialty = field(raw.customSpecialty, 24, '自定义专科');
  item.image = await picture(raw.image || '', 'cover');
  return item;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  const origin = communityOrigin();
  if (!origin) return res.status(503).json({ error: '服务配置未完成。' });
  const secure = origin.startsWith('https://');
  const localRequest =
    !hosted() && !secure && ['127.0.0.1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress || '');
  if ((!secure && !/^http:\/\/127\.0\.0\.1:\d+$/.test(origin)) || req.headers.host !== new URL(origin).host)
    return res.status(404).end();
  if (
    req.method !== 'POST' ||
    req.headers.origin !== origin ||
    !req.headers['content-type']?.startsWith('application/json')
  ) {
    return res.status(403).json({ error: '请从山甲医院进入。' });
  }
  const { action, id, version, reason, form, confirmed } = req.body || {};
  if (
    hosted() &&
    process.env.HOSPITAL_OPEN !== 'true' &&
    !privileged.includes(action) &&
    !String(action).startsWith('admin')
  )
    return res.status(503).json({ error: '医生社区尚未开放。' });
  const reviewer = privileged.includes(action);
  let db: CommunityDB;
  try {
    db = usesPostgres() ? await connectCommunity() : initialize();
  } catch {
    return res.status(503).json({ error: '账号服务暂不可用，请稍后再试。' });
  }
  try {
    const staff = await adminSession(db, req);
    const doctor = await session(db, req);
    const owner = doctor ? String(doctor.id) : undefined;
    if (typeof action === 'string' && action.startsWith('admin'))
      return res.json(await authenticateAdmin(db, req, res, local, localRequest, secure));
    if (reviewer && !staff) return res.status(403).json({ error: '管理员登录已失效，请重新登录。' });
    if (['team', 'grant', 'teamInvite', 'teamCancel'].includes(action) && staff?.role !== 'primary')
      return res.status(403).json({ error: '只有主管理员可管理团队。' });
    if (
      staff?.role === 'reviewer' &&
      ['logs', 'doctors', 'archive', 'linkLegacy', 'inviteStatus', 'inviteConfigure'].includes(action)
    )
      return res.status(403).json({ error: '该操作需要管理员权限。' });
    const who = staffLabel(staff);
    // Same-email matches are only for moderation and audit, never a personal session.
    const moderator = staff
      ? (await db.prepare('SELECT id FROM doctors WHERE email=?').get(staff.account))?.id ||
        staff.doctor ||
        staffOwner
      : undefined;
    const selfReview = (id: unknown) =>
      !!staff && (id === moderator || id === staff.doctor || (staff.role === 'primary' && id === staffOwner));
    if (action === 'inviteStatus' || action === 'inviteConfigure') {
      requireInput(staff?.role === 'primary', '仅主管理员可以管理注册邀请码。');
      const key = hosted() ? hostedKey() : readFileSync(join(local, 'admin.key'));
      if (action === 'inviteConfigure') {
        requireInput(confirmed === true, '请确认更换或停用邀请码。');
        const code = req.body.disable === true ? '' : field(req.body.invite, 64, '固定邀请码');
        requireInput(
          !code || /^[a-zA-Z0-9_-]{6,64}$/.test(code),
          '邀请码限 6–64 位字母、数字、短横线或下划线。',
        );
        await db.exec('BEGIN IMMEDIATE');
        if (code)
          await db
            .prepare(
              'INSERT INTO registration_invite VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET secret=excluded.secret,hash=excluded.hash',
            )
            .run(seal(key, code), digest(code));
        else await db.prepare('DELETE FROM registration_invite').run();
        await audit(db, who, code ? '设置固定邀请码' : '停用固定邀请码');
        await db.exec('COMMIT');
      }
      const row = await db.prepare('SELECT secret FROM registration_invite WHERE id=1').get();
      return res.json({ invite: row ? unseal(key, String(row.secret)) : '' });
    }
    const actor = owner
      ? String(doctor?.alias || '个人账号') +
        ' · ' +
        String((await creator(db, owner))?.creatorId).slice(0, 8)
      : '';
    const social = await people(db, req, owner, staff);
    if (social !== undefined) return res.json(social);
    if (action === 'overview')
      return res.json(
        await db
          .prepare(
            "SELECT (SELECT count(*) FROM revisions WHERE status='pending') as pending,(SELECT count(*) FROM revisions WHERE status='approved') as live,(SELECT count(*) FROM remarks WHERE status='pending') as comments,(SELECT count(*) FROM doctors) as doctors",
          )
          .get(),
      );
    if (action === 'me')
      return res.json({
        doctor: doctor && owner ? { ...doctor, profileId: (await creator(db, owner))?.creatorId } : null,
      });
    if (action === 'cover') {
      requireInput(!hosted(), '请上传主页封面，云端暂未启用自动截图。');
      requireInput(owner || localRequest, '请先登录再生成封面。');
      await throttle(db, 'cover:' + (owner || req.socket.remoteAddress), 40);
      return res.json({
        image: await capturePage(field(req.body.url, 500, '工具网址'), req.body.refresh === true),
      });
    }
    if (action === 'inspectFile') {
      requireInput(owner || localRequest, '请先登录再检查文件。');
      await throttle(db, 'inspect:' + (owner || req.socket.remoteAddress), 40);
      const bundle = await packFile(req.body.file);
      return res.json({ ...bundle, image: hosted() ? '' : await captureFile(bundle.html) });
    }
    if (action === 'video') {
      const row = await db
        .prepare(
          "SELECT m.video FROM work_media m JOIN revisions r ON r.id=m.tool AND r.version=m.version WHERE r.id=? AND r.version=? AND (r.status='approved' OR r.owner=? OR ?=1)",
        )
        .get(field(id, 40, '作品编号'), Number(version), owner || '', staff ? 1 : 0);
      requireInput(row?.video instanceof Uint8Array, '视频尚未公开或已撤下。');
      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.send(Buffer.from(row.video));
    }
    if (action === 'archive' && typeof id === 'string' && Number.isInteger(version)) {
      const work = await db
        .prepare(
          'SELECT m.github,m.video,r.payload,r.status FROM revisions r JOIN work_media m ON r.id=m.tool AND r.version=m.version WHERE r.id=? AND r.version=?',
        )
        .get(id, version);
      if (work) {
        const key = id + '-' + version;
        requireInput(
          localRequest && confirmed === true && work.status === 'approved' && !syncing.has(key),
          '仅本机管理员可同步已审核作品，请确认当前状态。',
        );
        if (!work.github) {
          syncing.add(key);
          try {
            if (work.video instanceof Uint8Array)
              await archive(id, version, Buffer.from(work.video).toString('base64'), 'video.mp4');
            const sha = await archive(id, version, String(work.payload), 'work.json');
            await db.exec('BEGIN IMMEDIATE');
            await db
              .prepare('UPDATE work_media SET github=? WHERE tool=? AND version=?')
              .run(sha, id, version);
            await audit(db, who, '同步 GitHub', id, version);
            await db.exec('COMMIT');
          } finally {
            syncing.delete(key);
          }
        }
        return res.json({ ok: true });
      }
    }
    if (['file', 'reviewFile', 'archive'].includes(action)) {
      requireInput(typeof id === 'string' && Number.isInteger(version), '请先选择文件版本。');
      const record = await db
        .prepare(
          'SELECT r.owner,r.status,f.html,f.github FROM revisions r JOIN tool_files f ON f.tool=r.id AND f.version=r.version WHERE r.id=? AND r.version=?',
        )
        .get(id, version);
      requireInput(
        record && (reviewer || record.status === 'approved' || record.owner === owner),
        '文件未公开或已撤下。',
      );
      if (action === 'archive') {
        requireInput(
          localRequest && req.body.confirmed === true && record.status === 'approved',
          '仅限本机开发者同步已通过的作品。',
        );
        if (!record.github) {
          const syncKey = id + '-' + version;
          requireInput(!syncing.has(syncKey), '正在同步，请稍后重试。');
          syncing.add(syncKey);
          let sha: string;
          try {
            sha = await archive(id, version, String(record.html));
          } finally {
            syncing.delete(syncKey);
          }
          await db.exec('BEGIN IMMEDIATE');
          await audit(db, who, '同步 GitHub', id, version);
          await db.prepare('UPDATE tool_files SET github=? WHERE tool=? AND version=?').run(sha, id, version);
          await db.exec('COMMIT');
        }
        return res.json({ ok: true });
      }
      return res.json({ html: record.html });
    }
    const accountResult = await accounts(
      req,
      res,
      db,
      action === 'moderate' && moderator ? String(moderator) : owner,
      secure,
    );
    if (accountResult !== undefined) {
      if (staff && action === 'moderate')
        await audit(
          db,
          who,
          req.body.decision === 'approved' ? '通过评论' : '退回评论',
          '',
          0,
          '',
          String(id).slice(0, 8),
        );
      return res.json(accountResult);
    }
    if (['activity', 'comment', 'stats'].includes(action))
      return res.json(await interact(req, res, db, owner, secure));
    if (action === 'saved') {
      requireInput(owner, '请先登录。');
      const authors = await db
        .prepare(
          "SELECT c.public_id AS id,c.alias AS name,'follows' AS kind FROM subscriptions f JOIN creators c ON f.author=c.owner WHERE f.actor=? ORDER BY f.created DESC",
        )
        .all(owner);
      return res.json([
        ...authors,
        ...(await db
          .prepare(
            "SELECT r.id,json_extract(r.payload,'$.name') AS name,a.kind,a.version FROM activity a JOIN revisions r ON r.id=a.tool AND r.version=a.version AND r.status='approved' WHERE a.actor=? AND a.kind='saves' ORDER BY a.created DESC",
          )
          .all(owner)),
      ]);
    }
    if (action === 'list' || action === 'mine' || action === 'queue') {
      if (action === 'mine' && !owner) return res.status(401).json({ error: '请登录山甲医生账号。' });
      const where =
        action === 'list'
          ? req.body.detail
            ? "status='approved' AND id=?"
            : "status='approved' AND json_extract(payload,'$.medium') IS NULL"
          : action === 'queue'
            ? "status IN ('pending','approved','returned','withdrawn')"
            : 'owner=?';
      const rows = await db
        .prepare(
          'SELECT *, EXISTS(SELECT 1 FROM work_media WHERE tool=revisions.id AND work_media.version=revisions.version) AS archivable, EXISTS(SELECT 1 FROM work_media WHERE tool=revisions.id AND work_media.version=revisions.version AND github IS NOT NULL) OR EXISTS(SELECT 1 FROM tool_files WHERE tool=revisions.id AND tool_files.version=revisions.version AND github IS NOT NULL) AS archived FROM revisions WHERE ' +
            where +
            " ORDER BY status='pending' DESC,created DESC",
        )
        .all(
          ...(action === 'mine'
            ? [owner!]
            : action === 'list' && req.body.detail
              ? [field(req.body.detail, 40, '作品编号')]
              : []),
        );
      const items = [];
      for (const row of rows) {
        items.push({
          ...JSON.parse(String(row.payload)),
          id: row.id,
          version: row.version,
          created: row.created,
          status: row.status,
          ...(await creator(db, String(row.owner))),
          ...(action === 'queue' ? { archived: !!row.archived, archivable: !!row.archivable } : {}),
          ...(action === 'mine'
            ? { stats: await metrics(db, String(row.id), Number(row.version), owner) }
            : {}),
          ...(action === 'list'
            ? {}
            : {
                reason: row.reason,
                self: selfReview(row.owner),
              }),
        });
      }
      return res.json(items);
    }
    if (action === 'submit') {
      requireInput(
        owner && confirmed === true && req.body.accepted === true && req.body.terms === agreementVersion,
        '请先登录并确认共创声明。',
      );
      requireInput(
        req.body.profileId === (await creator(db, owner))?.creatorId,
        '登录账号有变化，请刷新确认。',
      );
      const medium = form?.medium;
      requireInput(!medium || medium === 'post' || medium === 'video', '未知作品类型。');
      const video = medium === 'video' && req.body.video ? videoBytes(req.body.video) : undefined;
      const stored =
        medium === 'video' && !video && form.reuse === true && id && Number.isInteger(version)
          ? (
              await db
                .prepare(
                  'SELECT video FROM work_media m JOIN revisions r ON m.tool=r.id AND r.version=m.version WHERE r.owner=? AND r.id=? AND r.version=?',
                )
                .get(owner, id, version)
            )?.video
          : undefined;
      const clip = video || (stored instanceof Uint8Array ? stored : null);
      const entry: Submission = medium
        ? {
            medium,
            name: field(form.name, 48, '标题'),
            desc: field(form.desc, 2000, '正文'),
            author: field((await creator(db, owner))?.creatorAlias, 48, '个人昵称'),
            title: '',
            specialty: '',
            kind: '',
            safety: '',
            image: await picture(form.image || '', 'cover'),
            url: medium === 'video' && !clip ? publicPage(field(form.url, 500, '视频原站链接')).href : '',
          }
        : await validate(form);
      let html = '';
      if (entry.source === 'file') {
        requireInput(
          req.body.fileTerms === fileAgreement && req.body.tried === true,
          '请先试运行并确认文件共享授权。',
        );
        html = (await packFile(req.body.file)).html;
      }
      requireInput((await session(db, req))?.id === owner, '请重新登录。');
      const toolId = id || randomUUID();
      requireInput(typeof toolId === 'string', '无效的投稿编号。');
      if (medium && !entry.url) entry.url = 'hospital-' + medium + ':' + toolId;
      if (html) entry.url = 'hospital-file:' + toolId;
      await db.exec('BEGIN IMMEDIATE');
      const previous = await db
        .prepare(
          "SELECT owner,status,version,json_extract(payload,'$.medium') AS medium FROM revisions WHERE id=? ORDER BY version DESC LIMIT 1",
        )
        .get(toolId);
      if (id)
        requireInput(
          previous &&
            previous.owner === owner &&
            (previous.medium || '') === (medium || '') &&
            previous.version === version,
          '投稿已更新或不属于当前账号，请刷新。',
        );
      requireInput(previous?.status !== 'pending', '请等待当前版本完成审核。');
      requireInput(
        !(await db
          .prepare("SELECT 1 FROM revisions WHERE url=? AND id<>? AND status IN ('pending','approved')")
          .get(entry.url, toolId)),
        '这个网址已经提交或收录。',
      );
      const next = Number(previous?.version || 0) + 1;
      await db
        .prepare(
          "INSERT INTO revisions(id,version,owner,url,payload,created,status) VALUES(?,?,?,?,?,?,'pending')",
        )
        .run(toolId, next, owner, entry.url, JSON.stringify(entry), Date.now());
      if (!html)
        await db.prepare('INSERT INTO work_media(tool,version,video) VALUES(?,?,?)').run(toolId, next, clip);
      if (html)
        await db.prepare('INSERT INTO tool_files(tool,version,html) VALUES(?,?,?)').run(toolId, next, html);
      await db
        .prepare('INSERT INTO declarations VALUES(?,?,?,?)')
        .run(toolId, next, html ? agreementVersion + '+' + fileAgreement : agreementVersion, Date.now());
      await audit(db, actor, id ? '修改送审' : '上传送审', toolId, next);
      await db.exec('COMMIT');
      return res.json({ id: toolId, version: next });
    }
    const recall = action === 'recall';
    requireInput(
      ((reviewer && ['approve', 'return', 'withdraw'].includes(action)) || (recall && owner)) &&
        typeof id === 'string' &&
        Number.isInteger(version) &&
        confirmed === true,
      '请再次确认操作。',
    );
    const feedback = typeof reason === 'string' ? reason.trim() : '';
    requireInput(
      feedback.length <= 300 && (action === 'approve' || feedback.length > 0),
      '请填写处理原因，限 300 字。',
    );
    const syncKey = id + '-' + version;
    requireInput(
      !Array.from(syncing).some((key) => key.startsWith(id + '-')),
      '此版本正在同步，请稍后再试。',
    );
    const lookup = db.prepare('SELECT status,owner FROM revisions WHERE id=? AND version=?');
    const target = await lookup.get(id, version);
    requireInput(
      target &&
        (recall ? target.owner === owner : !!staff) &&
        (action === 'approve'
          ? target.status === 'pending'
          : action === 'withdraw'
            ? target.status === 'approved'
            : ['pending', 'approved'].includes(String(target.status))) &&
        req.body.expected === target.status,
      '当前版本或状态已经改变，请刷新后确认。',
    );
    const self = selfReview(target.owner);
    let synced = '';
    if (action === 'approve' && req.body.sync === true) {
      requireInput(
        localRequest && staff?.role !== 'reviewer' && confirmed === true,
        '仅限本机开发者确认后同步。',
      );
      const record = await db
        .prepare('SELECT html FROM tool_files WHERE tool=? AND version=?')
        .get(id, version);
      requireInput(record, '请选择文件投稿。');
      syncing.add(syncKey);
      try {
        synced = await archive(id, version, String(record.html));
      } finally {
        syncing.delete(syncKey);
      }
    }
    await db.exec('BEGIN IMMEDIATE');
    requireInput((await lookup.get(id, version))?.status === target.status, '版本已处理，请刷新。');
    if (!recall) requireInput(await adminSession(db, req), '管理会话过期，请重新登录。');
    if (synced)
      await db.prepare('UPDATE tool_files SET github=? WHERE tool=? AND version=?').run(synced, id, version);
    if (action === 'approve') {
      // Keep a snapshot on the outgoing version. Only persistent subscriptions carry forward.
      await db
        .prepare(
          `INSERT INTO activity(tool,version,actor,kind,created)
        SELECT tool,?,actor,kind,created FROM activity WHERE tool=? AND kind IN ('saves','hearts')
        AND version=(SELECT max(version) FROM revisions WHERE id=? AND status IN ('approved','withdrawn','replaced','returned') AND EXISTS(SELECT 1 FROM activity a WHERE a.tool=revisions.id AND a.version=revisions.version)) ON CONFLICT DO NOTHING`,
        )
        .run(version, id, id);
      await db.prepare("UPDATE revisions SET status='replaced' WHERE id=? AND status='approved'").run(id);
    }
    const status = action === 'approve' ? 'approved' : action === 'return' ? 'returned' : 'withdrawn';
    await db
      .prepare('UPDATE revisions SET status=?,reason=?,decided=? WHERE id=? AND version=?')
      .run(status, feedback, Date.now(), id, version);
    const event = recall
      ? '作者撤回'
      : action === 'approve'
        ? '审核通过'
        : action === 'withdraw'
          ? '撤销上架'
          : target.status === 'approved'
            ? '下架并打回'
            : '打回修改';
    await audit(db, recall ? actor : who, event + (!recall && self ? '（自审）' : ''), id, version, feedback);
    if (synced) await audit(db, who, '同步 GitHub', id, version);
    await db.exec('COMMIT');
    return res.json({ status });
  } catch (error) {
    if (db.isTransaction) await db.exec('ROLLBACK');
    if (error instanceof Invalid) return res.status(400).json({ error: error.message });
    return res.status(500).json({ error: '保存失败，请稍后重试。' });
  } finally {
    await db.close();
  }
}
