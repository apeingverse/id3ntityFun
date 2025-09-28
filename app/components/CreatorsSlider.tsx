"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";

type Creator = { id: string; name: string; imageUrl: string };

const mock: Creator[] = Array.from({ length: 8 }).map((_, i) => ({
  id: String(i + 1),
  name: `Project ${i + 1}`,
  imageUrl: "/icon.png",
}));

export default function CreatorsSlider({ creators = mock }: { creators?: Creator[] }) {
  const [index, setIndex] = useState(0);
  const maxIndex = Math.max(0, creators.length - 4);
  const clampedIndex = Math.min(index, maxIndex);
  const visible = useMemo(
    () => creators.slice(clampedIndex, clampedIndex + 4),
    [creators, clampedIndex]
  );

  return (
    <section className="max-w-3xl mx-auto px-4 py-4">
      <h2 className="text-sm font-semibold opacity-80 mb-2">Featured Projects</h2>
      <div className="relative group">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {visible.map((c) => (
            <Link
              key={c.id}
              href={`/project/${c.id}`}
              className="relative rounded-xl overflow-hidden border border-black/10 dark:border-white/10 group hover:shadow-lg transition"
            >
              <div className="relative aspect-[4/3]">
                <Image
                  src={c.imageUrl}
                  alt={c.name}
                  fill
                  className="object-cover"
                  sizes="(min-width: 768px) 25vw, 50vw"
                />
              </div>
              <div className="absolute left-3 bottom-3 px-2 py-1 rounded-md bg-black/60 text-white text-sm">
                {c.name}
              </div>
            </Link>
          ))}
        </div>
        {/* Navigation Arrows */}
        <button
          aria-label="Previous"
          className="absolute top-1/2 -translate-y-1/2 -left-2 md:-left-4 bg-[var(--app-background)]/80 border border-black/10 dark:border-white/10 shadow rounded-full w-8 h-8 flex items-center justify-center md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
        >
          ◀
        </button>
        <button
          aria-label="Next"
          className="absolute top-1/2 -translate-y-1/2 -right-2 md:-right-4 bg-[var(--app-background)]/80 border border-black/10 dark:border-white/10 shadow rounded-full w-8 h-8 flex items-center justify-center md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
          onClick={() => setIndex((i) => Math.min(maxIndex, i + 1))}
        >
          ▶
        </button>
      </div>
    </section>
  );
}