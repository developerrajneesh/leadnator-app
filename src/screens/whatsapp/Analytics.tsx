/**
 * Leadnator mobile — WhatsApp Analytics & Reports.
 * Delivery quality, messaging volume over time, and a sent → replied funnel.
 * Charts are hand-built from Views (no chart library).
 */

import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radius, shadow, spacing } from '../../theme';
import { FeatherIcon } from '../../components/Icons';
import { waApi } from '../../api/whatsapp';
import {
  WaScreen,
  Card,
  SectionLabel,
  Loader,
  ErrorState,
  StatTile,
  useApi,
} from './kit';

/** Coerce anything into a non-negative integer, falling back to 0. */
function num(v: any): number {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : 0;
}

/** Pull the first defined value across a list of candidate keys. */
function pick(obj: any, keys: string[]): any {
  if (!obj || typeof obj !== 'object') return undefined;
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null) return obj[k];
  }
  return undefined;
}

/** Compact large numbers (1,860 → "1,860", 12500 → "12.5k"). */
function fmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 10_000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return n.toLocaleString('en-US');
}

const RANGES = [7, 30, 90];

type Point = { label: string; value: number };

/**
 * Normalize whatever the API hands back into a flat, defensive shape.
 * Tolerates: statusTotals map, flat totals, nested `data`, and multiple
 * series field names.
 */
function normalize(data: any) {
  const root = data?.data && typeof data.data === 'object' ? data.data : data || {};
  const status =
    root.statusTotals || root.totals || root.statuses || root.byStatus || root || {};

  const sent = num(pick(status, ['sent', 'messagesSent', 'totalSent'])) || num(root.outbound);
  const delivered = num(pick(status, ['delivered', 'messagesDelivered']));
  const read = num(pick(status, ['read', 'messagesRead', 'seen']));
  const failed = num(pick(status, ['failed', 'error', 'undelivered']));
  const replied =
    num(pick(status, ['replied', 'replies', 'responses', 'received'])) || num(root.inbound);

  // ---- Time series (array of {date,count} | {label,value} | {d,inbound,outbound}) ----
  const rawSeries: any[] =
    (Array.isArray(root.perDay) && root.perDay) ||
    (Array.isArray(root.series) && root.series) ||
    (Array.isArray(root.timeline) && root.timeline) ||
    (Array.isArray(root.trend) && root.trend) ||
    [];

  const series: Point[] = rawSeries.map((row: any) => {
    const rawLabel = pick(row, ['date', 'label', 'd', 'day', 'ts']);
    const label = rawLabel != null ? String(rawLabel) : '';
    // Prefer an explicit total; otherwise sum inbound+outbound; otherwise count/value.
    let value = pick(row, ['value', 'count', 'total']);
    if (value == null) {
      const ib = pick(row, ['inbound']);
      const ob = pick(row, ['outbound']);
      if (ib != null || ob != null) value = num(ib) + num(ob);
    }
    return { label, value: num(value) };
  });

  return { sent, delivered, read, failed, replied, series };
}

/** Trim a "YYYY-MM-DD" style label down to "MM/DD" for the x-axis. */
function shortLabel(label: string): string {
  const m = /(\d{4})-(\d{2})-(\d{2})/.exec(label);
  if (m) return `${m[2]}/${m[3]}`;
  return label.length > 5 ? label.slice(-5) : label;
}

export default function WaAnalyticsScreen() {
  const [days, setDays] = useState(30);
  const { data, loading, error, reload } = useApi<any>(
    () => waApi.analytics(days),
    [days],
  );

  const rangeChips = (
    <View style={styles.chipRow}>
      {RANGES.map(d => {
        const active = d === days;
        return (
          <TouchableOpacity
            key={d}
            activeOpacity={0.8}
            onPress={() => setDays(d)}
            style={[styles.chip, active && styles.chipActive]}>
            <Text style={[styles.chipText, active && styles.chipTextActive]}>
              {d}d
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  if (loading && !data) {
    return (
      <WaScreen
        title="Analytics"
        subtitle="WhatsApp performance & delivery"
        headerRight={rangeChips}>
        <Loader />
      </WaScreen>
    );
  }

  if (error && !data) {
    return (
      <WaScreen
        title="Analytics"
        subtitle="WhatsApp performance & delivery"
        headerRight={rangeChips}>
        <ErrorState message={error} onRetry={reload} />
      </WaScreen>
    );
  }

  const { sent, delivered, read, failed, replied, series } = normalize(data);
  const deliveryRate = sent > 0 ? Math.round((delivered / sent) * 100) : 0;
  const hasAnyData = sent + delivered + read + replied + failed > 0;

  const TILES: {
    icon: string;
    value: string;
    label: string;
    accent: string;
    bg: string;
  }[] = [
    { icon: 'send', value: fmt(sent), label: 'Sent', accent: colors.primary, bg: colors.primary50 },
    { icon: 'check-circle', value: fmt(delivered), label: 'Delivered', accent: colors.info, bg: '#EFF6FF' },
    { icon: 'eye', value: fmt(read), label: 'Read', accent: colors.warning, bg: '#FFFBEB' },
    { icon: 'message-circle', value: fmt(replied), label: 'Replied', accent: '#7C3AED', bg: '#F5F3FF' },
    { icon: 'alert-triangle', value: fmt(failed), label: 'Failed', accent: colors.danger, bg: '#FEF2F2' },
    { icon: 'trending-up', value: `${deliveryRate}%`, label: 'Delivery rate', accent: colors.primaryDark, bg: colors.primary100 },
  ];

  // ---- Bar-chart series prep: keep it readable on small screens ----
  const cleanSeries = series.filter(p => Number.isFinite(p.value));
  const maxVal = cleanSeries.reduce((m, p) => Math.max(m, p.value), 0);
  const hasSeries = cleanSeries.length > 1 && maxVal > 0;

  // Funnel stages (each width relative to Sent).
  const funnel: { label: string; value: number; color: string }[] = [
    { label: 'Sent', value: sent, color: '#166534' },
    { label: 'Delivered', value: delivered, color: '#15803D' },
    { label: 'Read', value: read, color: colors.primary },
    { label: 'Replied', value: replied, color: colors.primaryLight },
  ];
  const funnelBase = Math.max(sent, delivered, read, replied, 1);

  return (
    <WaScreen
      title="Analytics"
      subtitle="WhatsApp performance & delivery"
      headerRight={rangeChips}
      onRefresh={reload}
      refreshing={loading}>
      {!hasAnyData && (
        <Card style={styles.noteCard}>
          <FeatherIcon name="bar-chart-2" size={16} color={colors.primary} />
          <Text style={styles.noteText}>
            No WhatsApp activity in the last {days} days yet. Metrics will fill in
            as you send and receive messages.
          </Text>
        </Card>
      )}

      {/* Key metrics */}
      <SectionLabel>Overview · last {days} days</SectionLabel>
      <View style={styles.gridWrap}>
        {[0, 2, 4].map(row => (
          <View style={styles.gridRow} key={row}>
            {TILES.slice(row, row + 2).map(t => (
              <StatTile
                key={t.label}
                icon={t.icon}
                value={t.value}
                label={t.label}
                accent={t.accent}
                bg={t.bg}
              />
            ))}
          </View>
        ))}
      </View>

      {/* Messages over time */}
      <SectionLabel>Messages over time</SectionLabel>
      <Card>
        {hasSeries ? (
          <>
            <View style={styles.chart}>
              {cleanSeries.map((p, i) => {
                const h = Math.max(3, Math.round((p.value / maxVal) * CHART_H));
                return (
                  <View key={i} style={styles.barCol}>
                    <View style={[styles.bar, { height: h }]} />
                  </View>
                );
              })}
            </View>
            <View style={styles.axisRow}>
              {cleanSeries.map((p, i) => {
                // Sparse labels: first, last, and a couple in between.
                const step = Math.max(1, Math.ceil(cleanSeries.length / 4));
                const show = i === 0 || i === cleanSeries.length - 1 || i % step === 0;
                return (
                  <View key={i} style={styles.axisCol}>
                    {show ? (
                      <Text style={styles.axisText} numberOfLines={1}>
                        {shortLabel(p.label)}
                      </Text>
                    ) : null}
                  </View>
                );
              })}
            </View>
            <Text style={styles.chartHint}>
              Peak {fmt(maxVal)} messages/day · {cleanSeries.length} days shown
            </Text>
          </>
        ) : (
          <View style={styles.emptyPlot}>
            <FeatherIcon name="activity" size={22} color={colors.faint} />
            <Text style={styles.emptyPlotText}>Not enough data yet</Text>
          </View>
        )}
      </Card>

      {/* Delivery funnel */}
      <SectionLabel>Delivery funnel</SectionLabel>
      <Card>
        {funnel.map((stage, i) => {
          const w = Math.max(2, Math.round((stage.value / funnelBase) * 100));
          const pctOfSent = sent > 0 ? Math.round((stage.value / sent) * 100) : 0;
          return (
            <View
              key={stage.label}
              style={[styles.funnelRow, i === funnel.length - 1 && { marginBottom: 0 }]}>
              <View style={styles.funnelHead}>
                <Text style={styles.funnelLabel}>{stage.label}</Text>
                <Text style={styles.funnelValue}>
                  {fmt(stage.value)}
                  <Text style={styles.funnelPct}>  {pctOfSent}%</Text>
                </Text>
              </View>
              <View style={styles.funnelTrack}>
                <View
                  style={[
                    styles.funnelFill,
                    { width: `${w}%`, backgroundColor: stage.color },
                  ]}
                />
              </View>
            </View>
          );
        })}
        <Text style={styles.chartHint}>
          Share of sent messages that reach each stage.
        </Text>
      </Card>
    </WaScreen>
  );
}

const CHART_H = 120;

const styles = StyleSheet.create({
  // Day-range chips (header right)
  chipRow: { flexDirection: 'row', gap: 6 },
  chip: {
    paddingHorizontal: 12,
    height: 32,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    ...shadow.soft,
  },
  chipText: { fontSize: 13, fontWeight: '700', color: colors.muted },
  chipTextActive: { color: colors.white },

  // Empty / info note
  noteCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: colors.primary50,
    borderColor: colors.primary100,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    color: colors.body,
    lineHeight: 19,
    fontWeight: '500',
  },

  // Stat grid
  gridWrap: { paddingHorizontal: spacing.lg, marginBottom: 12, gap: 12 },
  gridRow: { flexDirection: 'row', gap: 12 },

  // Bar chart
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: CHART_H,
    gap: 2,
  },
  barCol: { flex: 1, alignItems: 'stretch', justifyContent: 'flex-end' },
  bar: {
    backgroundColor: colors.primary,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    minWidth: 2,
  },
  axisRow: { flexDirection: 'row', marginTop: 6, gap: 2 },
  axisCol: { flex: 1, alignItems: 'center' },
  axisText: { fontSize: 9.5, color: colors.faint, fontWeight: '600' },
  chartHint: {
    fontSize: 11.5,
    color: colors.faint,
    marginTop: 10,
    fontWeight: '500',
  },

  emptyPlot: { alignItems: 'center', justifyContent: 'center', paddingVertical: 28, gap: 8 },
  emptyPlotText: { fontSize: 13, color: colors.muted, fontWeight: '600' },

  // Funnel
  funnelRow: { marginBottom: 14 },
  funnelHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 6,
  },
  funnelLabel: { fontSize: 13.5, fontWeight: '700', color: colors.heading },
  funnelValue: { fontSize: 13.5, fontWeight: '800', color: colors.heading },
  funnelPct: { fontSize: 12, fontWeight: '700', color: colors.muted },
  funnelTrack: {
    height: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.bg,
    overflow: 'hidden',
  },
  funnelFill: { height: '100%', borderRadius: radius.pill },
});
