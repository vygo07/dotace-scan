import type { GrantRecord } from './types';

export function normalizeUrl(url: string, baseUrl: string) {
  try {
    return new URL(url, baseUrl).toString();
  } catch {
    return url;
  }
}

export function normalizeText(value: string) {
  return value.replace(/\s+/g, ' ').trim();
}

export function maybeDateFromText(text: string): string | null {
  const match = text.match(/(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/);
  if (!match) return null;
  const [, d, m, y] = match;
  return new Date(Number(y), Number(m) - 1, Number(d)).toISOString();
}

export function matchesKeywords(title: string) {
  const raw = process.env.KEYWORD_FILTER?.trim();
  if (!raw) return true;
  const keywords = raw.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
  if (!keywords.length) return true;
  const lower = title.toLowerCase();
  return keywords.some((keyword) => lower.includes(keyword));
}

export function dedupeGrants(items: GrantRecord[]) {
  const map = new Map<string, GrantRecord>();
  for (const item of items) {
    if (!item.url) continue;
    map.set(item.url, item);
  }
  return [...map.values()];
}

export function isGrantLike(text: string) {
  return /výzv|dotac|žádost|harmonogram/i.test(text);
}
