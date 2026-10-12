import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  experimental: { globalNotFound: true },
  images: { formats: ['image/avif', 'image/webp'] },
  transpilePackages: ['@lagoon/ui', '@lagoon/router'],
};

export default withNextIntl(nextConfig);
