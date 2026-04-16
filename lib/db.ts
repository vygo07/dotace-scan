import { sql } from '@vercel/postgres';
import type { GrantRecord } from './types';

export async function ensureSchema() {
  await sql`
    CREATE TABLE IF NOT EXISTS grants (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      url TEXT NOT NULL UNIQUE,
      published_at TIMESTAMPTZ NULL,
      source TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;
}

export async function upsertGrant(grant: GrantRecord) {
  const existing = await sql<{ id: number }>`SELECT id FROM grants WHERE url = ${grant.url} LIMIT 1;`;
  const inserted = existing.rowCount === 0;

  await sql`
    INSERT INTO grants (title, url, published_at, source, created_at, last_seen_at)
    VALUES (${grant.title}, ${grant.url}, ${grant.publishedAt}, ${grant.source}, NOW(), NOW())
    ON CONFLICT (url)
    DO UPDATE SET
      title = EXCLUDED.title,
      published_at = COALESCE(EXCLUDED.published_at, grants.published_at),
      source = EXCLUDED.source,
      last_seen_at = NOW();
  `;

  return inserted;
}

export async function getDashboardData() {
  const grants = await sql<{
    id: number;
    title: string;
    url: string;
    publishedAt: string | null;
    source: string;
    createdAt: string;
    lastSeenAt: string;
  }>`
    SELECT
      id,
      title,
      url,
      published_at AS "publishedAt",
      source,
      created_at AS "createdAt",
      last_seen_at AS "lastSeenAt"
    FROM grants
    ORDER BY COALESCE(published_at, created_at) DESC, created_at DESC
    LIMIT 200;
  `;

  const recentCutoff = Date.now() - 30_000;
  const rows: GrantRecord[] = grants.rows.map((row) => ({
    ...row,
    source: row.source as GrantRecord['source'],
    isRecent: new Date(row.createdAt).getTime() >= recentCutoff,
  }));

  return {
    rows,
    total: rows.length ? await countAll() : 0,
    recent: rows.filter((row) => row.isRecent).length,
  };
}

export async function countAll() {
  const result = await sql<{ count: string }>`SELECT COUNT(*)::text AS count FROM grants;`;
  return Number(result.rows[0]?.count ?? 0);
}

export async function getCountsBySource() {
  const result = await sql<{ source: string; count: string }>`
    SELECT source, COUNT(*)::text AS count
    FROM grants
    GROUP BY source
    ORDER BY COUNT(*) DESC;
  `;
  return result.rows.map((row) => ({ source: row.source, count: Number(row.count) }));
}

export async function getLatestScanInfo() {
  const result = await sql<{ lastSeenAt: string | null }>`
    SELECT MAX(last_seen_at) AS "lastSeenAt" FROM grants;
  `;
  return result.rows[0]?.lastSeenAt ?? null;
}
