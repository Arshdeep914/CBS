import { router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { BrandLogo } from '@/components/brand-logo';
import { AppText } from '@/components/ui/text';
import { COMPANY, companyLegalName } from '@/constants/company';
import { categoryHref } from '@/lib/category-nav';
import { Spacing } from '@/constants/theme';
import { useAsync } from '@/hooks/use-async';
import { DESKTOP_CONTENT_MAX } from '@/lib/layout';
import { shop } from '@/services';
import { requireSignIn } from '@/store/auth-gate';

const MUTED = 'rgba(255,255,255,0.68)';

/** Footer of the desktop website: brand, shop links, help links and contact. */
export function SiteFooter() {
  const categories = useAsync((_, options) => shop.catalog.categories(options), []);

  const contact = [
    COMPANY.supportPhone && `Call ${COMPANY.supportPhone}`,
    COMPANY.supportEmail,
    COMPANY.supportHours,
    COMPANY.address,
    COMPANY.gstin && `GSTIN ${COMPANY.gstin}`,
  ].filter(Boolean) as string[];

  return (
    <View style={styles.wrap}>
      <View style={[styles.inner, styles.columns]}>
        <View style={styles.brand}>
          <BrandLogo size={170} />
          <AppText color={MUTED} style={styles.blurb}>
            {COMPANY.tagline}. Stainless steel, brass, copper and glassware for every Indian kitchen, delivered to your door.
          </AppText>
        </View>

        <Column title="SHOP">
          {(categories.data ?? []).slice(0, 7).map((c) => (
            <FooterLink
              key={c.code}
              label={c.name}
              href={categoryHref(c) as Href}
            />
          ))}
          <FooterLink label="All categories" href="/categories" />
          <FooterLink label="Brands" href="/brands" />
        </Column>

        <Column title="MY ACCOUNT">
          <FooterLink label="My orders" onPress={() => requireSignIn('Sign in to see your orders', () => router.navigate('/orders'))} />
          <FooterLink label="Wishlist" onPress={() => requireSignIn('Sign in to see your wishlist', () => router.push('/wishlist'))} />
          <FooterLink label="Cart" onPress={() => requireSignIn('Sign in to see your cart', () => router.push('/cart'))} />
          <FooterLink label="Saved addresses" onPress={() => requireSignIn('Sign in to manage your addresses', () => router.push('/addresses'))} />
        </Column>

        <Column title="HELP">
          <FooterLink label="Help & FAQs" href="/help" />
          <FooterLink label="Returns & refunds" href="/returns" />
          <FooterLink label="Shipping & delivery" href="/shipping" />
          <FooterLink label="Terms & privacy" href="/legal" />
          <FooterLink label={`About ${COMPANY.name}`} href="/about" />
          <FooterLink label="Delete your account" href="/delete-account" />
          {contact.map((line) => (
            <AppText key={line} variant="caption" color={MUTED}>
              {line}
            </AppText>
          ))}
        </Column>
      </View>
      <View style={styles.bottomBar}>
        <AppText variant="caption" color={MUTED} style={styles.inner}>
          © {new Date().getFullYear()} {companyLegalName()}. All rights reserved.
        </AppText>
      </View>
    </View>
  );
}

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.column}>
      <AppText variant="overline" color="#FFFFFF">
        {title}
      </AppText>
      {children}
    </View>
  );
}

function FooterLink({ label, href, onPress }: { label: string; href?: Href; onPress?: () => void }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress ?? (() => href && router.push(href))}>
      {({ hovered }) => (
        <AppText color={hovered ? '#FFFFFF' : MUTED} style={hovered && styles.hovered}>
          {label}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: '#1B1414',
    marginTop: Spacing.five,
  },
  inner: {
    width: '100%',
    maxWidth: DESKTOP_CONTENT_MAX,
    alignSelf: 'center',
    paddingHorizontal: Spacing.four,
  },
  columns: {
    flexDirection: 'row',
    gap: Spacing.four,
    paddingVertical: Spacing.six,
  },
  brand: {
    flex: 1.4,
    gap: Spacing.three,
    paddingRight: Spacing.five,
  },
  blurb: {
    maxWidth: 340,
  },
  column: {
    flex: 1,
    gap: Spacing.two + 2,
  },
  hovered: {
    textDecorationLine: 'underline',
  },
  bottomBar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.15)',
    paddingVertical: Spacing.three,
  },
});
