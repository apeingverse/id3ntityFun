"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { air, initAir, airLogin } from "@/app/lib/air";

export default function VerifyCredentialButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const PROGRAM_ID = process.env.NEXT_PUBLIC_AIRKIT_PROGRAM_ID!;

  const handleVerify = async () => {
    setLoading(true);
    setError(null);
    setStatus(null);

    try {
      await initAir();

      const loginResult = await airLogin();
      const airToken = loginResult.token;
      if (!airToken) {
        throw new Error("Failed to get AIR token from login");
      }

     const result = await air.verifyCredential({
  authToken: airToken,
  programId: PROGRAM_ID,
  redirectUrl: window.location.origin + "/credentials/issue",
});

      console.log("✅ Credential verification result:", result);
      if (result.status && result.status !== "NotFound" && result.status !== "Failed") {
        // success or acceptable status
        setStatus(result.status);
      } else {
        // If status indicates missing or fail, redirect to issuance
        router.push("/credentials/issue");
      }

    } catch (err) {
      console.error("❌ Credential verification failed:", err);
      setError(err instanceof Error ? err.message : String(err));
      // On error, also redirect to issuance page
      router.push("/credentials/issue");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={handleVerify}
        disabled={loading}
        className={`px-4 py-2 rounded-md ${
          loading
            ? "bg-gray-400 cursor-not-allowed"
            : "bg-[var(--app-accent)] text-white hover:opacity-90"
        }`}
      >
        {loading ? "Verifying…" : "Verify Credentials"}
      </button>

      {status && (
        <p className="text-sm text-green-600">
          Status: <strong>{status}</strong>
        </p>
      )}
      {error && (
        <p className="text-sm text-red-600">
          Error: <strong>{error}</strong>
        </p>
      )}
    </div>
  );
}