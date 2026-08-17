import type { Metadata } from 'next';
import './globals.css';
import { Nav } from '@/components/Nav';

export const metadata: Metadata = {
  title: 'Jam-a-Lot — SEO & Content Engine',
  description:
    'Autonomous SEO research, YouTube production packages, social distribution copy, thumbnail prompts and programmatic blog content for Jam-a-Lot.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="min-h-screen">
          <Nav />
          <main className="mx-auto max-w-[1400px] px-6 py-8">{children}</main>
          <footer className="mx-auto max-w-[1400px] px-6 py-10 text-xs text-slate-500">
            Jam-a-Lot content engine · keyword volume and difficulty figures are directional estimates, not
            paid-tool data ·{' '}
            <a className="text-warm-400 hover:underline" href="https://jamalong.vercel.app/">
              jamalong.vercel.app
            </a>
          </footer>
        </div>
      </body>
    </html>
  );
}
