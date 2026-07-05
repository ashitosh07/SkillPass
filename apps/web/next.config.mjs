/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
  // Traces the minimal set of files/node_modules the server actually needs, so the
  // production Docker image doesn't ship the whole pnpm workspace. Gated behind
  // DOCKER_BUILD: the trace step symlinks node_modules, which fails with EPERM on
  // Windows without Developer Mode/admin rights -- fine inside a Linux container,
  // not fine for a local `pnpm build` on a Windows dev machine.
  ...(process.env.DOCKER_BUILD ? { output: 'standalone' } : {}),
};

export default nextConfig;
