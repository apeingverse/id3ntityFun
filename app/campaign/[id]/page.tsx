'use client';

import CampaignDetails from '@/app/components/CampaignDetails';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function CampaignPage({ params }: any) {
  const { id } = params;

  // Updated to "Apeing Like"
  const campaign = {
    id,
    title: 'Apeing Like',
    creator: 'Apeing',
    description: 'Like the post on X to participate.',
    details: 'Click the Like button on our campaign post to qualify.',
    tokensLeft: 100,
    tokensPerUser: 100,
  };

  return (
    <div className="max-w-3xl mx-auto p-6">
      <CampaignDetails {...campaign} />
    </div>
  );
}