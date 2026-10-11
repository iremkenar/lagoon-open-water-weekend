import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  experimental: { globalNotFound: true },
  transpilePackages: ['@lagoon/ui'],
};

export default withNextIntl(nextConfig);
