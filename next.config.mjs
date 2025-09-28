/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "pbs.twimg.com" },
      // Allow sandbox Air Wallet images
      { protocol: "https", hostname: "account.sandbox.air3.com" },
    ],
  },

  webpack: (config) => {
    config.externals.push("pino-pretty", "lokijs", "encoding");
    return config;
  },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              // 👇 Added your backend API domain
              "connect-src 'self' https://api.id3ntity.fun https://*.sandbox.air3.com https://*.air3.com https://*.privy.io https://*.walletconnect.com https://*.walletconnect.org",
              "frame-src 'self' https://account.sandbox.air3.com https://*.walletconnect.com",
              "script-src 'self' 'unsafe-inline' https://auth.privy.io https://*.sandbox.air3.com https://*.air3.com",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: https://*.sandbox.air3.com https://*.air3.com",
            ].join("; "),
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
