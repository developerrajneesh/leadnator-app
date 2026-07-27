/**
 * Leadnator — Home dashboard.
 */

import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow, spacing } from '../theme';
import {
  BellIcon,
  CalendarIcon,
  ChatIcon,
  ChevronRight,
  LeadsIcon,
  PlusIcon,
  SearchIcon,
  StatsIcon,
  TrendUpIcon,
} from '../components/Icons';

type Accent = { fg: string; bg: string };
const ACCENTS: Record<string, Accent> = {
  green: { fg: '#16A34A', bg: '#ECFDF5' },
  blue: { fg: '#3B82F6', bg: '#EFF6FF' },
  amber: { fg: '#F59E0B', bg: '#FFFBEB' },
  violet: { fg: '#7C3AED', bg: '#F5F3FF' },
};

type IconCmp = React.ComponentType<{ size?: number; color?: string }>;

const STATS: {
  key: string;
  value: string;
  label: string;
  trend: string;
  accent: keyof typeof ACCENTS;
  icon: IconCmp;
}[] = [
  { key: 's1', value: '86', label: 'New Leads', trend: '+12%', accent: 'green', icon: LeadsIcon },
  { key: 's2', value: '214', label: 'Messages', trend: '+9%', accent: 'blue', icon: ChatIcon },
  { key: 's3', value: '12', label: 'Appointments', trend: 'Today', accent: 'amber', icon: CalendarIcon },
  { key: 's4', value: '27%', label: 'Conversion', trend: '+3.4%', accent: 'violet', icon: StatsIcon },
];

const ACTIONS: { key: string; label: string; accent: keyof typeof ACCENTS; icon: IconCmp }[] = [
  { key: 'a1', label: 'Add Lead', accent: 'green', icon: PlusIcon },
  { key: 'a2', label: 'Message', accent: 'blue', icon: ChatIcon },
  { key: 'a3', label: 'Schedule', accent: 'amber', icon: CalendarIcon },
  { key: 'a4', label: 'Reports', accent: 'violet', icon: StatsIcon },
];

type LeadStatus = 'Hot' | 'New' | 'Follow-up';
const LEADS: {
  key: string;
  name: string;
  source: string;
  time: string;
  status: LeadStatus;
  avatarColor: string;
}[] = [
  { key: 'l1', name: 'Aarav Sharma', source: 'WhatsApp', time: '5m ago', status: 'Hot', avatarColor: '#16A34A' },
  { key: 'l2', name: 'Priya Menon', source: 'Website', time: '22m ago', status: 'New', avatarColor: '#3B82F6' },
  { key: 'l3', name: 'Rohan Gupta', source: 'Referral', time: '1h ago', status: 'Follow-up', avatarColor: '#F59E0B' },
  { key: 'l4', name: 'Ananya Iyer', source: 'Instagram', time: '3h ago', status: 'New', avatarColor: '#7C3AED' },
];

const STATUS_STYLE: Record<LeadStatus, { fg: string; bg: string }> = {
  Hot: { fg: '#DC2626', bg: '#FEF2F2' },
  New: { fg: '#16A34A', bg: '#ECFDF5' },
  'Follow-up': { fg: '#B45309', bg: '#FFFBEB' },
};

const HERO_BARS = [0.42, 0.6, 0.5, 0.78, 0.66, 0.9, 0.72];

function initials(name: string) {
  return name
    .split(' ')
    .map(n => n[0])
    .slice(0, 2)
    .join('');
}

function StatCard({ item }: { item: (typeof STATS)[number] }) {
  const accent = ACCENTS[item.accent];
  const Icon = item.icon;
  return (
    <View style={styles.statCard}>
      <View style={[styles.chip, { backgroundColor: accent.bg }]}>
        <Icon size={18} color={accent.fg} />
      </View>
      <Text style={styles.statValue}>{item.value}</Text>
      <View style={styles.statBottom}>
        <Text style={styles.statLabel}>{item.label}</Text>
        <View style={styles.trendPill}>
          <TrendUpIcon size={8} color={colors.primary} />
          <Text style={styles.trendText}>{item.trend}</Text>
        </View>
      </View>
    </View>
  );
}

function LeadRow({ item }: { item: (typeof LEADS)[number] }) {
  const badge = STATUS_STYLE[item.status];
  return (
    <TouchableOpacity activeOpacity={0.7} style={styles.leadRow}>
      <View style={[styles.avatarSm, { backgroundColor: item.avatarColor }]}>
        <Text style={styles.avatarSmText}>{initials(item.name)}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.leadName}>{item.name}</Text>
        <Text style={styles.leadMeta}>
          {item.source} · {item.time}
        </Text>
      </View>
      <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
        <Text style={[styles.statusText, { color: badge.fg }]}>{item.status}</Text>
      </View>
      <ChevronRight size={18} color={colors.faint} />
    </TouchableOpacity>
  );
}

function HomeScreen() {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={{
        paddingTop: 10,
        paddingBottom: insets.bottom + 96,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
      showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.hello}>Good morning 👋</Text>
          <Text style={styles.headline}>Welcome back to Leadnator</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity activeOpacity={0.7} style={styles.iconBtn}>
            <SearchIcon size={20} color={colors.body} />
          </TouchableOpacity>
          <TouchableOpacity activeOpacity={0.7} style={styles.iconBtn}>
            <BellIcon size={20} color={colors.body} />
            <View style={styles.badgeDot} />
          </TouchableOpacity>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>LN</Text>
          </View>
        </View>
      </View>

      {/* Hero card */}
      <View style={styles.hero}>
        <View style={styles.heroBlobA} />
        <View style={styles.heroBlobB} />
        <Text style={styles.heroLabel}>Total Leads · This month</Text>
        <Text style={styles.heroValue}>1,248</Text>
        <View style={styles.heroTrendRow}>
          <TrendUpIcon size={10} color="#FFFFFF" />
          <Text style={styles.heroTrendText}>+18.2% vs last month</Text>
        </View>

        <View style={styles.heroBars}>
          {HERO_BARS.map((h, i) => (
            <View
              key={i}
              style={[
                styles.heroBar,
                { height: 46 * h, opacity: i === HERO_BARS.length - 2 ? 1 : 0.55 },
              ]}
            />
          ))}
        </View>

        <View style={styles.heroFooter}>
          <View style={styles.heroFooterItem}>
            <Text style={styles.heroFooterValue}>342</Text>
            <Text style={styles.heroFooterLabel}>Active</Text>
          </View>
          <View style={styles.heroDivider} />
          <View style={styles.heroFooterItem}>
            <Text style={styles.heroFooterValue}>128</Text>
            <Text style={styles.heroFooterLabel}>Won</Text>
          </View>
          <View style={styles.heroDivider} />
          <View style={styles.heroFooterItem}>
            <Text style={styles.heroFooterValue}>₹2.4L</Text>
            <Text style={styles.heroFooterLabel}>Revenue</Text>
          </View>
        </View>
      </View>

      {/* Stats grid */}
      <View style={styles.statsGrid}>
        {STATS.map(s => (
          <StatCard key={s.key} item={s} />
        ))}
      </View>

      {/* Quick actions */}
      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.actionsRow}>
        {ACTIONS.map(a => {
          const accent = ACCENTS[a.accent];
          const Icon = a.icon;
          return (
            <TouchableOpacity key={a.key} activeOpacity={0.75} style={styles.action}>
              <View style={[styles.actionChip, { backgroundColor: accent.bg }]}>
                <Icon size={22} color={accent.fg} />
              </View>
              <Text style={styles.actionLabel}>{a.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Recent leads */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent Leads</Text>
        <TouchableOpacity activeOpacity={0.7} style={styles.seeAll}>
          <Text style={styles.seeAllText}>See all</Text>
          <ChevronRight size={16} color={colors.primary} />
        </TouchableOpacity>
      </View>
      <View style={styles.leadCard}>
        {LEADS.map((l, i) => (
          <View key={l.key}>
            <LeadRow item={l} />
            {i < LEADS.length - 1 && <View style={styles.leadDivider} />}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  hello: {
    fontSize: 13,
    color: colors.muted,
    fontWeight: '500',
  },
  headline: {
    fontSize: 20,
    color: colors.heading,
    fontWeight: '800',
    marginTop: 2,
    letterSpacing: -0.3,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badgeDot: {
    position: 'absolute',
    top: 10,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.danger,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  avatarText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 0.5,
  },

  hero: {
    marginHorizontal: spacing.lg,
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    padding: spacing.lg,
    overflow: 'hidden',
    ...shadow.green,
  },
  heroBlobA: {
    position: 'absolute',
    top: -50,
    right: -30,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: '#FFFFFF',
    opacity: 0.1,
  },
  heroBlobB: {
    position: 'absolute',
    bottom: -60,
    right: 40,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#FFFFFF',
    opacity: 0.08,
  },
  heroLabel: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
    fontWeight: '600',
  },
  heroValue: {
    color: '#FFFFFF',
    fontSize: 40,
    fontWeight: '800',
    marginTop: 4,
    letterSpacing: -1,
  },
  heroTrendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  heroTrendText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '600',
    marginLeft: 5,
  },
  heroBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 46,
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  heroBar: {
    flex: 1,
    marginRight: 6,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.18)',
  },
  heroFooterItem: {
    flex: 1,
    alignItems: 'center',
  },
  heroFooterValue: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  heroFooterLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 2,
  },
  heroDivider: {
    width: 1,
    height: 26,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },

  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginTop: spacing.lg,
  },
  statCard: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.soft,
  },
  chip: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.heading,
    letterSpacing: -0.5,
  },
  statBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  statLabel: {
    fontSize: 12.5,
    color: colors.muted,
    fontWeight: '500',
  },
  trendPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary50,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  trendText: {
    fontSize: 10.5,
    color: colors.primaryDark,
    fontWeight: '700',
    marginLeft: 3,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.heading,
    paddingHorizontal: spacing.lg,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
    letterSpacing: -0.3,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.lg,
  },
  seeAll: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  seeAllText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 13,
  },

  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
  },
  action: {
    alignItems: 'center',
    width: '23%',
  },
  actionChip: {
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  actionLabel: {
    fontSize: 12,
    color: colors.body,
    fontWeight: '600',
  },

  leadCard: {
    marginHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.soft,
  },
  leadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
  },
  avatarSm: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarSmText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  leadName: {
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.heading,
  },
  leadMeta: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
    fontWeight: '500',
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
    marginRight: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  leadDivider: {
    height: 1,
    backgroundColor: colors.border,
  },
});

export default HomeScreen;
