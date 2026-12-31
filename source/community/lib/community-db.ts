import { Pool, type PoolClient, types } from 'pg';
import type { DatabaseSync, SQLOutputValue } from 'node:sqlite';

export const hosted = () => !!(process.env.RENDER || process.env.HOSPITAL_HOSTED === 'true');
export const usesPostgres = () => hosted() || !!process.env.HOSPITAL_DATABASE_URL;
export function communityOrigin() {
  const origin =
    process.env.HOSPITAL_ORIGIN || (hosted() ? process.env.RENDER_EXTERNAL_URL : 'http://127.0.0.1:3311');
  if (!hosted()) return origin;
  if (
    !origin ||
    !/^https:\/\/[a-z0-9.-]+$/.test(origin) ||
    !process.env.HOSPITAL_DATABASE_URL ||
    !process.env.HOSPITAL_KEY?.match(/^[0-9a-f]{64}$/i)
  )
    return;
  return origin;
}
export function hostedKey() {
  const hex = process.env.HOSPITAL_KEY;
  if (!hex || !/^[0-9a-f]{64}$/i.test(hex)) throw new Error('Missing application key');
  return Buffer.from(hex, 'hex');
}
type Row = Record<string, SQLOutputValue>;
let pool: Pool | undefined;
function getPool() {
  if (pool) return pool;
  const url = new URL(process.env.HOSPITAL_DATABASE_URL!);
  if (!['postgresql:', 'postgres:'].includes(url.protocol) || url.search || url.hash)
    throw new Error('Invalid database configuration');
  const test =
    !hosted() &&
    url.hostname === '127.0.0.1' &&
    url.pathname === '/postgres' &&
    process.env.HOSPITAL_PG_TEST === '1';
  if (
    !test &&
    (!url.password ||
      !url.username.startsWith('community_app.') ||
      !url.hostname.endsWith('.pooler.supabase.com') ||
      url.port !== '5432')
  )
    throw new Error('Expected dedicated Supabase session pooler user');
  const ca = process.env.HOSPITAL_DB_CA?.replace(/\\n/g, '\n');
  pool = new Pool({
    host: url.hostname,
    port: Number(url.port),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
    ssl: test ? false : { rejectUnauthorized: true, ...(ca ? { ca } : {}) },
    max: test ? 1 : 4,
    connectionTimeoutMillis: 8000,
    idleTimeoutMillis: 10000,
    allowExitOnIdle: true,
    types: {
      getTypeParser(oid, format) {
        if (oid === 20) return Number;
        return types.getTypeParser(oid, format);
      },
    },
  });
  pool.on('error', () => {
    if (!test) console.error('Community database connection interrupted');
  });
  return pool;
}
// Only application-owned SQL reaches here. Values are always bound separately.
function statement(sql: string) {
  let index = 0;
  return sql
    .replace(/\?/g, () => '$' + ++index)
    .replace(/json_extract\(([\w.]+),'\$\.(\w+)'\)/g, "($1::jsonb ->> '$2')")
    .replace('instr(', 'strpos(');
}
class PostgresConnection {
  isTransaction = false;
  constructor(private client: PoolClient) {}
  prepare(sql: string) {
    const text = statement(sql);
    const query = (args: unknown[]) => this.client.query<Row>(text, args);
    return {
      get: async (...args: unknown[]): Promise<Row | undefined> => (await query(args)).rows[0],
      all: async (...args: unknown[]) => (await query(args)).rows,
      run: async (...args: unknown[]) => ({ changes: (await query(args)).rowCount ?? 0 }),
    };
  }
  async exec(command: string) {
    if (command === 'BEGIN IMMEDIATE') {
      await this.client.query('BEGIN');
      this.isTransaction = true;
      // Preserve the original single-writer rule for version and invitation changes.
      await this.client.query('SELECT pg_advisory_xact_lock(731024)');
    } else if (command === 'COMMIT' || command === 'ROLLBACK') {
      await this.client.query(command);
      this.isTransaction = false;
    } else throw new Error('Unsupported transaction command');
  }
  close() {
    this.client.release(this.isTransaction);
  }
}
export type CommunityDB = DatabaseSync | PostgresConnection;
export async function connectCommunity() {
  const c = await getPool().connect();
  try {
    await c.query(
      "SET search_path TO pg_catalog, shanjia; SET statement_timeout TO '12s'; SET idle_in_transaction_session_timeout TO '15s'",
    );
    return new PostgresConnection(c);
  } catch (error) {
    c.release(true);
    throw error;
  }
}
