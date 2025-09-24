"use client";

type Props = {
  connected?: boolean;
  onClick?: () => void;
  className?: string;
};

export default function ConnectXButton({ connected = false, onClick, className = "" }: Props) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-black/10 dark:border-white/10 ${
        connected ? "bg-[var(--app-accent-light)] text-[var(--app-accent)]" : "bg-[var(--app-accent)] text-white"
      } hover:opacity-90 text-xs ${className}`}
    >
      <XIcon className="w-4 h-4" />
      {connected ? "Connected" : "Connect X"}
    </button>
  );
}

function XIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
      <path d="M4 4h4.5l5.3 7.2L16.5 4H20l-7 9.5L20 20h-4.5l-5.7-7.7L7.5 20H4l7-9.5L4 4z" />
    </svg>
  );
}

// Optional helper to initiate X OAuth flow via backend
export async function startXLogin(apiBase?: string) {
  const base = apiBase || process.env.NEXT_PUBLIC_API_BASE || "https://api.id3ntity.fun";
  const resp = await fetch(`${base}/auth/x/login`, { credentials: 'include' });
  const url = await resp.text();
  try {
    const parsed = JSON.parse(url);
    if (typeof parsed === 'string') {
      window.location.href = parsed as string;
      return;
    }
  } catch {}
  if (typeof url === 'string') {
    window.location.href = url;
  }
}


