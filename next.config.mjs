/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow cross-origin requests for development from any origin
  // This handles cases where devs use different IPs, localhost, or custom domains
  allowedDevOrigins: process.env.NODE_ENV === 'development' ? ['*'] : []
};

export default nextConfig;
