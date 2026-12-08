import Constants from 'expo-constants';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandLogo } from '@/components/brand-logo';
import { Button } from '@/components/ui/button';
import { Icon, Icons, type IconName } from '@/components/ui/icon';
import { AppText } from '@/components/ui/text';
import { Env } from '@/config/env';
import { MaxFormWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { plural } from '@/lib/format';
import { isDemo } from '@/services';
import { authGate, requireSignIn } from '@/store/auth-gate';
import { useCartCount } from '@/store/cart';
import { useSession } from '@/store/session';

export default function AccountScreen() {
  const { status } = useSession();
  // the website can be browsed without an account
  return status === 'signed-in' ? <SignedInAccount /> : <SignedOutAccount />;
}

function SignedOutAccount() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={{ backgroundColor: theme.background }} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
      <View style={[styles.hero, { backgroundColor: theme.primary, paddingTop: insets.top + Spacing.four }]}>
        <View style={[styles.heroCircle, styles.heroCircleLarge]} />
        <View style={styles.heroContent}>
          <AppText variant="title" color="#FFFFFF">
            Welcome to TheBartanwala
          </AppText>
          <AppText color="rgba(255,255,255,0.85)">Sign in to check out, track orders and save your favourites.</AppText>
        </View>
      </View>
      <View style={styles.body}>
        <View style={[styles.signInCard, styles.raised, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Button title="Sign in" icon={Icons.account} onPress={() => authGate.open()} />
          <Button title="Create an account" variant="secondary" onPress={() => authGate.open({ mode: 'register' })} />
        </View>
        <MenuSection title="SHOPPING">
          <MenuRow
            icon={Icons.cart}
            label="My cart"
            detail="Sign in to see your cart"
            onPress={() => requireSignIn('Sign in to see your cart', () => router.push('/cart'))}
          />
        </MenuSection>
        <MenuSection title="SUPPORT">
          <MenuRow icon={Icons.help} label="Help & FAQs" detail="Orders, payments, delivery" onPress={() => router.push('/help')} />
          <MenuRow icon={Icons.refresh} label="Returns & refunds" detail="Damaged or wrong item? We'll fix it" onPress={() => router.push('/returns')} />
          <MenuRow icon={Icons.truck} label="Shipping & delivery" detail="Delivery times and charges" onPress={() => router.push('/shipping')} />
          <MenuRow icon={Icons.document} label="Terms & privacy" onPress={() => router.push('/legal')} />
          <MenuRow icon={Icons.info} label="About TheBartanwala" detail="Your kitchen, our priority" onPress={() => router.push('/about')} />
        </MenuSection>
        <View style={styles.footer}>
          <BrandLogo size={150} />
        </View>
      </View>
    </ScrollView>
  );
}

function SignedInAccount() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { user, signOut } = useSession();
  const cartCount = useCartCount();
  const initials = (user?.name || user?.email || user?.mobile || '?')
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  function confirmSignOut() {
    if (Platform.OS === 'web') {
      void signOut();
      return;
    }
    Alert.alert('Sign out?', 'You can sign back in any time.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void signOut() },
    ]);
  }

  return (
    <ScrollView style={{ backgroundColor: theme.background }} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
      <View style={[styles.hero, { backgroundColor: theme.primary, paddingTop: insets.top + Spacing.four }]}>
        <View style={[styles.heroCircle, styles.heroCircleLarge]} />
        <View style={styles.heroContent}>
          <View style={styles.profileRow}>
            <View style={styles.avatar}>
              <AppText variant="title" color="primary">
                {initials}
              </AppText>
            </View>
            <View style={styles.flex}>
              <AppText variant="title" color="#FFFFFF" numberOfLines={1}>
                {user?.name || 'Your account'}
              </AppText>
              <AppText color="rgba(255,255,255,0.85)" numberOfLines={1}>
                {user?.email || (user?.mobile ? `+91 ${user.mobile}` : '')}
              </AppText>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.body}>
        <View style={[styles.tiles, styles.raised]}>
          <Tile icon={Icons.orders} label="Orders" onPress={() => router.navigate('/orders')} />
          <Tile icon={Icons.cart} label="My cart" badge={cartCount} onPress={() => router.push('/cart')} />
          <Tile icon={Icons.heart} label="Wishlist" onPress={() => router.push('/wishlist')} />
          <Tile icon={Icons.location} label="Addresses" onPress={() => router.push('/addresses')} />
        </View>

        <MenuSection title="ACCOUNT">
          <MenuRow
            icon={Icons.cart}
            label="My cart"
            detail={cartCount > 0 ? `${plural(cartCount, 'item')} ready to check out` : 'Your cart is empty'}
            onPress={() => router.push('/cart')}
          />
          <MenuRow icon={Icons.orders} label="My orders" detail="Track, view and get help" onPress={() => router.navigate('/orders')} />
          <MenuRow icon={Icons.location} label="Saved addresses" detail="Manage where we deliver" onPress={() => router.push('/addresses')} />
          <MenuRow icon={Icons.heart} label="Wishlist" detail="Products you've saved for later" onPress={() => router.push('/wishlist')} />
          {/* push notifications are a phone-app feature */}
          {Platform.OS !== 'web' && (
            <MenuRow icon={Icons.bell} label="Notifications" detail="Order updates and offers" onPress={() => router.push('/notifications')} />
          )}
        </MenuSection>

        <MenuSection title="SUPPORT">
          <MenuRow icon={Icons.help} label="Help & FAQs" detail="Orders, payments, delivery" onPress={() => router.push('/help')} />
          <MenuRow icon={Icons.refresh} label="Returns & refunds" detail="Damaged or wrong item? We'll fix it" onPress={() => router.push('/returns')} />
          <MenuRow icon={Icons.truck} label="Shipping & delivery" detail="Delivery times and charges" onPress={() => router.push('/shipping')} />
          <MenuRow icon={Icons.document} label="Terms & privacy" onPress={() => router.push('/legal')} />
          <MenuRow icon={Icons.info} label="About TheBartanwala" detail="Your kitchen, our priority" onPress={() => router.push('/about')} />
        </MenuSection>

        <Button title="Sign out" icon={Icons.logout} variant="secondary" onPress={confirmSignOut} />
        <Button title="Delete my account" icon={Icons.trash} variant="ghost" onPress={() => router.push('/delete-account')} />

        <View style={styles.footer}>
          <BrandLogo size={150} />
          <AppText variant="caption" color="textMuted">
            TheBartanwala v{Constants.expoConfig?.version ?? '1.0.0'}
          </AppText>
          <AppText variant="micro" color="textMuted">
            {Env.offline
              ? 'OFFLINE DEMO'
              : `${isDemo ? 'DEMO PRODUCTS' : 'LIVE'} · ${Env.apiUrl.replace(/^https?:\/\//, '')}`}
          </AppText>
        </View>
      </View>
    </ScrollView>
  );
}

function Tile({ icon, label, badge = 0, onPress }: { icon: IconName; label: string; badge?: number; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={badge > 0 ? `${label}, ${plural(badge, 'item')}` : label}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, { backgroundColor: theme.surface, borderColor: theme.border }, pressed && { opacity: 0.7 }]}>
      <View style={[styles.tileIcon, { backgroundColor: theme.primarySoft }]}>
        <Icon name={icon} color={theme.primary} size={20} />
        {badge > 0 && (
          <View style={[styles.badge, { backgroundColor: theme.primary, borderColor: theme.surface }]}>
            <AppText variant="micro" color={theme.onPrimary} style={styles.badgeText}>
              {badge > 99 ? '99+' : badge}
            </AppText>
          </View>
        )}
      </View>
      <AppText variant="captionStrong">{label}</AppText>
    </Pressable>
  );
}

function MenuSection({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.section}>
      <AppText variant="overline" color="textMuted" style={styles.sectionTitle}>
        {title}
      </AppText>
      <View style={[styles.menu, { backgroundColor: theme.surface, borderColor: theme.border }]}>{children}</View>
    </View>
  );
}

function MenuRow({ icon, label, detail, onPress }: { icon: IconName; label: string; detail?: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.menuRow, { borderBottomColor: theme.border }, pressed && { backgroundColor: theme.surfaceMuted }]}>
      <Icon name={icon} color={theme.textSecondary} size={20} />
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{label}</AppText>
        {detail && (
          <AppText variant="caption" color="textMuted" numberOfLines={1}>
            {detail}
          </AppText>
        )}
      </View>
      <Icon name={Icons.chevronRight} color={theme.textMuted} size={12} weight="bold" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scroll: {
    paddingBottom: Spacing.six,
  },
  hero: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.six,
    overflow: 'hidden',
  },
  heroCircle: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  heroCircleLarge: {
    width: 300,
    height: 300,
    top: -140,
    right: -100,
  },
  heroContent: {
    width: '100%',
    maxWidth: MaxFormWidth + 200,
    alignSelf: 'center',
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    width: '100%',
    maxWidth: MaxFormWidth + 200,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    marginTop: -Spacing.five,
    gap: Spacing.three,
  },
  signInCard: {
    gap: Spacing.three - 4,
    padding: Spacing.four,
    borderRadius: Radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
  },
  raised: {
    boxShadow: '0 8px 24px rgba(0,0,0,0.06)',
  },
  tiles: {
    flexDirection: 'row',
    gap: Spacing.two + 2,
  },
  tile: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: Spacing.three - 2,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tileIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontWeight: '800',
    lineHeight: 12,
  },
  section: {
    gap: Spacing.two,
  },
  sectionTitle: {
    paddingHorizontal: Spacing.one,
  },
  menu: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - 2,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three - 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  footer: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.three,
  },
});
