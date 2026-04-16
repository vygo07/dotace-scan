import { Resend } from 'resend';
import type { GrantRecord, ScanResult } from './types';

function buildHtml(items: GrantRecord[]) {
  const rows = items
    .map(
      (item) => `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #e5e7eb;">
            <div style="font-weight:700;color:#0f172a;">${item.title}</div>
            <div style="margin-top:6px;"><a href="${item.url}">${item.url}</a></div>
          </td>
          <td style="padding:10px 0;border-bottom:1px solid #e5e7eb;white-space:nowrap;color:#475569;">${item.source}</td>
        </tr>`,
    )
    .join('');

  return `
    <div style="font-family:Arial,sans-serif;padding:24px;color:#0f172a;">
      <h2>Nové dotační výzvy</h2>
      <p>Automaticky nalezené nové výzvy z OPST a IROP.</p>
      <table style="width:100%;border-collapse:collapse;">${rows}</table>
    </div>
  `;
}

export async function sendNewGrantsEmail(scanResults: ScanResult[]) {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.NOTIFY_EMAIL;
  const from = process.env.FROM_EMAIL || 'Dotace Monitor <onboarding@resend.dev>';

  if (!apiKey || !to) {
    return { sent: false, reason: 'Missing RESEND_API_KEY or NOTIFY_EMAIL' };
  }

  const allItems = scanResults.flatMap((result) => result.newItems);
  if (!allItems.length) {
    return { sent: false, reason: 'No new items' };
  }

  const resend = new Resend(apiKey);
  await resend.emails.send({
    from,
    to,
    subject: `Dotace Monitor: ${allItems.length} nových výzev`,
    html: buildHtml(allItems),
  });

  return { sent: true, count: allItems.length };
}
