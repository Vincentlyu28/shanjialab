import type { NextApiRequest, NextApiResponse } from 'next';
import { connectCommunity } from '@/lib/community-db';

// Anonymous, read-only cards for the public site. Never return a full submission or session.
export default async function cards(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Vary', 'Origin');
  if (process.env.HOSPITAL_OPEN !== 'true' || req.method !== 'GET') return res.status(404).end();
  const origin = req.headers.origin;
  if (origin && !['https://www.shanjialab.com', 'https://shanjialab.com'].includes(origin))
    return res.status(403).end();
  if (origin) res.setHeader('Access-Control-Allow-Origin', origin);
  const { section } = req.query;
  if (section !== 'tools' && section !== 'doctors') return res.status(400).end();
  try {
    const db = await connectCommunity();
    try {
      const sql = section === 'doctors'
        ? `SELECT c.public_id AS id, c.alias AS name, c.bio AS description,
             coalesce(p.avatar,'') AS image
           FROM creators c JOIN doctors d ON d.id=c.owner LEFT JOIN portraits p ON p.owner=c.owner
           WHERE c.legacy=0 ORDER BY c.created DESC, c.public_id LIMIT 12`
        : `SELECT id, payload::jsonb->>'name' AS name, payload::jsonb->>'title' AS description,
             payload::jsonb->>'image' AS image, payload::jsonb->>'author' AS author
           FROM revisions WHERE status='approved' AND payload::jsonb->>'medium' IS NULL
           ORDER BY decided DESC, id LIMIT 6`;
      const rows = await db.prepare(sql).all();
      return res.json(rows);
    } finally {
      db.close();
    }
  } catch {
    return res.status(503).end();
  }
}
