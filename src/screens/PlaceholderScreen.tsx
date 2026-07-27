/**
 * Leadnator — placeholder for tabs that are not built yet.
 * Keeps the tab bar fully functional with a premium empty state.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow, spacing } from '../theme';

type IconCmp = React.ComponentType<{ size?: number; color?: string }>;

function PlaceholderScreen({
  title,
  subtitle,
  icon: Icon,
}: {
  title: string;
  subtitle: string;
  icon: IconCmp;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.root,
        {
          paddingBottom: insets.bottom + 72,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}>
      <View style={styles.center}>
        <View style={styles.iconWrap}>
          <Icon size={40} color={colors.primary} />
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>Coming soon</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  iconWrap: {
    width: 96,
    height: 96,
    borderRadius: 28,
    backgroundColor: colors.primary50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    ...shadow.soft,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.heading,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 21,
    fontWeight: '500',
  },
  badge: {
    marginTop: spacing.lg,
    backgroundColor: colors.primary100,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  badgeText: {
    color: colors.primaryDark,
    fontWeight: '700',
    fontSize: 12.5,
  },
});

export default PlaceholderScreen;
