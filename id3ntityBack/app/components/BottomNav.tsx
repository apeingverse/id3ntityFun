'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function BottomNav() {
  const pathname = usePathname();

  useEffect(() => {
    const el = document.getElementById('bottom-nav');
    if (!el) return;

    const setVar = () => {
      const h = el.getBoundingClientRect().height;
      document.documentElement.style.setProperty('--bottom-nav-h', `${Math.ceil(h)}px`);
    };

    setVar();
    const ro = new ResizeObserver(setVar);
    ro.observe(el);
    window.addEventListener('resize', setVar);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', setVar);
    };
  }, []);

  return (
    <nav id="bottom-nav" className="fixed inset-x-0 bottom-0 z-50">
      <div className="mx-auto max-w-md rounded-t-2xl shadow-[0_-6px_24px_rgba(0,0,0,0.12)] border border-black/10 dark:border-white/10 bg-[var(--app-background)]/95 backdrop-blur px-2 pt-2 pb-[calc(env(safe-area-inset-bottom,0px)+12px)] h-16 flex items-center justify-around text-xs">
        <NavItem href="/" active={pathname === "/"} label="Home" icon={HomeIcon} />
        <NavItem href="/launch" active={pathname?.startsWith("/launch") || pathname?.startsWith("/tokens")} label="Listings" icon={ListIcon} />
        <NavItem href="/search" active={pathname?.startsWith("/search")} label="Search" icon={SearchIcon} />
        <NavItem href="/leaderboard" active={pathname?.startsWith("/leaderboard")} label="Leaders" icon={TrophyIcon} />
        <NavItem href="/profile" active={pathname?.startsWith("/profile")} label="Profile" icon={UserIcon} />
      </div>
    </nav>
  );
}

type IconProps = { className?: string };

function NavItem({ href, active, label, icon: Icon }: { href: string; active: boolean; label: string; icon: (props: IconProps) => JSX.Element }) {
  return (
    <Link href={href} className={`flex flex-col items-center gap-1 px-3 py-1 rounded-xl ${active ? "text-[var(--app-accent)]" : "opacity-70"}`}>
      <Icon className={`w-5 h-5 ${active ? "text-[var(--app-accent)]" : ""}`} />
      <span>{label}</span>
    </Link>
  );
}

function HomeIcon({ className = "" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12l9-9 9 9" />
      <path d="M9 21V9h6v12" />
    </svg>
  );
}

function ListIcon({ className = "" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 6h13M8 12h13M8 18h13" />
      <circle cx="3.5" cy="6" r="1.5" />
      <circle cx="3.5" cy="12" r="1.5" />
      <circle cx="3.5" cy="18" r="1.5" />
    </svg>
  );
}

function SearchIcon({ className = "" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4.3-4.3" />
    </svg>
  );
}

function TrophyIcon({ className = "" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 21h8M12 17c3 0 5-2 5-5V4H7v8c0 3 2 5 5 5z" />
      <path d="M7 6H4a3 3 0 003 3" />
      <path d="M17 6h3a3 3 0 01-3 3" />
    </svg>
  );
}

function UserIcon({ className = "" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="7" r="4" />
      <path d="M6 21c0-3.314 2.686-6 6-6s6 2.686 6 6" />
    </svg>
  );
}
