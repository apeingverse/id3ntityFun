"use client";

import Image from "next/image";

type LaunchItem = {
  id: string;
  name: string;
  ticker: string;
  imageUrl: string;
};

const demo: LaunchItem[] = [
  { id: "1", name: "ApeCoin", ticker: "APE", imageUrl: "/icon.png" },
  { id: "2", name: "pump.fun", ticker: "PUMP", imageUrl: "/icon.png" },
  { id: "3", name: "Pirate Nation", ticker: "PIRATE", imageUrl: "/icon.png" },
  { id: "4", name: "Honey", ticker: "HNY", imageUrl: "/icon.png" },
  { id: "5", name: "Axiom", ticker: "AXIOM", imageUrl: "/icon.png" },
];

export default function LaunchTicker({ items = demo }: { items?: LaunchItem[] }) {
  const doubled = [...items, ...items];
  return (
    <div className="border-t border-b border-black/10 dark:border-white/10 bg-gradient-to-r from-[var(--app-background)] via-[var(--app-gray)]/50 to-[var(--app-background)]">
      <div className="max-w-6xl mx-auto px-4">
        <div className="marquee py-2">
          <div className="marquee__inner">
            {doubled.map((item, idx) => (
              <div key={`${item.id}-${idx}`} className="flex items-center gap-2 px-3 py-1 rounded-full surface-card border-glow">
                <Image src={item.imageUrl} alt={item.name} width={20} height={20} className="rounded" />
                <span className="text-sm font-medium">{item.name}</span>
                <span className="text-xs opacity-60">${item.ticker}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}


