import { Dashboard } from '@/components/dashboard';
import { ensureSchema, getCountsBySource, getDashboardData, getLatestScanInfo } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  await ensureSchema();
  const [{ rows, total, recent }, bySource, lastScan] = await Promise.all([
    getDashboardData(),
    getCountsBySource(),
    getLatestScanInfo(),
  ]);

  return <Dashboard grants={rows} total={total} recent={recent} bySource={bySource} lastScan={lastScan} />;
}
