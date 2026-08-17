'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/', label: 'Overview' },
  { href: '/keywords', label: 'Search Crawler' },
  { href: '/videos', label: 'Videos' },
  { href: '/social', label: 'Social' },
  { href: '/blog', label: 'Blog' },
  { href: '/thumbnails', label: 'Thumbnail Studio' },
  { href: '/export', label: 'Export' },
];

export function Nav() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-ink-700 bg-ink-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-6 gap-y-3 px-6 py-3">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-warm-500 font-black text-ink-950">
            J
          </span>
          <span className="text-sm font-bold tracking-tight text-slate-100">
            Jam-a-Lot <span className="font-normal text-slate-500">Content Engine</span>
          </span>
        </Link>

        <nav className="flex flex-1 flex-wrap items-center gap-1">
          {LINKS.map((link) => {
            const active = link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`nav-link ${active ? 'nav-link-active' : ''}`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <a
          className="btn btn-primary text-xs"
          href="https://jamalong.vercel.app/"
          target="_blank"
          rel="noreferrer"
        >
          Open App ↗
        </a>
      </div>
    </header>
  );
}
