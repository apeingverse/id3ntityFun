'use client';

import CreatorsSlider from './components/CreatorsSlider';
import Feed from './components/Feed';

export default function HomePage() {
  return (
    <main className="min-h-screen app-bg-gradient text-gray-900 dark:text-gray-100">
      {/* Top Section */}
      <section className="max-w-5xl mx-auto px-4 pt-10 pb-6 text-center">
        <h1 className="text-3xl md:text-4xl font-bold mb-2 gradient-text">
          Discover & Support Projects
        </h1>
        <p className="text-gray-500 dark:text-gray-400">
          Join campaigns, follow your favorite creators, and earn rewards.
        </p>
      </section>

      {/* Featured Creators */}
      <section className="max-w-6xl mx-auto px-4 mb-10">
        <h2 className="text-xl font-semibold mb-4 gradient-text">Featured Creators</h2>
        <div className="surface-card border-glow p-4">
          <CreatorsSlider />
        </div>
      </section>

      {/* Feed */}
      <section className="flex-1 max-w-3xl mx-auto px-4 pb-16">
        <h2 className="text-xl font-semibold mb-4 gradient-text">Latest Campaigns</h2>
        <Feed />
      </section>
    </main>
  );
}