/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow cross-origin requests for development from specific origins
  allowedDevOrigins: process.env.NODE_ENV === 'development' ? [
    '159.203.92.45',
    'http://159.203.92.45',
    'https://159.203.92.45',
    'localhost',
    '127.0.0.1'
  ] : []
};

export default nextConfig;
