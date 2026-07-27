/**
 * Leadnator mobile — Leads Overview (module dashboard).
 */

import React from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { colors, radius, shadow, spacing } from '../../theme';
import { FeatherIcon } from '../../components/Icons';
import { leadsApi } from '../../api/leads';
import {
  WaScreen,
  Card,
  SectionLabel,
  Loader,
  ErrorState,
  StatTile,
  Badge,
  ListRow,
  useApi,
} from '../whatsapp/kit';

const DEFAULT_STATUSES = ['New', 'Contacted', 'Qualified', 'Won', 'Lost'];

// Palette used to colour status bars / badges in a stable, repeatable order.
const STATUS_COLORS: Record<string, { fg: string; bg: string }> = {
  new: { fg: colors.info, bg: '#EAF2FE' },
  contacted: { fg: colors.warning, bg: '#FEF6E7' },
  qualified: { fg: colors.primary, bg: colors.primary100 },
  won: { fg: colors.primaryDark, bg: colors.primary100 },
  lost: { fg: colors.danger, bg: '#FEECEC' },
};

function statusStyle(status: string) {
  return (
    STATUS_COLORS[status.toLowerCase()] || {
      fg: colors.muted,
      bg: '#EEF1F4',
    }
  );
}

function leadName(lead: any): string {
  return (
    lead?.name ||
    lead?.fullName ||
    [lead?.firstName, lead?.lastName].filter(Boolean).join(' ') ||
    lead?.email ||
    lead?.phone ||
    'Unnamed lead'
  );
}

function leadStatus(lead: any): string {
  return lead?.status || lead?.stage || 'New';
}

function leadCreatedAt(lead: any): number | null {
  const raw = lead?.createdAt || lead?.created_at || lead?.createdOn;
  if (!raw) return null;
  const t = Date.parse(raw);
  return Number.isNaN(t) ? null : t;
}

export default function LeadsOverviewScreen() {
  const {
    data: leadsData,
    loading,
    error,
    reload,
  } = useApi(() => leadsApi.list());
  const { data: settingsData, reload: reloadSettings } = useApi(() =>
    leadsApi.settings(),
  );

  const leads: any[] = Array.isArray(leadsData)
    ? leadsData
    : (leadsData as any)?.leads ?? (leadsData as any)?.items ?? [];

  const settings = (settingsData as any)?.settings ?? settingsData;
  const statusesRaw =
    settings?.pipelineStages ?? settings?.statuses ?? DEFAULT_STATUSES;
  const statuses: string[] = (
    Array.isArray(statusesRaw) && statusesRaw.length
      ? statusesRaw
      : DEFAULT_STATUSES
  ).map((s: any) => (typeof s === 'string' ? s : s?.name ?? s?.label ?? '')).filter(Boolean);

  const total = leads.length;

  // Per-status counts (case-insensitive match against configured statuses).
  const counts: Record<string, number> = {};
  statuses.forEach(s => {
    counts[s] = 0;
  });
  leads.forEach(l => {
    const st = leadStatus(l);
    const match = statuses.find(s => s.toLowerCase() === st.toLowerCase());
    const key = match || st;
    counts[key] = (counts[key] || 0) + 1;
  });

  // New this week (created in last 7 days).
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const newThisWeek = leads.filter(l => {
    const t = leadCreatedAt(l);
    return t != null && t >= weekAgo;
  }).length;

  const countFor = (name: string) => {
    const match = statuses.find(s => s.toLowerCase() === name.toLowerCase());
    return match ? counts[match] || 0 : 0;
  };

  const refresh = () => {
    reload();
    reloadSettings();
  };

  const recent = [...leads]
    .sort((a, b) => (leadCreatedAt(b) ?? 0) - (leadCreatedAt(a) ?? 0))
    .slice(0, 5);

  const hint = () =>
    Alert.alert('Coming up', 'Open this from the Leads menu to continue.');

  if (loading) {
    return (
      <WaScreen title="Leads" subtitle="Your CRM at a glance">
        <Loader />
      </WaScreen>
    );
  }

  if (error) {
    return (
      <WaScreen title="Leads" subtitle="Your CRM at a glance">
        <ErrorState message={error} onRetry={reload} />
      </WaScreen>
    );
  }

  const statTiles = [
    { icon: 'users', label: 'Total', value: total, accent: colors.primary, bg: colors.primary50 },
    { icon: 'user-plus', label: 'New', value: countFor('New'), accent: colors.info, bg: '#EAF2FE' },
    { icon: 'check-circle', label: 'Qualified', value: countFor('Qualified'), accent: colors.warning, bg: '#FEF6E7' },
    { icon: 'award', label: 'Won', value: countFor('Won'), accent: colors.primaryDark, bg: colors.primary100 },
  ];

  return (
    <WaScreen
      title="Leads"
      subtitle="Your CRM at a glance"
      onRefresh={refresh}
      refreshing={loading}>
      {/* Green hero */}
      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <View style={styles.heroIcon}>
            <FeatherIcon name="users" size={20} color={colors.white} />
          </View>
          <View style={styles.heroPill}>
            <FeatherIcon name="trending-up" size={13} color={colors.white} />
            <Text style={styles.heroPillText}>
              +{newThisWeek} this week
            </Text>
          </View>
        </View>
        <Text style={styles.heroValue}>{total}</Text>
        <Text style={styles.heroLabel}>Total leads captured</Text>
        <Text style={styles.heroTrend}>
          {newThisWeek > 0
            ? `${newThisWeek} new prospect${newThisWeek === 1 ? '' : 's'} joined your pipeline in the last 7 days.`
            : 'Import or add leads to start growing your pipeline.'}
        </Text>
      </View>

      {/* Stat grid */}
      <View style={styles.grid}>
        <View style={styles.gridRow}>
          <StatTile {...statTiles[0]} />
          <View style={{ width: 12 }} />
          <StatTile {...statTiles[1]} />
        </View>
        <View style={{ height: 12 }} />
        <View style={styles.gridRow}>
          <StatTile {...statTiles[2]} />
          <View style={{ width: 12 }} />
          <StatTile {...statTiles[3]} />
        </View>
      </View>

      {/* Lead status breakdown */}
      <SectionLabel>Lead status</SectionLabel>
      <Card>
        {statuses.map((st, i) => {
          const c = counts[st] || 0;
          const pct = total > 0 ? Math.round((c / total) * 100) : 0;
          const sc = statusStyle(st);
          return (
            <View
              key={st}
              style={[styles.statusRow, i === statuses.length - 1 && { marginBottom: 0 }]}>
              <View style={styles.statusHead}>
                <Text style={styles.statusName}>{st}</Text>
                <Text style={styles.statusCount}>
                  {c}
                  <Text style={styles.statusPct}>  ·  {pct}%</Text>
                </Text>
              </View>
              <View style={styles.track}>
                <View
                  style={[
                    styles.fill,
                    { width: `${pct}%`, backgroundColor: sc.fg },
                  ]}
                />
              </View>
            </View>
          );
        })}
      </Card>

      {/* Recent leads */}
      <SectionLabel>Recent leads</SectionLabel>
      <Card>
        {recent.length === 0 ? (
          <View style={styles.emptyInline}>
            <View style={styles.emptyChip}>
              <FeatherIcon name="inbox" size={22} color={colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>No leads yet</Text>
            <Text style={styles.emptyText}>
              New prospects will appear here as soon as they come in from forms,
              imports or manual entry.
            </Text>
          </View>
        ) : (
          recent.map((l, i) => {
            const st = leadStatus(l);
            const sc = statusStyle(st);
            const source = l?.source || 'Direct';
            return (
              <View key={l?._id || l?.id || i}>
                {i > 0 && <View style={styles.divider} />}
                <ListRow
                  icon="user"
                  title={leadName(l)}
                  subtitle={`${source} · ${st}`}
                  right={<Badge label={st} fg={sc.fg} bg={sc.bg} />}
                  onPress={() => Alert.alert('Lead', leadName(l))}
                />
              </View>
            );
          })
        )}
      </Card>

      {/* Quick actions */}
      <SectionLabel>Quick actions</SectionLabel>
      <Card>
        <ListRow
          icon="plus-circle"
          title="Add lead"
          subtitle="Create a new prospect manually"
          right={<FeatherIcon name="chevron-right" size={18} color={colors.faint} />}
          onPress={hint}
        />
        <View style={styles.divider} />
        <ListRow
          icon="upload"
          accent={colors.info}
          accentBg="#EAF2FE"
          title="Import CSV"
          subtitle="Bulk-upload contacts with column mapping"
          right={<FeatherIcon name="chevron-right" size={18} color={colors.faint} />}
          onPress={hint}
        />
        <View style={styles.divider} />
        <ListRow
          icon="layers"
          accent={colors.warning}
          accentBg="#FEF6E7"
          title="Pipeline"
          subtitle="Manage deals across stages"
          right={<FeatherIcon name="chevron-right" size={18} color={colors.faint} />}
          onPress={hint}
        />
        <View style={styles.divider} />
        <ListRow
          icon="zap"
          accent={colors.primaryDark}
          accentBg={colors.primary100}
          title="Automation"
          subtitle="Auto-tag, assign and follow up"
          right={<FeatherIcon name="chevron-right" size={18} color={colors.faint} />}
          onPress={hint}
        />
      </Card>
    </WaScreen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginHorizontal: spacing.lg,
    marginBottom: 14,
    ...shadow.green,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  heroIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  heroPillText: { color: colors.white, fontSize: 12, fontWeight: '700' },
  heroValue: {
    color: colors.white,
    fontSize: 46,
    fontWeight: '800',
    letterSpacing: -1.5,
    lineHeight: 50,
  },
  heroLabel: {
    color: 'rgba(255,255,255,0.92)',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 2,
  },
  heroTrend: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 12.5,
    fontWeight: '500',
    marginTop: 10,
    lineHeight: 18,
  },

  grid: { paddingHorizontal: spacing.lg, marginBottom: 4 },
  gridRow: { flexDirection: 'row' },

  statusRow: { marginBottom: 14 },
  statusHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 7,
  },
  statusName: { fontSize: 13.5, fontWeight: '700', color: colors.body },
  statusCount: { fontSize: 13.5, fontWeight: '800', color: colors.heading },
  statusPct: { fontSize: 12, fontWeight: '600', color: colors.faint },
  track: {
    height: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.bg,
    overflow: 'hidden',
  },
  fill: { height: 7, borderRadius: radius.pill, minWidth: 3 },

  divider: { height: 1, backgroundColor: colors.border },

  emptyInline: { alignItems: 'center', paddingVertical: 18, paddingHorizontal: 8 },
  emptyChip: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: colors.primary50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: { fontSize: 15.5, fontWeight: '800', color: colors.heading },
  emptyText: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 5,
    lineHeight: 19,
    fontWeight: '500',
  },
});
