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
        destination: '/admin/menu-du-jour',
        permanent: true
      },
      {
        source: '/admin/statistiques',
        destination: '/admin/menu-du-jour',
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
            value: 'camera=(), microphone=(), geolocation=(self)'
          }
        ]
      }
    ];
  }
};

module.exports = nextConfig;
