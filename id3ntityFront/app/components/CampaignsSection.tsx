"use client";

import { useState } from "react";
import CreateCampaignForm from "./CreateCampaignForm";

export default function CampaignsSection() {
  const [unlocked, setUnlocked] = useState(false);

  return (
    <section>
      <h2 className="text-xl font-semibold mb-4 gradient-text">Your Campaigns</h2>
      {!unlocked ? (
        <div className="relative surface-card border-glow p-6 blur-sm">
          <p className="text-center text-gray-400">
            Launch Identity to Token to Start
          </p>
          <button
            onClick={() => setUnlocked(true)}
            className="absolute inset-0 flex items-center justify-center"
          >
            <span className="px-4 py-2 rounded btn-gradient">
              Start
            </span>
          </button>
        </div>
      ) : (
        <CreateCampaignForm />
      )}
    </section>
  );
}