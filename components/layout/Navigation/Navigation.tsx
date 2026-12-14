'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart2,
  BookOpen,
  GitCompare,
  FlaskConical,
  Clock,
  Newspaper,
  Search,
  Swords,
  Trophy,
  Menu,
  X,
  Zap,
} from 'lucide-react';
import styles from './Navigation.module.css';

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  live?: boolean;
  mobileOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Benchmarks',   href: '/benchmarks',   icon: BarChart2 },
  { label: 'Leaderboards', href: '/leaderboards', icon: Trophy },
  { label: 'Arena',        href: '/arena',        icon: Swords },
  { label: 'Compare',      href: '/compare',      icon: GitCompare },
  { label: 'News',         href: '/news',         icon: Newspaper, live: true },
  { label: 'Research',     href: '/research',     icon: FlaskConical },
  { label: 'Timeline',     href: '/timeline',     icon: Clock },
  { label: 'About',        href: '/about',        icon: BookOpen, mobileOnly: true },
];

export function Navigation() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  return (
    <>
      <nav
        className={[styles.nav, scrolled && styles['nav--scrolled']].filter(Boolean).join(' ')}
        role="navigation"
        aria-label="Primary navigation"
      >
        <div className={`container ${styles.nav__inner}`}>
          {/* Brand */}
          <Link href="/" className={styles.nav__brand} aria-label="BenchAtlas home">
            <span className={styles.nav__logo} aria-hidden="true">
              <Zap size={16} strokeWidth={2.5} />
            </span>
            <span className={styles.nav__wordmark}>
              Bench<span>Atlas</span>
            </span>
          </Link>

          {/* Desktop Links */}
          <div className={styles.nav__links} role="list">
            {NAV_ITEMS.filter((i) => !i.mobileOnly).map(({ label, href, icon: Icon, live }) => {
              const isActive = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  role="listitem"
                  className={[
                    styles.nav__link,
                    isActive && styles['nav__link--active'],
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <Icon size={14} aria-hidden="true" />
                  {label}
                  {live && <span className={styles.nav__live} aria-label="live" />}
                </Link>
              );
            })}
          </div>

          {/* Actions */}
          <div className={styles.nav__actions}>
            {/* Search trigger */}
            <Link
              href="/benchmarks"
              className={styles['nav__search-trigger']}
              aria-label="Search benchmarks"
            >
              <Search size={14} aria-hidden="true" />
              <span>Search benchmarks…</span>
              <kbd className={styles['nav__search-hint']}>⌘K</kbd>
            </Link>

            {/* Mobile toggle */}
            <button
              className={styles['nav__mobile-toggle']}
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              type="button"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu */}
      <div
        className={[
          styles['nav__mobile-menu'],
          mobileOpen && styles['nav__mobile-menu--open'],
        ]
          .filter(Boolean)
          .join(' ')}
        aria-hidden={!mobileOpen}
        role="dialog"
        aria-label="Mobile navigation menu"
      >
        {NAV_ITEMS.map(({ label, href, icon: Icon, live }) => {
          const isActive = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={[
                styles['nav__mobile-link'],
                isActive && styles['nav__mobile-link--active'],
              ]
                .filter(Boolean)
                .join(' ')}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon size={18} aria-hidden="true" />
              {label}
              {live && <span className={styles.nav__live} aria-label="live" />}
            </Link>
          );
        })}
      </div>
    </>
  );
}
