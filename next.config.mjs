/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: false,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  // Vercel Hobby deployment (₹0 stack) — no standalone output needed.
  // output: "standalone" is omitted because OneDrive blocks symlink creation.
};

export default nextConfig;
