import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandLogo } from '@/components/brand-logo';
import { Icon, Icons } from '@/components/ui/icon';
import { ScalePressable } from '@/components/ui/scale-pressable';
import { HeaderButton, UpdatingHint } from '@/components/ui/screen-header';
import { AppText } from '@/components/ui/text';
import { TypewriterText } from '@/components/ui/typewriter-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { HOME_HREF } from '@/lib/routes';
import { authGate, requireSignIn } from '@/store/auth-gate';
import { useCartCount } from '@/store/cart';
import { useCounts } from '@/store/counts';
import { useSession } from '@/store/session';
import { useWishlist } from '@/store/wishlist';

/** The shop's name as shown in the header. */
export const SHOP_NAME = 'The Bartanwala';

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
}

type AppHeaderProps = {
  /** Show a small "Updating…" pill beside the shop name while the page re-fetches. */
  updating?: boolean;
  /** Pad for the status bar (when the header sits at the very top of the screen). */
  safeTop?: boolean;
};

/**
 * The phone app's main header, shared by Home, Categories and All brands: the
 * logo (tap → Home), a greeting, the shop name writing itself in, and the
 * wishlist, cart and account buttons. The desktop website has its own header.
 */
export function AppHeader({ updating = false, safeTop = false }: AppHeaderProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { user } = useSession();
  const counts = useCounts();
  const itemCount = useCartCount();
  const wishlist = useWishlist();

  const firstName = user?.name.trim().split(/\s+/)[0];
  const initials = (user?.name || user?.email || user?.mobile || '?')
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <View style={[styles.header, safeTop && { paddingTop: insets.top + Spacing.two }]}>
      <ScalePressable
        scaleTo={0.92}
        accessibilityRole="link"
        accessibilityLabel={`${SHOP_NAME} home`}
        hitSlop={6}
        onPress={() => router.navigate(HOME_HREF)}>
        <BrandLogo size={64} variant="mark" />
      </ScalePressable>
      <View style={styles.flex}>
        <AppText variant="caption" color="textSecondary" numberOfLines={1}>
          {greeting()}
          {firstName ? `, ${firstName}` : ''}
        </AppText>
        <View style={styles.titleRow}>
          <TypewriterText text={SHOP_NAME} variant="subheading" caretColor={theme.primary} caretHeight={17} />
          {updating && <UpdatingHint />}
        </View>
      </View>
      <HeaderButton
        icon={Icons.heart}
        label="Wishlist"
        badge={counts.wishlist ?? wishlist.items.length}
        onPress={() => requireSignIn('Sign in to see your wishlist', () => router.push('/wishlist'))}
      />
      <HeaderButton
        icon={Icons.cart}
        label="Cart"
        badge={counts.cart ?? itemCount}
        onPress={() => requireSignIn('Sign in to see your cart', () => router.push('/cart'))}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Account"
        onPress={() => (user ? router.navigate('/account') : authGate.open())}
        style={[styles.avatar, { backgroundColor: theme.primarySoft }]}>
        {user ? (
          <AppText variant="captionStrong" color="primary">
            {initials}
          </AppText>
        ) : (
          // signed out (website only): opens the sign-in pop-up
          <Icon name={Icons.account} color={theme.primary} size={20} />
        )}
      </Pressable>
    </View>
  );
}

type PageTitleProps = {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  /** A back button before the title, for screens opened on top of a tab. */
  showBack?: boolean;
};

/** The page's own title under the AppHeader (e.g. "Categories · 24 categories"), with optional actions. */
export function PageTitle({ title, subtitle, right, showBack = false }: PageTitleProps) {
  const theme = useTheme();
  return (
    <View style={[styles.pageTitle, { borderBottomColor: theme.border }]}>
      {showBack && (
        <HeaderButton
          icon={Icons.back}
          label="Go back"
          onPress={() => (router.canGoBack() ? router.back() : router.replace(HOME_HREF))}
        />
      )}
      <View style={styles.flex}>
        <AppText variant="title" numberOfLines={1}>
          {title}
        </AppText>
        {subtitle && (
          <AppText variant="caption" color="textSecondary" numberOfLines={1}>
            {subtitle}
          </AppText>
        )}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + 2,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.two,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - 4,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.one,
    paddingBottom: Spacing.three - 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
