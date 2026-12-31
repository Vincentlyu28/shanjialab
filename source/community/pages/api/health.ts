import type { NextApiRequest, NextApiResponse } from 'next';
import { hosted, communityOrigin, connectCommunity } from '@/lib/community-db';
export default async function health(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' || !hosted()) return res.status(404).end();
  if (process.env.HOSPITAL_OPEN !== 'true' && !process.env.HOSPITAL_DATABASE_URL && !process.env.HOSPITAL_KEY)
    return res.status(200).end('standby');
  try {
    if (!communityOrigin()) throw new Error();
    const db = await connectCommunity();
    try {
      const row = await db
        .prepare(
          "SELECT 1 AS ready FROM hospital_admin WHERE id=1 AND current_user='community_app' AND NOT has_table_privilege(current_user,'hospital_admin','INSERT')",
        )
        .get();
      if (row?.ready === 1) return res.status(200).end('ok');
    } finally {
      db.close();
    }
  } catch {}
  return res.status(503).end('unavailable');
}
