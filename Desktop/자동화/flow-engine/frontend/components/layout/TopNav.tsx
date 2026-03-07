'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/' },
  { label: 'Workflows', href: '/workflows' },
  { label: 'Executions', href: '/executions' },
  { label: 'Schedules', href: '/schedules' },
];

export function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [search, setSearch] = useState('');

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && search.trim()) {
      router.push(`/workflows?q=${encodeURIComponent(search.trim())}`);
    }
  };

  return (
    <header className="h-[72px] bg-white border-b border-border flex items-center px-20 justify-between">
      <div className="flex items-center gap-10">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-8 h-8 bg-sage rounded-lg" />
          <span className="font-title text-lg font-semibold text-primary">Flow Engine</span>
        </Link>
        <nav className="flex gap-8">
          {NAV_ITEMS.map(item => (
            <Link
              key={item.href}
              href={item.href}
              className={`font-body text-sm ${
                isActive(item.href)
                  ? 'text-primary font-semibold'
                  : 'text-secondary hover:text-primary'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="flex items-center gap-4">
        <input
          type="text"
          placeholder="Search workflows..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          onKeyDown={handleSearch}
          className="w-44 px-3 py-2 text-sm font-body bg-cream border border-border rounded-input outline-none focus:border-sage"
        />
        <div className="w-9 h-9 bg-sage rounded-full flex items-center justify-center">
          <span className="text-white text-xs font-semibold">MK</span>
        </div>
      </div>
    </header>
  );
}
