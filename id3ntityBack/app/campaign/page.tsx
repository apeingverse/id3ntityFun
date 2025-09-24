// app/campaign/page.tsx
"use client";

import CampaignAdminPanel from "../components/CampaignAdminPanel";
import ClaimPanel from "../components/ClaimPanel";

export default function Page() {
  return (
    <div className="max-w-3xl mx-auto p-6 space-y-8">
      <h1 className="text-2xl font-bold">Campaign Demo</h1>
      {/* demo uses campaignId 1 */}
      <CampaignAdminPanel campaignId={1n} />
      <ClaimPanel />
    </div>
  );
}
