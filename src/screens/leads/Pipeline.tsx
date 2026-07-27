/**
 * Leadnator mobile — Leads Pipeline (mobile Kanban board).
 *
 * A horizontally-scrolling board with one column per pipeline stage. There is
 * no drag & drop on mobile — each card has a "move" menu that lists the other
 * stages and updates the lead's status via the API.
 */

import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow, spacing } from '../../theme';
import { FeatherIcon } from '../../components/Icons';
import { leadsApi } from '../../api/leads';
import { Loader, ErrorState, EmptyState, Badge, Btn, useApi } from '../whatsapp/kit';

const FALLBACK_STAGES = ['New', 'Contacted', 'Qualified', 'Proposal', 'Won', 'Lost'];

// Stable accent palette for stages that don't carry their own colour.
const ACCENTS = [
  colors.info,
  colors.warning,
  colors.primary,
  '#8B5CF6',
  colors.primaryDark,
  colors.danger,
  '#0EA5E9',
  '#EC4899',
];

const COLUMN_WIDTH = 300;

type Stage = {
  name: string;
  color: string;
  value: string; // what we write to lead.status when moving here
  tokens: string[]; // lowercased identifiers a lead's status may match
};

/** Semi-transparent tint of a hex colour, for subtle column backgrounds. */
function tint(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const full =
    h.length === 3
      ? h
          .split('')
          .map(c => c + c)
          .join('')
      : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some(n => Number.isNaN(n))) return `rgba(100,116,139,${alpha})`;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function slug(s: string): string {
  return s.toLowerCase().trim().replace(/\s+/g, '_');
}

/** Turn raw settings stages (strings or objects) into a normalized list. */
function normalizeStages(raw: any): Stage[] {
  const list =
    Array.isArray(raw) && raw.length ? raw : FALLBACK_STAGES;
  return list
    .map((s: any, i: number): Stage | null => {
      const name =
        typeof s === 'string'
          ? s
          : String(s?.name ?? s?.label ?? s?.key ?? s?.id ?? '').trim();
      if (!name) return null;
      const color =
        (typeof s === 'object' && s?.color) || ACCENTS[i % ACCENTS.length];
      const id = typeof s === 'object' ? s?.id ?? s?.key : undefined;
      const value = String(id ?? name);
      const tokens = Array.from(
        new Set(
          [name, id, (s as any)?.label, (s as any)?.key, slug(name), value]
            .filter(Boolean)
            .map((t: any) => String(t).toLowerCase()),
        ),
      );
      return { name, color, value, tokens };
    })
    .filter((s): s is Stage => s !== null);
}

function leadName(l: any): string {
  return (
    l?.name ||
    l?.fullName ||
    [l?.firstName, l?.lastName].filter(Boolean).join(' ') ||
    l?.email ||
    l?.phone ||
    'Unnamed lead'
  );
}

function leadStatus(l: any): string {
  return String(l?.status ?? l?.stage ?? '').toLowerCase();
}

function leadId(l: any): string {
  return l?.id ?? l?._id ?? '';
}

function money(v: any): string {
  const n = Number(v || 0);
  return '₹' + n.toLocaleString('en-IN');
}

export default function LeadsPipelineScreen() {
  const insets = useSafeAreaInsets();

  const {
    data: leadsData,
    loading: leadsLoading,
    error: leadsError,
    reload: reloadLeads,
  } = useApi(() => leadsApi.list());
  const {
    data: settingsData,
    loading: settingsLoading,
    error: settingsError,
    reload: reloadSettings,
  } = useApi(() => leadsApi.settings());

  const [moving, setMoving] = useState<any | null>(null); // the lead being moved
  const [busy, setBusy] = useState(false);

  const leads: any[] = Array.isArray(leadsData)
    ? leadsData
    : (leadsData as any)?.leads ?? (leadsData as any)?.items ?? [];

  const settings = (settingsData as any)?.settings ?? settingsData;
  const stages = useMemo(
    () => normalizeStages(settings?.pipelineStages),
    [settings],
  );

  // Group leads into their matching stage (case-insensitive against tokens).
  const byStage = useMemo(() => {
    const map: Record<number, any[]> = {};
    stages.forEach((_, i) => (map[i] = []));
    leads.forEach(l => {
      const st = leadStatus(l);
      let idx = stages.findIndex(s => s.tokens.includes(st));
      if (idx === -1) idx = 0; // unmatched leads live in the first stage
      if (map[idx]) map[idx].push(l);
    });
    return map;
  }, [leads, stages]);

  const loading = leadsLoading || settingsLoading;
  const error = leadsError || settingsError;

  const reload = () => {
    reloadLeads();
    reloadSettings();
  };

  async function moveTo(target: Stage) {
    if (!moving) return;
    const id = leadId(moving);
    if (!id) {
      Alert.alert('Cannot move', 'This lead is missing an identifier.');
      return;
    }
    setBusy(true);
    try {
      await leadsApi.update(id, { status: target.value });
      setMoving(null);
      reloadLeads();
    } catch (e) {
      Alert.alert(
        'Move failed',
        e instanceof Error ? e.message : 'Could not move this lead.',
      );
    } finally {
      setBusy(false);
    }
  }

  const header = (
    <View style={styles.header}>
      <Text style={styles.title}>Pipeline</Text>
      <Text style={styles.subtitle}>
        {leads.length} {leads.length === 1 ? 'lead' : 'leads'} across{' '}
        {stages.length} {stages.length === 1 ? 'stage' : 'stages'}
      </Text>
    </View>
  );

  const root = {
    flex: 1,
    backgroundColor: colors.bg,
    paddingTop: 10,
    paddingBottom: insets.bottom + 90,
    paddingLeft: insets.left,
    paddingRight: insets.right,
  } as const;

  if (loading) {
    return (
      <View style={root}>
        {header}
        <Loader />
      </View>
    );
  }

  if (error) {
    return (
      <View style={root}>
        {header}
        <ErrorState message={error} onRetry={reload} />
      </View>
    );
  }

  if (leads.length === 0) {
    return (
      <View style={root}>
        {header}
        <EmptyState
          icon="layers"
          title="Pipeline is empty"
          text="Add leads and organise them into stages to track deals."
        />
      </View>
    );
  }

  return (
    <View style={root}>
      {header}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.board}>
        {stages.map((stage, i) => {
          const stageLeads = byStage[i] || [];
          const stageValue = stageLeads.reduce(
            (sum, l) => sum + Number(l?.value || 0),
            0,
          );
          return (
            <View key={`${stage.value}-${i}`} style={styles.column}>
              {/* Column header with a subtle accent */}
              <View
                style={[
                  styles.colHead,
                  {
                    backgroundColor: tint(stage.color, 0.1),
                    borderLeftColor: stage.color,
                  },
                ]}>
                <View style={styles.colHeadTop}>
                  <Text style={styles.colTitle} numberOfLines={1}>
                    {stage.name}
                  </Text>
                  <View
                    style={[
                      styles.countPill,
                      { backgroundColor: stage.color },
                    ]}>
                    <Text style={styles.countText}>{stageLeads.length}</Text>
                  </View>
                </View>
                {stageValue > 0 && (
                  <Text style={styles.colValue}>{money(stageValue)}</Text>
                )}
              </View>

              {/* Cards */}
              <ScrollView
                style={styles.colBody}
                showsVerticalScrollIndicator={false}
                nestedScrollEnabled>
                {stageLeads.length === 0 ? (
                  <View style={styles.emptyCol}>
                    <FeatherIcon
                      name="inbox"
                      size={18}
                      color={colors.faint}
                    />
                    <Text style={styles.emptyColText}>No leads</Text>
                  </View>
                ) : (
                  stageLeads.map((l, li) => (
                    <KanbanCard
                      key={leadId(l) || li}
                      lead={l}
                      accent={stage.color}
                      onMove={() => setMoving(l)}
                    />
                  ))
                )}
              </ScrollView>
            </View>
          );
        })}
      </ScrollView>

      {/* Move menu */}
      <Modal
        visible={!!moving}
        transparent
        animationType="fade"
        onRequestClose={() => setMoving(null)}>
        <TouchableOpacity
          activeOpacity={1}
          style={styles.backdrop}
          onPress={() => !busy && setMoving(null)}>
          <TouchableOpacity activeOpacity={1} style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Move lead</Text>
            {!!moving && (
              <Text style={styles.sheetSub} numberOfLines={1}>
                {leadName(moving)}
              </Text>
            )}

            <View style={{ marginTop: 6 }}>
              {stages
                .filter(s => !moving || !s.tokens.includes(leadStatus(moving)))
                .map((s, i) => (
                  <TouchableOpacity
                    key={`${s.value}-${i}`}
                    activeOpacity={0.75}
                    disabled={busy}
                    style={styles.stageOption}
                    onPress={() => moveTo(s)}>
                    <View
                      style={[styles.dot, { backgroundColor: s.color }]}
                    />
                    <Text style={styles.stageOptionText}>{s.name}</Text>
                    <FeatherIcon
                      name="arrow-right"
                      size={16}
                      color={colors.faint}
                    />
                  </TouchableOpacity>
                ))}
            </View>

            <Btn
              title="Cancel"
              variant="secondary"
              onPress={() => setMoving(null)}
              disabled={busy}
              style={{ marginTop: 14 }}
            />
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

function KanbanCard({
  lead,
  accent,
  onMove,
}: {
  lead: any;
  accent: string;
  onMove: () => void;
}) {
  const name = leadName(lead);
  const sub = lead?.phone || lead?.source || lead?.email || '';
  const value = Number(lead?.value || 0);
  const tag = lead?.source || (lead?.tags && lead.tags[0]);

  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {String(name).charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardName} numberOfLines={1}>
            {name}
          </Text>
          {!!sub && (
            <Text style={styles.cardSub} numberOfLines={1}>
              {sub}
            </Text>
          )}
        </View>
        <TouchableOpacity
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          onPress={onMove}
          style={styles.moveBtn}>
          <FeatherIcon name="more-vertical" size={18} color={colors.faint} />
        </TouchableOpacity>
      </View>

      {(value > 0 || !!tag) && (
        <View style={styles.cardFoot}>
          {tag ? <Badge label={String(tag)} /> : <View />}
          {value > 0 && (
            <Text style={[styles.cardValue, { color: accent }]}>
              {money(value)}
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.heading,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    color: colors.muted,
    marginTop: 3,
    fontWeight: '500',
  },

  board: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: 14,
  },

  column: {
    width: COLUMN_WIDTH,
    backgroundColor: '#F0F3F6',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  colHead: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderLeftWidth: 4,
  },
  colHeadTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  colTitle: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '800',
    color: colors.heading,
    letterSpacing: -0.2,
  },
  countPill: {
    minWidth: 24,
    height: 22,
    borderRadius: radius.pill,
    paddingHorizontal: 7,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  countText: { color: colors.white, fontSize: 12, fontWeight: '800' },
  colValue: {
    fontSize: 12,
    color: colors.muted,
    fontWeight: '600',
    marginTop: 4,
  },

  colBody: {
    maxHeight: 460,
    padding: 10,
  },

  emptyCol: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 34,
    gap: 6,
  },
  emptyColText: {
    fontSize: 12.5,
    color: colors.faint,
    fontWeight: '600',
  },

  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.soft,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: colors.primary50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  cardName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.heading,
  },
  cardSub: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
    fontWeight: '500',
  },
  moveBtn: {
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  cardValue: {
    fontSize: 13,
    fontWeight: '800',
  },

  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: 12,
    paddingBottom: 28,
    ...shadow.card,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
    marginBottom: 14,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.heading,
  },
  sheetSub: {
    fontSize: 13,
    color: colors.muted,
    marginTop: 2,
    fontWeight: '500',
  },
  stageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    marginTop: 8,
  },
  dot: { width: 12, height: 12, borderRadius: 6 },
  stageOptionText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: colors.heading,
  },
});
