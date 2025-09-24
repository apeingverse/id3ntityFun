"use client";

import Link from "next/link";
import Image from "next/image";
import AirLoginButton from "./AirLoginButton";

export default function MobileHeader() {
  return (
    <header className="md:hidden sticky top-0 z-40 border-b border-black/10 dark:border-white/10 bg-[var(--app-background)]/95 backdrop-blur">
      <div className="max-w-md mx-auto px-4 h-12 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <Image src="/logo.png" alt="id3ntity fun" width={22} height={22} />
          <span className="text-sm font-semibold">id3ntity fun</span>
        </Link>
        <AirLoginButton compact />
      </div>
    </header>
  );
}


