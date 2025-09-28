"use client";

import { useState } from "react";

export default function CreateCampaignForm() {
  const [form, setForm] = useState({
    title: "",
    description: "",
    social: "",
    questType: "",
    tokens: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Use your API_BASE environment variable
  const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "";

  function handleChange(
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleCreate() {
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const vault = localStorage.getItem("vault");
      if (!vault) {
        throw new Error("No vault found. Please launch a token first.");
      }

      const payload = {
        vault,
        amount: Number(form.tokens),
        campaignId: 1, // you said you'll make this dynamic later
        title: form.title,
        description: form.description,
        social: form.social,
        questType: form.questType,
      };

      console.log("➡️ Sending payload:", payload);

      const url = `${API_BASE}/api/createquest`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        let errMsg = `Failed to create quest: ${res.status}`;
        try {
          const errJson = await res.json();
          if (errJson.detail) errMsg = errJson.detail;
        } catch {
          // ignore JSON parse errors
        }
        throw new Error(errMsg);
      }

      const data = await res.json();
      console.log("✅ Quest created:", data);

      // Assume the response has something like { txHash: "0x..." }
      setSuccess(`Quest created! TxHash: ${data.txHash}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-black/10 dark:border-white/10 p-6 bg-white dark:bg-gray-900">
      <h3 className="text-lg font-semibold mb-4">Create Campaign</h3>
      <div className="space-y-3">
        <input
          name="title"
          placeholder="Campaign Title"
          value={form.title}
          onChange={handleChange}
          className="w-full border rounded px-3 py-2 bg-gray-50 dark:bg-gray-800"
        />
        <textarea
          name="description"
          placeholder="Campaign Description"
          value={form.description}
          onChange={handleChange}
          className="w-full border rounded px-3 py-2 bg-gray-50 dark:bg-gray-800"
        />
        <input
          name="social"
          placeholder="Social Link"
          value={form.social}
          onChange={handleChange}
          className="w-full border rounded px-3 py-2 bg-gray-50 dark:bg-gray-800"
        />
        <select
          name="questType"
          value={form.questType}
          onChange={handleChange}
          className="w-full border rounded px-3 py-2 bg-gray-50 dark:bg-gray-800"
        >
          <option value="">Select Quest Type</option>
          <option value="rt">Retweet</option>
          <option value="like">Like</option>
          <option value="join">Join Discord</option>
        </select>
        <input
          name="tokens"
          type="number"
          placeholder="Tokens allocated"
          value={form.tokens}
          onChange={handleChange}
          className="w-full border rounded px-3 py-2 bg-gray-50 dark:bg-gray-800"
        />
      </div>

      {error && <p className="text-red-600 text-sm mt-2">❌ {error}</p>}
      {success && <p className="text-green-600 text-sm mt-2">{success}</p>}

      <button
        onClick={handleCreate}
        disabled={loading}
        className="mt-4 px-4 py-2 rounded bg-black text-white disabled:opacity-50"
      >
        {loading ? "Creating…" : "Create Campaign"}
      </button>
    </div>
  );
}