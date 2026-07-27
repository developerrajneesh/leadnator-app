/**
 * Leadnator — Leads › Sources
 * Breakdown of leads by acquisition source.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, shadow, spacing } from '../../theme';
import { FeatherIcon } from '../../components/Icons';
import { leadsApi } from '../../api/leads';
import {
  WaScreen,
  Card,
  SectionLabel,
  Loader,
  ErrorState,
  EmptyState,
  StatTile,
  Badge,
  useApi,
} from '../whatsapp/kit';

type SourceMeta = { icon: string; color: string; bg: string };

/** Map a raw source name to a Feather icon + brand-ish colour. */
function metaForSource(name: string): SourceMeta {
  const key = name.trim().toLowerCase();
  if (key.includes('whatsapp') || key.includes('wa')) {
    return { icon: 'message-circle', color: '#16A34A', bg: '#ECFDF5' };
  }
  if (key.includes('website') || key.includes('web') || key.includes('site')) {
    return { icon: 'globe', color: '#3B82F6', bg: '#EFF6FF' };
  }
  if (key.includes('instagram') || key.includes('insta') || key === 'ig') {
    return { icon: 'instagram', color: '#DB2777', bg: '#FDF2F8' };
  }
  if (key.includes('facebook') || key.includes('meta') || key === 'fb') {
    return { icon: 'target', color: '#2563EB', bg: '#EFF6FF' };
  }
  if (key.includes('referral') || key.includes('refer')) {
    return { icon: 'users', color: '#7C3AED', bg: '#F5F3FF' };
  }
  if (key.includes('manual') || key.includes('import') || key.includes('hand')) {
    return { icon: 'edit', color: '#64748B', bg: '#F1F5F9' };
  }
  return { icon: 'tag', color: '#0EA5E9', bg: '#F0F9FF' };
}

type SourceRow = {
  name: string;
  count: number;
  meta: SourceMeta;
  pct: number;
};

export default function LeadsSourcesScreen() {
  const { data, loading, error, reload } = useApi(() => leadsApi.list());

  const leads: any[] = Array.isArray(data)
    ? data
    : Array.isArray((data as any)?.leads)
    ? (data as any).leads
    : Array.isArray((data as any)?.data)
    ? (data as any).data
    : Array.isArray((data as any)?.items)
    ? (data as any).items
    : [];

  const total = leads.length;

  const counts = new Map<string, number>();
  for (const lead of leads) {
    const raw = (lead?.source ?? '').toString().trim();
    const name = raw.length ? raw : 'Unknown';
    counts.set(name, (counts.get(name) || 0) + 1);
  }

  const rows: SourceRow[] = Array.from(counts.entries())
    .map(([name, count]) => ({
      name,
      count,
      meta: metaForSource(name),
      pct: total ? Math.round((count / total) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const topRow = rows[0];
  const maxCount = topRow ? topRow.count : 0;

  if (loading && !data) {
    return (
      <WaScreen title="Sources" subtitle="Where your leads come from">
        <Loader />
      </WaScreen>
    );
  }

  if (error) {
    return (
      <WaScreen title="Sources" subtitle="Where your leads come from">
        <ErrorState message={error} onRetry={reload} />
      </WaScreen>
    );
  }

  return (
    <WaScreen
      title="Sources"
      subtitle="Where your leads come from"
      onRefresh={reload}
      refreshing={loading}>
      {rows.length === 0 ? (
        <EmptyState
          icon="filter"
          title="No sources yet"
          text="Once you add leads, their sources will be summarised here."
        />
      ) : (
        <>
          <View style={styles.statRow}>
            <StatTile icon="users" value={total} label="Total leads" />
            <StatTile
              icon="award"
              value={topRow ? topRow.name : '—'}
              label="Top source"
              accent={colors.warning}
              bg="#FEF9EC"
            />
            <StatTile
              icon="filter"
              value={rows.length}
              label={rows.length === 1 ? 'Source' : 'Sources'}
              accent={colors.info}
              bg="#EFF6FF"
            />
          </View>

          <SectionLabel>Breakdown</SectionLabel>
          <Card>
            {rows.map((row, i) => {
              const isTop = i === 0 && row.count > 0;
              const barPct = maxCount ? (row.count / maxCount) * 100 : 0;
              return (
                <View
                  key={row.name}
                  style={[
                    styles.sourceRow,
                    i < rows.length - 1 && styles.rowDivider,
                  ]}>
                  <View style={styles.sourceHead}>
                    <View
                      style={[styles.dot, { backgroundColor: row.meta.bg }]}>
                      <FeatherIcon
                        name={row.meta.icon}
                        size={16}
                        color={row.meta.color}
                      />
                    </View>
                    <View style={styles.sourceName}>
                      <View style={styles.nameRow}>
                        <Text style={styles.sourceLabel} numberOfLines={1}>
                          {row.name}
                        </Text>
                        {isTop && (
                          <View style={styles.bestTag}>
                            <Badge
                              label="Best performing"
                              fg={colors.primaryDark}
                              bg={colors.primary100}
                            />
                          </View>
                        )}
                      </View>
                      <Text style={styles.sourceMeta}>
                        {row.count} {row.count === 1 ? 'lead' : 'leads'} ·{' '}
                        {row.pct}% of total
                      </Text>
                    </View>
                    <Text style={styles.countValue}>{row.count}</Text>
                  </View>

                  <View style={styles.track}>
                    <View
                      style={[
                        styles.fill,
                        {
                          width: `${Math.max(barPct, 4)}%`,
                          backgroundColor: isTop
                            ? colors.primary
                            : colors.primaryLight,
                        },
                      ]}
                    />
                  </View>
                </View>
              );
            })}
          </Card>

          <SectionLabel>Legend</SectionLabel>
          <Card>
            <View style={styles.legendGrid}>
              {rows.map(row => (
                <View key={row.name} style={styles.legendItem}>
                  <View
                    style={[
                      styles.legendDot,
                      { backgroundColor: row.meta.color },
                    ]}
                  />
                  <Text style={styles.legendText} numberOfLines={1}>
                    {row.name}
                  </Text>
                  <Text style={styles.legendPct}>{row.pct}%</Text>
                </View>
              ))}
            </View>
          </Card>
        </>
      )}
    </WaScreen>
  );
}

const styles = StyleSheet.create({
  statRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: spacing.lg,
    marginBottom: 4,
  },

  sourceRow: {
    paddingVertical: 12,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sourceHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  dot: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceName: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sourceLabel: {
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.heading,
    flexShrink: 1,
  },
  bestTag: { flexShrink: 0 },
  sourceMeta: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
    fontWeight: '500',
  },
  countValue: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.heading,
    letterSpacing: -0.3,
  },

  track: {
    height: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.primary50,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.pill,
  },

  legendGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    width: '50%',
    paddingRight: 8,
  },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: colors.body,
  },
  legendPct: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.muted,
  },

  _shadow: { ...shadow.soft },
});
