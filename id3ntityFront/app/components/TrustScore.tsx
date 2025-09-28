"use client";

import React, { useState, useEffect, useRef } from "react";

export default function TrustScore() {
  const finalScore = 75; // 🔹 Always 75

  const [showDetails, setShowDetails] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setShowDetails(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // 🔹 Glow color for 75 → pink tier
  const color = "text-pink-500 drop-shadow-[0_0_12px_rgba(236,72,153,0.9)]";

  return (
    <div ref={ref} className="relative flex flex-col items-center justify-center">
      <div className="flex items-center gap-2">
        <h2 className="text-lg font-medium text-gray-800 dark:text-gray-100">
          Trust Score
        </h2>
        <button
          onClick={() => setShowDetails((prev) => !prev)}
          className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          aria-label="Info"
        >
          ⓘ
        </button>
      </div>

      <span className={`text-5xl font-extrabold ${color} animate-pulse`}>
        {finalScore}
      </span>

      {showDetails && (
        <div className="absolute top-12 right-0 w-64 rounded-lg shadow-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-4 text-sm z-50">
          <p className="mb-1">
            - AirKit Credential Verification{" "}
            <span className="font-semibold">+40</span>
          </p>
          <p>
            - X Login <span className="font-semibold">+35</span>
          </p>
        </div>
      )}
    </div>
  );
}