/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow cross-origin requests for development from specific origins
  allowedDevOrigins: ['https://meatspace.lol'],
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Access-Control-Allow-Origin',
            value: process.env.NODE_ENV === 'development' ? 'https://meatspace.lol' : 'https://meatspace.lol'
          },
          {
            key: 'Access-Control-Allow-Methods',
            value: 'GET, POST, PUT, DELETE, OPTIONS'
          },
          {
            key: 'Access-Control-Allow-Headers',
            value: 'X-Requested-With, Content-Type, Authorization'
          },
          {
            key: 'Content-Security-Policy',
            value: "default-src 'self' https://meatspace.lol; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://meatspace.lol https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' https://meatspace.lol https://simple-ai-assistant.travis-522.workers.dev wss://meatspace.lol; frame-ancestors 'none';"
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin'
          }
        ]
      },
      {
        source: '/api/ai/(.*)',
        headers: [
          {
            key: 'Access-Control-Allow-Origin',
            value: 'https://meatspace.lol'
          },
          {
            key: 'X-Robots-Tag',
            value: 'noindex, nofollow'
          }
        ]
      },
      {
        source: '/api/auth/(.*)',
        headers: [
          {
            key: 'Access-Control-Allow-Origin',
            value: 'https://meatspace.lol'
          },
          {
            key: 'X-Robots-Tag',
            value: 'noindex, nofollow'
          },
          {
            key: 'Content-Security-Policy',
            value: "default-src 'none'; script-src 'none'; object-src 'none'; base-uri 'none'; form-action 'self' https://meatspace.lol;"
          }
        ]
      }
    ]
  }
};

export default nextConfig;
