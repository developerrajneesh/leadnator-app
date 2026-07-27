/**
 * Leadnator mobile — Leads › Tags & Lists.
 * Manage the workspace's custom lead tags. Ports the web
 * frontend/src/leads/tags/Tags.jsx data flow:
 *   read  → leadsApi.settings() → res.settings.customTags (string[] | {name,color}[])
 *   write → leadsApi.saveSettings({ customTags })
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

import { colors, radius, shadow, spacing } from '../../theme';
import { FeatherIcon } from '../../components/Icons';
import { leadsApi } from '../../api/leads';
import {
  WaScreen,
  Card,
  SectionLabel,
  Loader,
  ErrorState,
  Badge,
  Btn,
  useApi,
} from '../whatsapp/kit';

/** Rotating pill palette — pleasant, on-brand accents. */
const PILL_COLORS: { fg: string; bg: string }[] = [
  { fg: '#15803D', bg: '#DCFCE7' },
  { fg: '#1D4ED8', bg: '#DBEAFE' },
  { fg: '#B45309', bg: '#FEF3C7' },
  { fg: '#7C3AED', bg: '#EDE9FE' },
  { fg: '#BE185D', bg: '#FCE7F3' },
  { fg: '#0E7490', bg: '#CFFAFE' },
];

/** A tag is either a plain string, or a { name, color } object. */
type Tag = string | { name: string; color?: string };

const labelOf = (t: Tag): string =>
  typeof t === 'string' ? t : String(t?.name ?? '');

export default function LeadsTagsScreen() {
  const { data, loading, error, reload } = useApi(() => leadsApi.settings());

  const initial: Tag[] = (data as any)?.settings?.customTags ?? [];

  const [tags, setTags] = useState<any[]>([]);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);

  // Seed local state from the fetched settings (normalize each entry).
  useEffect(() => {
    const seeded = initial
      .map((t) =>
        typeof t === 'string'
          ? t.trim()
          : t && t.name
          ? { name: String(t.name).trim(), ...(t.color ? { color: t.color } : {}) }
          : null,
      )
      .filter((t) => (typeof t === 'string' ? t.length > 0 : !!t));
    setTags(seeded as any[]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // Dirty check — compare labels against the fetched baseline.
  const dirty = useMemo(() => {
    const a = initial.map(labelOf);
    const b = tags.map(labelOf);
    if (a.length !== b.length) return true;
    return a.some((v, i) => v !== b[i]);
  }, [initial, tags]);

  function addTag() {
    const name = draft.trim();
    if (!name) return;
    const exists = tags.some(
      (t) => labelOf(t).toLowerCase() === name.toLowerCase(),
    );
    if (exists) {
      Alert.alert('Already added', `"${name}" is already in your list.`);
      return;
    }
    setTags((prev) => [...prev, name]);
    setDraft('');
  }

  function removeTag(index: number) {
    setTags((prev) => prev.filter((_, i) => i !== index));
  }

  async function save() {
    setSaving(true);
    try {
      await leadsApi.saveSettings({ customTags: tags });
      Alert.alert('Saved', 'Your tags have been updated.');
      reload();
    } catch (e) {
      Alert.alert(
        'Could not save',
        e instanceof Error ? e.message : 'Please try again.',
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <WaScreen title="Tags & Lists" subtitle="Organise leads with custom tags">
        <Loader />
      </WaScreen>
    );
  }

  if (error) {
    return (
      <WaScreen title="Tags & Lists" subtitle="Organise leads with custom tags">
        <ErrorState message={error} onRetry={reload} />
      </WaScreen>
    );
  }

  return (
    <WaScreen title="Tags & Lists" subtitle="Organise leads with custom tags">
      {/* Add + manage tags */}
      <SectionLabel>Your tags</SectionLabel>
      <Card>
        <View style={styles.addRow}>
          <View style={styles.inputWrap}>
            <FeatherIcon name="tag" size={16} color={colors.faint} />
            <TextInput
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={addTag}
              returnKeyType="done"
              placeholder="e.g. VIP, Follow-up, Cold"
              placeholderTextColor={colors.faint}
              maxLength={40}
              style={styles.input}
            />
          </View>
          <Btn
            title="Add"
            icon="plus"
            onPress={addTag}
            disabled={!draft.trim()}
            style={styles.addBtn}
          />
        </View>

        {tags.length === 0 ? (
          <View style={styles.hint}>
            <FeatherIcon name="tag" size={22} color={colors.faint} />
            <Text style={styles.hintTitle}>No tags yet</Text>
            <Text style={styles.hintText}>
              Add your first tag above to start organising leads.
            </Text>
          </View>
        ) : (
          <View style={styles.pillWrap}>
            {tags.map((t, i) => {
              const label = labelOf(t);
              const preset = PILL_COLORS[i % PILL_COLORS.length];
              const bg =
                typeof t === 'object' && t.color ? withAlpha(t.color) : preset.bg;
              const fg =
                typeof t === 'object' && t.color ? t.color : preset.fg;
              return (
                <View
                  key={`${label}-${i}`}
                  style={[styles.pill, { backgroundColor: bg }]}>
                  <Text style={[styles.pillText, { color: fg }]} numberOfLines={1}>
                    {label}
                  </Text>
                  <TouchableOpacity
                    onPress={() => removeTag(i)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    style={styles.pillClose}
                    accessibilityLabel={`Remove ${label}`}>
                    <FeatherIcon name="x" size={13} color={fg} />
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}
      </Card>

      {/* Save */}
      <View style={styles.saveWrap}>
        <Btn
          title={dirty ? 'Save changes' : 'Saved'}
          icon={dirty ? 'save' : 'check'}
          onPress={save}
          loading={saving}
          disabled={!dirty || saving}
        />
      </View>

      {/* Explainer */}
      <Card style={styles.explainer}>
        <View style={styles.explainRow}>
          <View style={styles.explainChip}>
            <FeatherIcon name="filter" size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.explainTitle}>How tags power your workflow</Text>
            <Text style={styles.explainText}>
              Tags let you segment leads into meaningful groups — VIPs, cold
              prospects, event sign-ups and more. Apply them from any lead, then
              filter your pipeline by tag to focus on the right people.
            </Text>
          </View>
        </View>
        <View style={styles.explainDivider} />
        <View style={styles.explainRow}>
          <View style={styles.explainChip}>
            <FeatherIcon name="send" size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.explainTitle}>Build broadcast audiences</Text>
            <Text style={styles.explainText}>
              When you send a WhatsApp broadcast, pick a tag to instantly target
              everyone in that segment — no manual list-building required.
            </Text>
          </View>
        </View>
        <View style={styles.badgeRow}>
          <Badge label={`${tags.length} tag${tags.length === 1 ? '' : 's'}`} />
        </View>
      </Card>
    </WaScreen>
  );
}

/** Soften a solid hex color into a light pill background. */
function withAlpha(hex: string): string {
  const h = hex.replace('#', '');
  if (h.length !== 6) return colors.primary100;
  return `#${h}22`;
}

const styles = StyleSheet.create({
  addRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 46,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  input: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '600',
    color: colors.heading,
    padding: 0,
  },
  addBtn: { paddingHorizontal: 18 },

  pillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: spacing.md,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 7,
    borderRadius: radius.pill,
    maxWidth: '100%',
  },
  pillText: { fontSize: 13, fontWeight: '700' },
  pillClose: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.06)',
  },

  hint: { alignItems: 'center', paddingVertical: 22, gap: 6 },
  hintTitle: { fontSize: 14.5, fontWeight: '800', color: colors.heading },
  hintText: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    fontWeight: '500',
    lineHeight: 19,
  },

  saveWrap: { paddingHorizontal: spacing.lg, marginBottom: 12, marginTop: 2 },

  explainer: { gap: 4 },
  explainRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  explainChip: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primary50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  explainTitle: { fontSize: 14, fontWeight: '800', color: colors.heading },
  explainText: {
    fontSize: 13,
    color: colors.muted,
    marginTop: 3,
    lineHeight: 19,
    fontWeight: '500',
  },
  explainDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 14,
  },
  badgeRow: { marginTop: 14 },
});
