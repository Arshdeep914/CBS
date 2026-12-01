import { usePathname } from 'expo-router';
import Head from 'expo-router/head';

import { COMPANY } from '@/constants/company';
import { IS_WEB } from '@/lib/layout';

const SITE_DESCRIPTION =
  'Shop stainless steel, brass, copper, glassware and kitchen essentials online at TheBartanwala. Fast delivery, easy returns and secure payment.';

/** Browser tab title (and search-result description) for a page of the website. */
export function PageTitle({ title, description }: { title?: string; description?: string }) {
  if (!IS_WEB) return null;
  const full = title ? `${title} | ${COMPANY.name}` : `${COMPANY.name} – ${COMPANY.tagline}`;
  return (
    <Head>
      <title>{full}</title>
      <meta name="description" content={description ?? SITE_DESCRIPTION} />
      <meta property="og:title" content={full} />
      <meta property="og:description" content={description ?? SITE_DESCRIPTION} />
    </Head>
  );
}

/** Titles for pages whose name doesn't depend on their data. */
const STATIC_TITLES: Record<string, string | undefined> = {
  '/': undefined,
  '/categories': 'All categories',
  '/brands': 'Brands',
  '/search': 'Search',
  '/cart': 'Cart',
  '/wishlist': 'Wishlist',
  '/orders': 'My orders',
  '/account': 'My account',
  '/addresses': 'Saved addresses',
  '/address-form': 'Address',
  '/order-placed': 'Order placed',
  '/notifications': 'Notifications',
  '/help': 'Help & FAQs',
  '/returns': 'Returns & refunds',
  '/shipping': 'Shipping & delivery',
  '/delete-account': 'Delete your account',
  '/legal': 'Terms & privacy',
  '/about': 'About us',
  '/login': 'Sign in',
};

/**
 * Mounted once at the root: titles every page from its path. Product,
 * category and brand pages set their own title from their data instead.
 */
export function RouteTitle() {
  const pathname = usePathname();
  if (!IS_WEB) return null;
  if (/^\/(product|category|brand)\//.test(pathname)) return null;
  if (pathname.startsWith('/order/')) return <PageTitle title="Order details" />;
  return <PageTitle title={STATIC_TITLES[pathname]} />;
}
