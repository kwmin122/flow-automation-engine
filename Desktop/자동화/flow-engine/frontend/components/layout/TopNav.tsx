'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { UserGuideModal } from '@/components/shared/UserGuideModal';

export function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [showGuide, setShowGuide] = useState(false);
  const { lang, setLang, t } = useI18n();

  const NAV_ITEMS = [
    { label: t('nav.dashboard'), href: '/' },
    { label: t('nav.workflows'), href: '/workflows' },
    { label: t('nav.executions'), href: '/executions' },
    { label: t('nav.schedules'), href: '/schedules' },
  ];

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
    <>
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
        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder={t('nav.search')}
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={handleSearch}
            className="w-44 px-3 py-2 text-sm font-body bg-cream border border-border rounded-input outline-none focus:border-sage"
          />
          {/* Guide Button */}
          <button
            onClick={() => setShowGuide(true)}
            className="w-9 h-9 bg-cream border border-border rounded-full flex items-center justify-center hover:border-sage transition-colors"
            title={lang === 'ko' ? '사용 가이드' : 'User Guide'}
          >
            <span className="text-sm text-secondary">?</span>
          </button>
          {/* Language Toggle */}
          <button
            onClick={() => setLang(lang === 'ko' ? 'en' : 'ko')}
            className="px-2.5 py-1.5 text-xs font-semibold font-body bg-cream border border-border rounded-badge hover:border-sage transition-colors"
            title={lang === 'ko' ? 'Switch to English' : '한국어로 전환'}
          >
            {lang === 'ko' ? 'EN' : 'KO'}
          </button>
          <div className="w-9 h-9 bg-sage rounded-full flex items-center justify-center">
            <span className="text-white text-xs font-semibold">MK</span>
          </div>
        </div>
      </header>
      {showGuide && <UserGuideModal onClose={() => setShowGuide(false)} />}
    </>
  );
}
