"use client";

import Link from "next/link";

type FeedItem = {
  id: string;
  type: "campaign" | "post";
  title: string;
  body: string;
  author: string;
  ago: string;
};

const demo: FeedItem[] = [
  {
    id: "1",
    type: "campaign",
    title: "Most trustworthy degen in all of Web3",
    body:
      "Met 0xTITAN across communities. Super helpful and positive; always does the right thing.",
    author: "Sk0rp.eth",
    ago: "10h",
  },
  {
    id: "2",
    type: "post",
    title: "Liquidity graduation complete",
    body: "All reward tokens claimed. Pool initialized; trading is now open.",
    author: "LaunchBot",
    ago: "11h",
  },
];

export default function Feed({ items = demo }: { items?: FeedItem[] }) {
  return (
    <section className="max-w-3xl mx-auto px-4 py-6">
      <div className="space-y-4">
        {items.map((it) => {
          const cardContent = (
            <div
              className={`rounded-xl border border-black/10 dark:border-white/10 bg-[var(--app-background)] p-4 transition ${
                it.type === "campaign"
                  ? "cursor-pointer hover:shadow-md hover:bg-gray-50 dark:hover:bg-gray-900"
                  : ""
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="text-xs opacity-60">{it.author}</div>
                <div className="text-xs opacity-60">{it.ago}</div>
              </div>
              <h3 className="mt-2 text-lg font-semibold">{it.title}</h3>
              <p className="mt-1 text-sm opacity-80">{it.body}</p>
              <div className="mt-3 flex items-center gap-3 text-xs">
                <button className="px-2 py-1 rounded bg-[var(--app-accent-light)] text-[var(--app-accent)]">
                  Like
                </button>
                <button className="px-2 py-1 rounded bg-[var(--app-accent-light)] text-[var(--app-accent)]">
                  Comment
                </button>
                <button className="px-2 py-1 rounded bg-[var(--app-accent-light)] text-[var(--app-accent)]">
                  Share
                </button>
              </div>
            </div>
          );

          return it.type === "campaign" ? (
            <Link key={it.id} href={`/campaign/${it.id}`}>
              {cardContent}
            </Link>
          ) : (
            <div key={it.id}>{cardContent}</div>
          );
        })}
      </div>
    </section>
  );
}