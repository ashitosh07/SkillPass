/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
  // Traces the minimal set of files/node_modules the server actually needs,
  // so the production Docker image doesn't ship the whole pnpm workspace.
  output: 'standalone',
};

export default nextConfig;
