import { Fragment, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Icon, Icons } from '@/components/ui/icon';
import { AppText } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { goToAllCategories, useGoToAncestor } from '@/lib/category-nav';
import type { Category } from '@/services/types';

type CategoryBreadcrumbProps = {
  /** The categories above the current one, top level first. */
  ancestors: Category[];
  /** The category on screen (not a link). */
  current: string;
};

/**
 * Where the shopper is — "Categories › Cookware › Frying Pans" — with every
 * step above a link back to it. Scrolls sideways when the path is long and
 * keeps the current step in view.
 */
export function CategoryBreadcrumb({ ancestors, current }: CategoryBreadcrumbProps) {
  const theme = useTheme();
  const goTo = useGoToAncestor();
  const scroller = useRef<ScrollView>(null);

  return (
    <View style={[styles.bar, { backgroundColor: theme.background, borderBottomColor: theme.border }]}>
      <ScrollView
        ref={scroller}
        horizontal
        showsHorizontalScrollIndicator={false}
        // the current step sits at the end: keep it on screen
        onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: false })}
        contentContainerStyle={styles.row}
        accessibilityRole="toolbar"
        accessibilityLabel="Category path">
        <Crumb label="Categories" icon onPress={goToAllCategories} />
        {ancestors.map((category) => (
          <Fragment key={category.code}>
            <Separator />
            <Crumb label={category.name} onPress={() => goTo(category)} />
          </Fragment>
        ))}
        <Separator />
        <View style={[styles.current, { backgroundColor: theme.primarySoft }]}>
          <AppText variant="captionStrong" color="primary" numberOfLines={1} accessibilityRole="text" accessibilityState={{ selected: true }}>
            {current}
          </AppText>
        </View>
      </ScrollView>
    </View>
  );
}

function Crumb({ label, icon, onPress }: { label: string; icon?: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Go to ${label}`}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed, hovered }) => [styles.crumb, (pressed || hovered) && { backgroundColor: theme.surfaceMuted }]}>
      {icon && <Icon name={Icons.categories} color={theme.textSecondary} size={13} />}
      <AppText variant="captionStrong" color="textSecondary" numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );
}

function Separator() {
  const theme = useTheme();
  return <Icon name={Icons.chevronRight} color={theme.textMuted} size={10} weight="bold" />;
}

const styles = StyleSheet.create({
  bar: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  row: {
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: Spacing.two - 2,
  },
  crumb: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Spacing.two,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  current: {
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    marginLeft: 2,
  },
});
