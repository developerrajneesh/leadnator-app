/**
 * Leadnator — shared building blocks for WhatsApp module screens.
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow, spacing } from '../../theme';
import { FeatherIcon } from '../../components/Icons';

type IconCmp = React.ComponentType<{ size?: number; color?: string }>;

/** Data-fetch hook: returns data + loading/error + reload(). */
export function useApi<T>(fn: () => Promise<T>, deps: any[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await fn());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, loading, error, reload, setData };
}

export function WaScreen({
  title,
  subtitle,
  headerRight,
  children,
  onRefresh,
  refreshing,
}: {
  title: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={styles.root}
      showsVerticalScrollIndicator={false}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={!!refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        ) : undefined
      }
      contentContainerStyle={{
        paddingTop: 10,
        paddingBottom: insets.bottom + 100,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{title}</Text>
          {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        </View>
        {headerRight}
      </View>
      {children}
    </ScrollView>
  );
}

export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: any;
}) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return <Text style={styles.sectionLabel}>{children}</Text>;
}

export function Loader() {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.primary} size="large" />
    </View>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <View style={styles.center}>
      <View style={[styles.iconWrap, { backgroundColor: '#FEF2F2' }]}>
        <FeatherIcon name="alert-triangle" size={30} color={colors.danger} />
      </View>
      <Text style={styles.emptyTitle}>Couldn't load</Text>
      <Text style={styles.emptyText}>{message}</Text>
      {onRetry && (
        <Btn title="Try again" onPress={onRetry} style={{ marginTop: 16 }} />
      )}
    </View>
  );
}

export function EmptyState({
  icon = 'inbox',
  title,
  text,
  actionLabel,
  onAction,
}: {
  icon?: string;
  title: string;
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.center}>
      <View style={styles.iconWrap}>
        <FeatherIcon name={icon} size={30} color={colors.primary} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyText}>{text}</Text>
      {actionLabel && onAction && (
        <Btn title={actionLabel} onPress={onAction} style={{ marginTop: 18 }} />
      )}
    </View>
  );
}

export function StatTile({
  icon,
  value,
  label,
  accent = colors.primary,
  bg = colors.primary50,
}: {
  icon: string;
  value: string | number;
  label: string;
  accent?: string;
  bg?: string;
}) {
  return (
    <View style={styles.statTile}>
      <View style={[styles.statChip, { backgroundColor: bg }]}>
        <FeatherIcon name={icon} size={17} color={accent} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export function Badge({
  label,
  fg = colors.primaryDark,
  bg = colors.primary100,
}: {
  label: string;
  fg?: string;
  bg?: string;
}) {
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color: fg }]}>{label}</Text>
    </View>
  );
}

export function Btn({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading,
  disabled,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  icon?: string;
  loading?: boolean;
  disabled?: boolean;
  style?: any;
}) {
  const off = disabled || loading;
  const isPrimary = variant === 'primary';
  const isDanger = variant === 'danger';
  const fg = isPrimary || isDanger ? '#FFFFFF' : colors.primaryDark;
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={off}
      style={[
        styles.btn,
        isPrimary && { backgroundColor: colors.primary },
        variant === 'secondary' && styles.btnSecondary,
        isDanger && { backgroundColor: colors.danger },
        off && { opacity: 0.6 },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={fg} size="small" />
      ) : (
        <View style={styles.btnRow}>
          {icon && <FeatherIcon name={icon} size={16} color={fg} />}
          <Text style={[styles.btnText, { color: fg }]}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

export function IconChip({
  icon,
  accent = colors.primary,
  bg = colors.primary50,
  size = 44,
}: {
  icon: string;
  accent?: string;
  bg?: string;
  size?: number;
}) {
  return (
    <View
      style={[
        styles.iconChip,
        { width: size, height: size, borderRadius: size * 0.3, backgroundColor: bg },
      ]}>
      <FeatherIcon name={icon} size={size * 0.42} color={accent} />
    </View>
  );
}

export function ListRow({
  icon,
  iconComponent: IconComponent,
  accent = colors.primary,
  accentBg = colors.primary50,
  title,
  subtitle,
  right,
  onPress,
}: {
  icon?: string;
  iconComponent?: IconCmp;
  accent?: string;
  accentBg?: string;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  onPress?: () => void;
}) {
  const Wrapper: any = onPress ? TouchableOpacity : View;
  return (
    <Wrapper activeOpacity={0.75} onPress={onPress} style={styles.listRow}>
      {(icon || IconComponent) && (
        <View style={[styles.rowChip, { backgroundColor: accentBg }]}>
          {IconComponent ? (
            <IconComponent size={20} color={accent} />
          ) : (
            <FeatherIcon name={icon as string} size={19} color={accent} />
          )}
        </View>
      )}
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {title}
        </Text>
        {!!subtitle && (
          <Text style={styles.rowSub} numberOfLines={1}>
            {subtitle}
          </Text>
        )}
      </View>
      {right}
    </Wrapper>
  );
}

export const s = spacing;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  title: { fontSize: 24, fontWeight: '800', color: colors.heading, letterSpacing: -0.5 },
  subtitle: { fontSize: 13, color: colors.muted, marginTop: 3, fontWeight: '500' },

  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginHorizontal: spacing.lg,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.soft,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.faint,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    paddingHorizontal: spacing.lg,
    marginTop: 8,
    marginBottom: 10,
  },
  center: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60, paddingHorizontal: spacing.xl },
  iconWrap: {
    width: 84,
    height: 84,
    borderRadius: 26,
    backgroundColor: colors.primary50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: colors.heading },
  emptyText: { fontSize: 13.5, color: colors.muted, textAlign: 'center', marginTop: 6, lineHeight: 20, fontWeight: '500' },

  statTile: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.soft,
  },
  statChip: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  statValue: { fontSize: 22, fontWeight: '800', color: colors.heading, letterSpacing: -0.5 },
  statLabel: { fontSize: 12, color: colors.muted, marginTop: 2, fontWeight: '500' },

  badge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill, alignSelf: 'flex-start' },
  badgeText: { fontSize: 11, fontWeight: '700' },

  btn: {
    height: 46,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  btnSecondary: { backgroundColor: colors.primary50, borderWidth: 1, borderColor: colors.primary100 },
  btnRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btnText: { fontSize: 14.5, fontWeight: '700' },

  iconChip: { alignItems: 'center', justifyContent: 'center' },

  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
  },
  rowChip: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: { fontSize: 14.5, fontWeight: '700', color: colors.heading },
  rowSub: { fontSize: 12.5, color: colors.muted, marginTop: 2, fontWeight: '500' },
});
