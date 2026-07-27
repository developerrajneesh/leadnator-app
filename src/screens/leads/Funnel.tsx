/**
 * Leadnator mobile — Leads Funnel (conversion visualization).
 *
 * Ports web frontend/src/leads/funnel/Funnel.jsx to a single mobile screen:
 * builds a live sales funnel from lead data, with a top stat row, a funnel of
 * proportional bars in descending green shades, and a stage breakdown card.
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

const DEFAULT_STAGES = ['New', 'Contacted', 'Qualified', 'Proposal', 'Won'];

// Descending green shades for the funnel bars — richest at the top of the
// funnel, fading as prospects progress. Cycles if there are more stages.
const FUNNEL_SHADES = [
  '#166534',
  '#16A34A',
  '#22C55E',
  '#4ADE80',
  '#86EFAC',
  '#BBF7D0',
];

function shadeFor(index: number): string {
  return FUNNEL_SHADES[Math.min(index, FUNNEL_SHADES.length - 1)];
}

function leadStatus(lead: any): string {
  return lead?.status || lead?.stage || 'New';
}

function leadValue(lead: any): number {
  const v = lead?.value ?? lead?.amount ?? lead?.dealValue ?? lead?.deal_value;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function pct(part: number, whole: number): number {
  return whole > 0 ? Math.round((part / whole) * 100) : 0;
}

export default function LeadsFunnelScreen() {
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
  const stagesRaw = settings?.pipelineStages ?? DEFAULT_STAGES;
  const stages: string[] = (
    Array.isArray(stagesRaw) && stagesRaw.length ? stagesRaw : DEFAULT_STAGES
  )
    .map((s: any) =>
      typeof s === 'string' ? s : s?.name ?? s?.label ?? '',
    )
    .filter(Boolean);

  const refresh = () => {
    reload();
    reloadSettings();
  };

  if (loading) {
    return (
      <WaScreen title="Sales funnel" subtitle="Live conversion across your pipeline">
        <Loader />
      </WaScreen>
    );
  }

  if (error) {
    return (
      <WaScreen title="Sales funnel" subtitle="Live conversion across your pipeline">
        <ErrorState message={error} onRetry={refresh} />
      </WaScreen>
    );
  }

  const total = leads.length;

  if (total === 0) {
    return (
      <WaScreen
        title="Sales funnel"
        subtitle="Live conversion across your pipeline"
        onRefresh={refresh}
        refreshing={loading}>
        <EmptyState
          icon="filter"
          title="No funnel data"
          text="Add leads and move them through your pipeline to see conversion."
        />
      </WaScreen>
    );
  }

  // Count leads per configured stage (case-insensitive match on status).
  const countFor = (stage: string) =>
    leads.filter(l => leadStatus(l).toLowerCase() === stage.toLowerCase())
      .length;

  const stageData = stages.map((name, i) => ({
    name,
    index: i,
    count: countFor(name),
    shade: shadeFor(i),
  }));

  const topCount = stageData[0]?.count || 0;
  const maxCount = Math.max(...stageData.map(s => s.count), 1);

  // Headline metrics.
  const wonStage = stages.find(s => s.toLowerCase() === 'won');
  const wonCount = wonStage ? countFor(wonStage) : 0;
  const conversionRate = pct(wonCount, total);

  const totalValue = leads.reduce((sum, l) => sum + leadValue(l), 0);
  const hasValue = totalValue > 0;
  const avgDeal = hasValue ? Math.round(totalValue / total) : 0;

  const fmt = (n: number) => n.toLocaleString();

  return (
    <WaScreen
      title="Sales funnel"
      subtitle="Live conversion across your pipeline"
      onRefresh={refresh}
      refreshing={loading}>
      {/* Headline stats */}
      <View style={styles.grid}>
        <View style={styles.gridRow}>
          <StatTile
            icon="users"
            label="Total leads"
            value={total}
            accent={colors.primary}
            bg={colors.primary50}
          />
          <View style={{ width: 12 }} />
          <StatTile
            icon="trending-up"
            label="Conversion rate"
            value={`${conversionRate}%`}
            accent={colors.info}
            bg="#EAF2FE"
          />
        </View>
        <View style={{ height: 12 }} />
        <View style={styles.gridRow}>
          <StatTile
            icon="award"
            label="Won"
            value={wonCount}
            accent={colors.primaryDark}
            bg={colors.primary100}
          />
          <View style={{ width: 12 }} />
          <StatTile
            icon="dollar-sign"
            label="Avg. deal value"
            value={hasValue ? `$${fmt(avgDeal)}` : '—'}
            accent={colors.warning}
            bg="#FEF6E7"
          />
        </View>
      </View>

      {/* Funnel visualization */}
      <SectionLabel>Funnel</SectionLabel>
      <Card>
        <Text style={styles.funnelIntro}>
          Each bar is sized to its share of the {stages[0]} stage. Watch where
          prospects drop off between steps.
        </Text>
        {stageData.map((s, i) => {
          const prev = stageData[i - 1];
          // Width proportional to the first (widest) stage; keep a floor so
          // small-but-nonzero stages stay legible.
          const ratio = maxCount > 0 ? s.count / maxCount : 0;
          const widthPct = Math.max(18, Math.round(ratio * 100));
          const fromPrev = prev ? pct(s.count, prev.count) : null;
          const fromTop = topCount > 0 ? pct(s.count, topCount) : 0;
          const drop =
            prev && prev.count > 0
              ? Math.round(((prev.count - s.count) / prev.count) * 100)
              : 0;

          return (
            <View key={s.name} style={styles.funnelRow}>
              {i > 0 && drop > 0 && (
                <View style={styles.dropRow}>
                  <FeatherIcon
                    name="trending-down"
                    size={12}
                    color={colors.faint}
                  />
                  <Text style={styles.dropText}>{drop}% drop-off</Text>
                </View>
              )}
              <View style={styles.barWrap}>
                <View
                  style={[
                    styles.bar,
                    { width: `${widthPct}%`, backgroundColor: s.shade },
                  ]}>
                  <Text style={styles.barName} numberOfLines={1}>
                    {s.name}
                  </Text>
                  <Text style={styles.barCount}>{s.count}</Text>
                </View>
              </View>
              <View style={styles.barMeta}>
                <Text style={styles.barMetaText}>
                  {fromTop}% of top
                </Text>
                {fromPrev != null && (
                  <Text style={styles.barMetaText}>
                    {fromPrev}% from {prev!.name}
                  </Text>
                )}
              </View>
            </View>
          );
        })}
      </Card>

      {/* Stage breakdown */}
      <SectionLabel>Stage breakdown</SectionLabel>
      <Card>
        {stageData.map((s, i) => {
          const share = pct(s.count, total);
          return (
            <View
              key={s.name}
              style={[
                styles.breakRow,
                i === stageData.length - 1 && { marginBottom: 0 },
              ]}>
              <View style={styles.breakHead}>
                <View style={styles.breakNameWrap}>
                  <View
                    style={[styles.dot, { backgroundColor: s.shade }]}
                  />
                  <Text style={styles.breakName}>{s.name}</Text>
                </View>
                <Text style={styles.breakCount}>
                  {s.count}
                  <Text style={styles.breakPct}>  ·  {share}%</Text>
                </Text>
              </View>
              <View style={styles.track}>
                <View
                  style={[
                    styles.fill,
                    { width: `${share}%`, backgroundColor: s.shade },
                  ]}
                />
              </View>
            </View>
          );
        })}
      </Card>

      {/* Value / context note */}
      <Card style={styles.noteCard}>
        <View style={styles.noteIcon}>
          <FeatherIcon name="info" size={16} color={colors.primary} />
        </View>
        <Text style={styles.noteText}>
          Based on all {total} lead{total === 1 ? '' : 's'} in your pipeline.
          {hasValue
            ? ` Total open value is $${fmt(totalValue)} across every stage.`
            : ' Add a deal value to your leads to track pipeline revenue.'}
        </Text>
      </Card>

      {/* Won badge footer */}
      <View style={styles.footer}>
        <Badge
          label={`${wonCount} won of ${total}`}
          fg={colors.primaryDark}
          bg={colors.primary100}
        />
      </View>
    </WaScreen>
  );
}

const styles = StyleSheet.create({
  grid: { paddingHorizontal: spacing.lg, marginBottom: 4 },
  gridRow: { flexDirection: 'row' },

  funnelIntro: {
    fontSize: 12.5,
    color: colors.muted,
    fontWeight: '500',
    lineHeight: 18,
    marginBottom: 16,
  },

  funnelRow: { marginBottom: 14 },
  dropRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginBottom: 6,
  },
  dropText: { fontSize: 11, fontWeight: '600', color: colors.faint },

  barWrap: { alignItems: 'center' },
  bar: {
    minHeight: 46,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...shadow.soft,
  },
  barName: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
    flexShrink: 1,
    marginRight: 10,
  },
  barCount: { color: colors.white, fontSize: 18, fontWeight: '800' },
  barMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginTop: 6,
  },
  barMetaText: { fontSize: 11, fontWeight: '600', color: colors.muted },

  breakRow: { marginBottom: 14 },
  breakHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 7,
  },
  breakNameWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  breakName: { fontSize: 13.5, fontWeight: '700', color: colors.body },
  breakCount: { fontSize: 13.5, fontWeight: '800', color: colors.heading },
  breakPct: { fontSize: 12, fontWeight: '600', color: colors.faint },
  track: {
    height: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.bg,
    overflow: 'hidden',
  },
  fill: { height: 7, borderRadius: radius.pill, minWidth: 3 },

  noteCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: colors.primary50,
    borderColor: colors.primary100,
  },
  noteIcon: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteText: {
    flex: 1,
    fontSize: 12.5,
    color: colors.body,
    fontWeight: '500',
    lineHeight: 18,
  },

  footer: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    marginTop: 2,
  },
});
