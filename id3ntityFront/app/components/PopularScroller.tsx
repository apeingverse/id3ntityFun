"use client";

import Image from "next/image";

type PopularItem = {
  id: string;
  name: string;
  imageUrl: string;
};

const mock: PopularItem[] = Array.from({ length: 10 }).map((_, i) => ({
  id: String(i + 1),
  name: `Project ${i + 1}`,
  imageUrl: "/hero.png",
}));

export default function PopularScroller({ items = mock }: { items?: PopularItem[] }) {
  return (
    <section className="max-w-6xl mx-auto px-4 py-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {items.map((item) => (
          <div key={item.id} className="relative rounded-xl overflow-hidden border border-black/10 dark:border-white/10 bg-[var(--app-background)]">
            <div className="aspect-[16/9]">
              <Image src={item.imageUrl} alt={item.name} fill className="object-cover" />
            </div>
            <div className="absolute left-3 bottom-3 px-2 py-1 rounded-md bg-black/60 text-white text-sm">
              {item.name}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}


