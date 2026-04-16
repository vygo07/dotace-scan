'use client';

import { useEffect, useMemo, useState } from 'react';
import type { GrantRecord } from '@/lib/types';

function formatDate(value: string | null | undefined) {
  if (!value) return 'Neuvedeno';
  return new Intl.DateTimeFormat('cs-CZ', {
    dateStyle: 'medium',
    timeStyle: undefined,
  }).format(new Date(value));
}

export function Dashboard({
  grants,
  total,
  recent,
  bySource,
  lastScan,
}: {
  grants: GrantRecord[];
  total: number;
  recent: number;
  bySource: { source: string; count: number }[];
  lastScan: string | null;
}) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const visibleGrants = useMemo(
    () =>
      grants.map((grant) => ({
        ...grant,
        isRecent: grant.createdAt ? now - new Date(grant.createdAt).getTime() <= 30_000 : Boolean(grant.isRecent),
      })),
    [grants, now],
  );

  const visibleRecent = visibleGrants.filter((grant) => grant.isRecent).length;
  const maxSource = Math.max(...bySource.map((item) => item.count), 1);

  return (
    <div className="container">
      <section className="hero">
        <div>
          <h1>Dotace Monitor</h1>
          <p>
            Denní monitoring nových dotačních výzev z OPST a IROP, ukládání do databáze,
            porovnání podle URL, e-mailové upozornění a vizuální zvýraznění právě přidaných záznamů.
          </p>
          <div className="badges">
            <span className="badge">Vercel Cron 1× denně</span>
            <span className="badge">Postgres deduplikace podle URL</span>
            {visibleRecent > 0 ? <span className="badge green">+{visibleRecent} právě přidáno</span> : null}
          </div>
        </div>
      </section>

      <section className="grid cards" style={{ marginBottom: 16 }}>
        <article className="card">
          <div className="label">Celkem výzev v databázi</div>
          <div className="value">{total}</div>
        </article>
        <article className="card">
          <div className="label">Právě přidané</div>
          <div className="value">{visibleRecent}</div>
        </article>
        <article className="card">
          <div className="label">Zdroje</div>
          <div className="value">{bySource.length}</div>
        </article>
        <article className="card">
          <div className="label">Poslední scan</div>
          <div className="value" style={{ fontSize: 20 }}>{lastScan ? formatDate(lastScan) : 'Ještě neběžel'}</div>
        </article>
      </section>

      <section className="grid" style={{ gridTemplateColumns: '1.4fr 0.8fr', marginBottom: 16 }}>
        <article className="panel">
          <div className="row wrap" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
            <div>
              <h2 style={{ margin: 0 }}>Seznam výzev</h2>
              <div className="small">Nové řádky mají zelené pozadí, levý okraj a badge NOVÁ po dobu 30 sekund.</div>
            </div>
            {visibleRecent > 0 ? <span className="badge green">+{visibleRecent} právě přidáno</span> : null}
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Název výzvy</th>
                  <th>Zdroj</th>
                  <th>Datum zveřejnění</th>
                  <th>Odkaz</th>
                </tr>
              </thead>
              <tbody>
                {visibleGrants.map((grant) => (
                  <tr key={grant.url} className={grant.isRecent ? 'new-row' : ''}>
                    <td>
                      <strong>{grant.title}</strong>
                      {grant.isRecent ? <span className="pill new">NOVÁ</span> : null}
                    </td>
                    <td><span className="pill">{grant.source}</span></td>
                    <td>{formatDate(grant.publishedAt)}</td>
                    <td><a href={grant.url} target="_blank" rel="noreferrer">Otevřít</a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {!visibleGrants.length ? <div className="empty">Databáze je zatím prázdná. Spusť první cron scan.</div> : null}
        </article>

        <aside className="panel">
          <h2 style={{ marginTop: 0 }}>Rozdělení podle zdroje</h2>
          <div className="bar-list">
            {bySource.map((item) => (
              <div key={item.source} className="bar-item">
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <strong>{item.source}</strong>
                  <span className="small">{item.count}</span>
                </div>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${(item.count / maxSource) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </aside>
      </section>

      <footer>
        Doporučené env: POSTGRES_URL, CRON_SECRET, RESEND_API_KEY, NOTIFY_EMAIL, FROM_EMAIL. Facebook monitoring není v této verzi aktivní.
      </footer>
    </div>
  );
}
