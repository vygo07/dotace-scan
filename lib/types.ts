export type GrantSource = 'OPST' | 'IROP' | 'FACEBOOK';

export type GrantRecord = {
  id?: number;
  title: string;
  url: string;
  publishedAt: string | null;
  source: GrantSource;
  createdAt?: string;
  lastSeenAt?: string;
  isRecent?: boolean;
};

export type ScanResult = {
  provider: GrantSource;
  scanned: number;
  inserted: number;
  newItems: GrantRecord[];
};
