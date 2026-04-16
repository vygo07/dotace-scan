import * as cheerio from 'cheerio';
import type { GrantRecord, GrantSource, ScanResult } from './types';
import { ensureSchema, upsertGrant } from './db';
import { dedupeGrants, isGrantLike, matchesKeywords, maybeDateFromText, normalizeText, normalizeUrl } from './utils';

async function fetchHtml(url: string) {
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'DotaceMonitor/1.0 (+https://vercel.com)',
      Accept: 'text/html,application/xhtml+xml',
    },
    next: { revalidate: 0 },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status}`);
  }

  return response.text();
}

async function scrapeByAnchors(pageUrl: string, source: GrantSource, pathMustContain?: RegExp) {
  const html = await fetchHtml(pageUrl);
  const $ = cheerio.load(html);
  const grants: GrantRecord[] = [];

  $('a[href]').each((_, element) => {
    const href = $(element).attr('href');
    const text = normalizeText($(element).text());
    if (!href || !text) return;
    const url = normalizeUrl(href, pageUrl);
    if (pathMustContain && !pathMustContain.test(url)) return;
    if (!isGrantLike(text) || !matchesKeywords(text)) return;
    const containerText = normalizeText($(element).closest('article, li, tr, div').text());
    grants.push({
      title: text,
      url,
      publishedAt: maybeDateFromText(containerText),
      source,
    });
  });

  return dedupeGrants(grants);
}

export async function scrapeIrop() {
  const pageUrl = 'https://irop.gov.cz/cs/vyzvy-2021-2027/vyzvy';
  const html = await fetchHtml(pageUrl);
  const $ = cheerio.load(html);
  const grants: GrantRecord[] = [];

  $('a[href]').each((_, element) => {
    const href = $(element).attr('href');
    const text = normalizeText($(element).text());
    if (!href || !text) return;
    const url = normalizeUrl(href, pageUrl);
    if (!/\/cs\/vyzvy-2021-2027\/vyzvy\//i.test(url)) return;
    if (!/výzva/i.test(text)) return;

    const containerText = normalizeText($(element).closest('article, li, tr, div').text());
    grants.push({
      title: text,
      url,
      publishedAt: maybeDateFromText(containerText),
      source: 'IROP',
    });
  });

  return dedupeGrants(grants).filter((item) => matchesKeywords(item.title));
}

export async function scrapeOpst() {
  const pages = [
    'https://opst.cz/dokumenty/harmonogram-vyzev/',
    'https://opst.cz/?s=v%C3%BDzvy',
  ];

  const results = await Promise.allSettled(
    pages.map((page) => scrapeByAnchors(page, 'OPST', /opst\.cz/i)),
  );

  return dedupeGrants(
    results.flatMap((result) => (result.status === 'fulfilled' ? result.value : [])),
  );
}

export async function persistScan(provider: GrantSource, items: GrantRecord[]): Promise<ScanResult> {
  await ensureSchema();
  const unique = dedupeGrants(items);
  const newItems: GrantRecord[] = [];

  for (const item of unique) {
    const inserted = await upsertGrant(item);
    if (inserted) newItems.push(item);
  }

  return {
    provider,
    scanned: unique.length,
    inserted: newItems.length,
    newItems,
  };
}

export async function runAllScrapers() {
  const results: ScanResult[] = [];

  if (process.env.SCAN_OPST !== 'false') {
    const opst = await scrapeOpst();
    results.push(await persistScan('OPST', opst));
  }

  if (process.env.SCAN_IROP !== 'false') {
    const irop = await scrapeIrop();
    results.push(await persistScan('IROP', irop));
  }

  return results;
}
