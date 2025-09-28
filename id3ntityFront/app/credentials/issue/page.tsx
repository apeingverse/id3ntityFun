"use client";

import { useState } from "react";
import { air } from "@/app/lib/air";

export default function CredentialIssuancePage() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const API_BASE =
    process.env.NEXT_PUBLIC_API_BASE || "https://api.id3ntity.fun";
  const issuerDid = process.env.NEXT_PUBLIC_AIRKIT_ISSUER_DID!;
  const credentialId = process.env.NEXT_PUBLIC_AIRKIT_CREDENTIAL_ID!;

  // Local state just for Location
  const [location, setLocation] = useState<string>("");

  const handleIssue = async () => {
    setLoading(true);
    setError(null);
    setSuccess(false);
    try {
      // Get partner JWT from backend
      const resp = await fetch(`${API_BASE}/auth/airkit/partner-jwt`, {
        headers: { Accept: "application/json" },
        credentials: "include",
      });
      if (!resp.ok) throw new Error("Failed to get partner JWT");
      const { token } = (await resp.json()) as { token: string };

      // Only Location required in subject
      const subject = {
        location,
      };

      console.log("Credential subject:", subject);

      await air.issueCredential({
        authToken: token,
        credentialId,
        credentialSubject: subject,
        issuerDid,
      });

      setSuccess(true);
    } catch (e: unknown) {
      if (e instanceof Error) {
        setError(e.message);
      } else {
        setError("Issuance failed");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-6">
      <h1 className="text-2xl font-bold">Issue Required Credential</h1>
      <p className="text-gray-600">
        Complete the form to issue your credential for program{" "}
        <code>{credentialId}</code>.
      </p>

      {/* Location field */}
      <div className="flex gap-2 items-center">
        <input
          className="border px-2 py-1 flex-1"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Enter your location"
        />
        <span className="text-sm text-gray-500">Location</span>
      </div>

      <div>
        <button
          onClick={handleIssue}
          disabled={loading || !location.trim()}
          className="bg-indigo-600 text-white px-4 py-2 rounded disabled:opacity-50"
        >
          {loading ? "Issuing…" : "Issue Credential"}
        </button>
      </div>

      {success && <p className="text-green-600">✅ Issuance successful!</p>}
      {error && <p className="text-red-600">❌ {error}</p>}
    </div>
  );
}