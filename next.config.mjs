/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Content lives as flat files in /content and is read at request/build time
  // via node fs, so it must not be bundled into the client graph.
  serverExternalPackages: ['gray-matter'],
  experimental: {
    // Allows server components to read from the content directory during build.
    outputFileTracingIncludes: {
      '/**': ['./content/**/*'],
    },
  },
};

export default nextConfig;
