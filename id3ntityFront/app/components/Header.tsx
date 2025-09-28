"use client";

import Link from "next/link";
import Image from "next/image";
import AirLoginButton from "./AirLoginButton";
import { usePathname } from "next/navigation";


export default function Header() {
  const pathname = usePathname();
  return (
    <header className="w-full border-b border-black/10 dark:border-white/10 bg-[var(--app-background)]/70 backdrop-blur supports-[backdrop-filter]:backdrop-blur">
      <div className="max-w-6xl mx-auto px-4">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center h-16 gap-4">
          {/* Left: Logo + Name + Search */}
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2">
              <Image src="/logo.png" alt="id3ntity fun" width={24} height={24} className="block dark:hidden" />
              <Image src="/logo1.png" alt="id3ntity fun" width={24} height={24} className="hidden dark:block" />
              <span className="text-sm font-semibold tracking-wide gradient-text">id3ntity fun</span>
            </Link>
            <div className="hidden md:flex items-center ml-4 w-full max-w-xs">
              <input
                placeholder="Search"
                className="w-full rounded-md bg-transparent border border-black/10 dark:border-white/10 px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--app-accent)] focus:shadow-[0_0_24px_var(--glow-color)]"
              />
            </div>
          </div>

          {/* Center: Nav */}
          <nav className="flex items-center justify-center gap-6 text-sm">
            <Link href="/" className={`${pathname === "/" ? "gradient-text font-semibold" : "opacity-80 hover:opacity-100"}`}>Home</Link>
            <Link href="/launch" className={`${pathname?.startsWith("/launch") ? "gradient-text font-semibold" : "opacity-80 hover:opacity-100"}`}>Launches</Link>
            <Link href="/leaderboard" className={`${pathname?.startsWith("/leaderboard") ? "gradient-text font-semibold" : "opacity-80 hover:opacity-100"}`}>Leaderboard</Link>
          </nav>

          {/* Right: AIR Login */}
          <div className="flex items-center justify-end">
            <AirLoginButton compact />
          
          </div>
        </div>
      </div>
    </header>
  );
}


