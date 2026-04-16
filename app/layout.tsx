import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Dotace Monitor',
  description: 'Monitoring nových dotačních výzev z OPST a IROP',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="cs">
      <body>{children}</body>
    </html>
  );
}
