/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async redirects() {
    return [
      {
        source: '/commander',
        destination: '/menu-du-jour',
        permanent: true
      },
      {
        source: '/mes-commandes',
        destination: '/menu-du-jour',
        permanent: true
      },
      {
        source: '/admin/commandes',
        destination: '/admin/plats',
        permanent: true
      },
      {
        source: '/admin/statistiques',
        destination: '/admin/plats',
        permanent: true
      },
      {
        source: '/admin/menu-du-jour',
        destination: '/admin/plats',
        permanent: true
      },
      {
        source: '/admin/rapport-menus',
        destination: '/admin/plats',
        permanent: true
      }
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin'
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN'
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()'
          }
        ]
      }
    ];
  }
};

module.exports = nextConfig;
