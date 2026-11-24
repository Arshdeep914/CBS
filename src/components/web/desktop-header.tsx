import { router, usePathname, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { BrandLogo } from '@/components/brand-logo';
import { Icon, Icons, type IconName } from '@/components/ui/icon';
import { AppText } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { useTheme } from '@/hooks/use-theme';
import { DESKTOP_CONTENT_MAX } from '@/lib/layout';
import { HOME_HREF } from '@/lib/routes';
import { shop } from '@/services';
import { authGate, requireSignIn } from '@/store/auth-gate';
import { useCartCount } from '@/store/cart';
import { useCounts } from '@/store/counts';
import { useSession } from '@/store/session';
import { useWishlist } from '@/store/wishlist';

/** Category links shown in the navigation row (the rest are under "All categories"). */
const NAV_CATEGORIES = 6;

/**
 * Top navigation for the desktop website, replacing the phone app's bottom
 * tab bar: logo, search, wishlist / cart / account, and a row of links.
 */
export function DesktopHeader() {
  const theme = useTheme();
  const pathname = usePathname();
  const { user, status } = useSession();
  const signedIn = status === 'signed-in';
  const counts = useCounts();
  const cartLines = useCartCount();
  const wishlist = useWishlist();
  const categories = useAsync((_, options) => shop.catalog.categories(options), []);
  const [query, setQuery] = useState('');

  const cartCount = signedIn ? (counts.cart ?? cartLines) : 0;
  const wishlistCount = signedIn ? (counts.wishlist ?? wishlist.items.length) : 0;

  function search() {
    const q = query.trim();
    router.push(q ? { pathname: '/search', params: { q } } : '/search');
  }

  const links: { label: string; href: Href; active: boolean }[] = [
    { label: 'Home', href: HOME_HREF, active: pathname === '/' },
    { label: 'All categories', href: '/categories', active: pathname === '/categories' },
    { label: 'Brands', href: '/brands', active: pathname.startsWith('/brand') },
    ...(categories.data ?? []).slice(0, NAV_CATEGORIES).map((c) => ({
      label: c.name,
      href: { pathname: '/category/[id]', params: { id: c.code, name: c.name } } as Href,
      active: pathname === `/category/${c.code}`,
    })),
  ];

  return (
    <View style={[styles.wrap, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
      <View style={styles.row}>
        <Pressable accessibilityRole="link" accessibilityLabel="Home" onPress={() => router.navigate(HOME_HREF)}>
          <BrandLogo size={150} plain />
        </Pressable>

        <View style={[styles.search, { backgroundColor: theme.background, borderColor: theme.border }]}>
          <Icon name={Icons.search} color={theme.primary} size={20} weight="semibold" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={search}
            placeholder="Search for cookware, steel, brass, glassware…"
            placeholderTextColor={theme.textMuted}
            returnKeyType="search"
            accessibilityLabel="Search products"
            style={[styles.searchInput, { color: theme.text }]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Search"
            onPress={search}
            style={({ pressed }) => [styles.searchButton, { backgroundColor: theme.primary }, pressed && { opacity: 0.85 }]}>
            <AppText variant="captionStrong" color={theme.onPrimary}>
              Search
            </AppText>
          </Pressable>
        </View>

        <View style={styles.actions}>
          <Action
            icon={Icons.heart}
            label="Wishlist"
            badge={wishlistCount}
            active={pathname === '/wishlist'}
            onPress={() => requireSignIn('Sign in to see your wishlist', () => router.push('/wishlist'))}
          />
          <Action
            icon={Icons.cart}
            label="Cart"
            badge={cartCount}
            active={pathname === '/cart'}
            onPress={() => requireSignIn('Sign in to see your cart', () => router.push('/cart'))}
          />
          {signedIn ? (
            <Action
              icon={Icons.account}
              label={user?.name?.split(/\s+/)[0] || 'Account'}
              active={pathname === '/account'}
              onPress={() => router.navigate('/account')}
            />
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={() => authGate.open()}
              style={({ pressed }) => [styles.signIn, { backgroundColor: theme.primary }, pressed && { opacity: 0.85 }]}>
              <Icon name={Icons.account} color={theme.onPrimary} size={18} />
              <AppText variant="bodyStrong" color={theme.onPrimary}>
                Sign in
              </AppText>
            </Pressable>
          )}
        </View>
      </View>

      <View style={[styles.navBar, { borderTopColor: theme.border }]}>
        <View style={styles.nav}>
          {links.map((link) => (
            <NavLink key={link.label} label={link.label} active={link.active} onPress={() => router.navigate(link.href)} />
          ))}
          <View style={styles.flex} />
          <NavLink
            label="My orders"
            active={pathname === '/orders'}
            onPress={() => requireSignIn('Sign in to see your orders', () => router.navigate('/orders'))}
          />
          <NavLink label="Help" active={pathname === '/help'} onPress={() => router.push('/help')} />
        </View>
      </View>
    </View>
  );
}

function Action({ icon, label, badge = 0, active, onPress }: { icon: IconName; label: string; badge?: number; active?: boolean; onPress: () => void }) {
  const theme = useTheme();
  const color = active ? theme.primary : theme.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={badge ? `${label}, ${badge}` : label}
      onPress={onPress}
      style={({ pressed, hovered }) => [styles.action, (pressed || hovered) && { backgroundColor: theme.surfaceMuted }]}>
      <View>
        <Icon name={icon} color={color} size={22} />
        {badge > 0 && (
          <View style={[styles.badge, { backgroundColor: theme.primary, borderColor: theme.surface }]}>
            <AppText variant="micro" color={theme.onPrimary}>
              {badge > 99 ? '99+' : badge}
            </AppText>
          </View>
        )}
      </View>
      <AppText variant="captionStrong" color={color} numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );
}

function NavLink({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable accessibilityRole="link" onPress={onPress} style={styles.navLink}>
      {({ hovered }) => (
        <>
          <AppText variant="bodyStrong" color={active || hovered ? 'primary' : 'textSecondary'} numberOfLines={1}>
            {label}
          </AppText>
          <View style={[styles.underline, { backgroundColor: active ? theme.primary : 'transparent' }]} />
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  wrap: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    boxShadow: '0 2px 12px rgba(0,0,0,0.05)',
    zIndex: 10,
  },
  row: {
    width: '100%',
    maxWidth: DESKTOP_CONTENT_MAX,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.four,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two + 2,
  },
  search: {
    flex: 1,
    maxWidth: 620,
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingLeft: Spacing.three,
    paddingRight: 4,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: 15,
    outlineStyle: 'none',
  } as object,
  searchButton: {
    height: 38,
    paddingHorizontal: Spacing.three + 2,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  action: {
    alignItems: 'center',
    gap: 2,
    minWidth: 64,
    paddingHorizontal: Spacing.two,
    paddingVertical: 6,
    borderRadius: Radius.md,
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -10,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signIn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginLeft: Spacing.two,
    paddingHorizontal: Spacing.three + 2,
    height: 42,
    borderRadius: Radius.pill,
  },
  navBar: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  nav: {
    width: '100%',
    maxWidth: DESKTOP_CONTENT_MAX,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.four,
    paddingHorizontal: Spacing.four,
  },
  navLink: {
    paddingTop: Spacing.two + 2,
  },
  underline: {
    height: 3,
    marginTop: Spacing.two,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
});
