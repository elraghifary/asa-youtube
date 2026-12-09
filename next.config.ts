import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  allowedDevOrigins: ['*.ngrok-free.app', '*.ngrok-free.dev', '*.ngrok.app'], // dev only: lets the ngrok tunnel load dev assets
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  // Old address of the parents' page, for bookmarks.
  redirects: async () => [{ source: '/admin/:path*', destination: '/parents/:path*', permanent: true }],
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css'
      }
    }
  }
}

export default nextConfig
