"use client";

type Campaign = {
  id: string;
  title: string;
  creator: string;
  description: string;
  details: string;
  tokensLeft: number;
  tokensPerUser: number;
};

export default function CampaignDetails(campaign: Campaign) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* Left / Main Campaign Info */}
      <div className="md:col-span-2 space-y-4">
        <h1 className="text-3xl font-bold">{campaign.title}</h1>
        <p className="text-gray-600 dark:text-gray-400">{campaign.description}</p>
        <div className="rounded-lg border border-black/10 dark:border-white/10 p-4 bg-gray-50 dark:bg-gray-900">
          <p className="text-sm opacity-80">{campaign.details}</p>
        </div>

        {/* Token stats */}
        <div className="flex gap-4">
          <div className="flex-1 rounded-lg bg-gray-100 dark:bg-gray-800 p-3 text-center">
            <div className="text-sm text-gray-500">Tokens Left</div>
            <div className="text-lg font-semibold">{campaign.tokensLeft}</div>
          </div>
          <div className="flex-1 rounded-lg bg-gray-100 dark:bg-gray-800 p-3 text-center">
            <div className="text-sm text-gray-500">Per User</div>
            <div className="text-lg font-semibold">{campaign.tokensPerUser}</div>
          </div>
        </div>
      </div>

      {/* Right / Quest Actions */}
      <aside className="space-y-4">
        <div className="rounded-lg border border-black/10 dark:border-white/10 p-4 bg-gray-50 dark:bg-gray-900">
          <h2 className="text-lg font-semibold mb-3">Quest Missions</h2>
          <ul className="space-y-2 text-sm">
            <li>• Like campaign post</li>
            <li>• Repost on X</li>
            <li>• Join Telegram</li>
          </ul>
          <button className="mt-4 w-full px-4 py-2 rounded-lg bg-[var(--app-accent)] text-white hover:opacity-90">
            Verify & Claim
          </button>
        </div>
      </aside>

      {/* Bottom Project Info */}
      <div className="md:col-span-3 mt-6">
        <div className="flex items-center gap-3 rounded-lg border border-black/10 dark:border-white/10 p-4 bg-gray-50 dark:bg-gray-900">
          <img
            src="/icon.png"
            alt={campaign.creator}
            className="h-12 w-12 rounded-full"
          />
          <div>
            <h3 className="font-semibold">{campaign.creator}</h3>
            <p className="text-sm opacity-70">
              Project description goes here. Short about the creator/org.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}