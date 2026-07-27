/**
 * Leadnator mobile — Lead Settings (LEADS module).
 * Pipeline stages / statuses, default status, and automation toggles.
 */

import React, { useEffect, useState } from 'react';
import {
  Alert,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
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

const DEFAULT_STAGES = ['New', 'Contacted', 'Qualified', 'Won', 'Lost'];

/** Normalize pipeline stages (strings or {name}/{label}) into a clean string[]. */
function normalizeStages(raw: any): string[] {
  if (!Array.isArray(raw)) return [...DEFAULT_STAGES];
  const out = raw
    .map((it) =>
      typeof it === 'string' ? it : it?.name ?? it?.label ?? it?.key ?? '',
    )
    .map((v: string) => String(v).trim())
    .filter(Boolean);
  return out.length ? out : [...DEFAULT_STAGES];
}

export default function LeadsSettingsScreen() {
  const { data, loading, error, reload } = useApi(() => leadsApi.settings());
  const s = data?.settings ?? {};

  const [stages, setStages] = useState<string[]>(DEFAULT_STAGES);
  const [defaultStatus, setDefaultStatus] = useState<string>('New');
  const [autoAssign, setAutoAssign] = useState(false);
  const [notifyOnNewLead, setNotifyOnNewLead] = useState(true);
  const [preventDuplicatePhone, setPreventDuplicatePhone] = useState(true);
  const [saving, setSaving] = useState(false);

  // Seed local editable state whenever fresh settings arrive.
  useEffect(() => {
    if (!data) return;
    const seeded = normalizeStages(s.pipelineStages);
    setStages(seeded);

    const ds =
      typeof s.defaultStatus === 'string' && s.defaultStatus
        ? s.defaultStatus
        : seeded[0];
    setDefaultStatus(seeded.includes(ds) ? ds : seeded[0]);

    setAutoAssign(!!s.autoAssign);
    setNotifyOnNewLead(s.notifyOnNewLead !== false); // default on
    setPreventDuplicatePhone(s.preventDuplicatePhone !== false); // default on
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  function updateStage(index: number, value: string) {
    setStages((prev) => prev.map((v, i) => (i === index ? value : v)));
  }

  function removeStage(index: number) {
    setStages((prev) => {
      const removed = prev[index];
      const next = prev.filter((_, i) => i !== index);
      if (defaultStatus === removed && next.length) {
        setDefaultStatus(next[0]);
      }
      return next;
    });
  }

  function addStage() {
    setStages((prev) => [...prev, '']);
  }

  async function save() {
    const cleaned = stages.map((v) => v.trim()).filter(Boolean);
    if (!cleaned.length) {
      Alert.alert('Add a stage', 'You need at least one pipeline stage.');
      return;
    }
    const ds = cleaned.includes(defaultStatus) ? defaultStatus : cleaned[0];

    setSaving(true);
    try {
      await leadsApi.saveSettings({
        pipelineStages: cleaned,
        defaultStatus: ds,
        autoAssign,
        notifyOnNewLead,
        preventDuplicatePhone,
      });
      Alert.alert('Saved', 'Your lead settings have been updated.');
    } catch (e) {
      Alert.alert(
        'Save failed',
        e instanceof Error ? e.message : 'Could not save settings.',
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const chipStages = stages.map((v) => v.trim()).filter(Boolean);

  return (
    <WaScreen
      title="Lead Settings"
      subtitle="Statuses, pipeline & automation defaults">
      {/* PIPELINE STAGES */}
      <SectionLabel>Pipeline stages</SectionLabel>
      <Card>
        <Text style={styles.helper}>
          These are the columns leads move through. Reorder or rename them to
          match how your team works.
        </Text>

        {stages.map((name, i) => (
          <View key={`stage-${i}`} style={styles.stageRow}>
            <View style={styles.stageIndex}>
              <Text style={styles.stageIndexText}>{i + 1}</Text>
            </View>
            <TextInput
              value={name}
              onChangeText={(t) => updateStage(i, t)}
              placeholder="Stage name"
              placeholderTextColor={colors.faint}
              style={styles.stageInput}
              returnKeyType="done"
            />
            <TouchableOpacity
              onPress={() => removeStage(i)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.removeBtn}
              activeOpacity={0.7}>
              <FeatherIcon name="x" size={16} color={colors.danger} />
            </TouchableOpacity>
          </View>
        ))}

        <TouchableOpacity
          onPress={addStage}
          activeOpacity={0.8}
          style={styles.addStage}>
          <FeatherIcon name="plus" size={16} color={colors.primaryDark} />
          <Text style={styles.addStageText}>Add stage</Text>
        </TouchableOpacity>
      </Card>

      {/* DEFAULTS */}
      <SectionLabel>Defaults</SectionLabel>
      <Card>
        <Text style={styles.rowLabel}>Default status for new leads</Text>
        <Text style={styles.helper}>
          Newly created leads start in this stage.
        </Text>
        <View style={styles.chipWrap}>
          {chipStages.length === 0 ? (
            <Text style={styles.helper}>Add a stage above first.</Text>
          ) : (
            chipStages.map((name) => {
              const active = name === defaultStatus;
              return (
                <TouchableOpacity
                  key={name}
                  activeOpacity={0.8}
                  onPress={() => setDefaultStatus(name)}>
                  {active ? (
                    <Badge label={name} />
                  ) : (
                    <View style={styles.chipIdle}>
                      <Text style={styles.chipIdleText}>{name}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })
          )}
        </View>

        <View style={styles.divider} />

        <ToggleRow
          label="Auto-assign new leads"
          help="Distribute incoming leads to your team members round-robin."
          value={autoAssign}
          onChange={setAutoAssign}
        />
        <ToggleRow
          label="Notify on new lead"
          help="Send a push notification whenever a new lead comes in."
          value={notifyOnNewLead}
          onChange={setNotifyOnNewLead}
        />
        <ToggleRow
          label="Prevent duplicate phone numbers"
          help="Skip creating a lead if the phone number already exists."
          value={preventDuplicatePhone}
          onChange={setPreventDuplicatePhone}
          last
        />
      </Card>

      <View style={styles.saveWrap}>
        <Btn
          title="Save settings"
          icon="save"
          onPress={save}
          loading={saving}
        />
      </View>
    </WaScreen>
  );
}

function ToggleRow({
  label,
  help,
  value,
  onChange,
  last,
}: {
  label: string;
  help: string;
  value: boolean;
  onChange: (v: boolean) => void;
  last?: boolean;
}) {
  return (
    <View style={[styles.toggleRow, last && { borderBottomWidth: 0 }]}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.helper}>{help}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: '#D1D5DB', true: colors.primaryLight }}
        thumbColor={colors.white}
        ios_backgroundColor="#D1D5DB"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  helper: {
    fontSize: 12.5,
    color: colors.muted,
    lineHeight: 18,
    fontWeight: '500',
    marginTop: 2,
  },
  stageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  stageIndex: {
    width: 26,
    height: 26,
    borderRadius: 9,
    backgroundColor: colors.primary50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageIndexText: { fontSize: 12, fontWeight: '800', color: colors.primaryDark },
  stageInput: {
    flex: 1,
    height: 44,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    paddingHorizontal: 12,
    fontSize: 14.5,
    fontWeight: '600',
    color: colors.heading,
  },
  removeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addStage: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    height: 44,
    marginTop: 14,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.primary100,
    borderStyle: 'dashed',
    backgroundColor: colors.primary50,
  },
  addStageText: { fontSize: 14, fontWeight: '700', color: colors.primaryDark },

  rowLabel: { fontSize: 14.5, fontWeight: '700', color: colors.heading },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  chipIdle: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipIdleText: { fontSize: 12.5, fontWeight: '700', color: colors.muted },

  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 16,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  saveWrap: {
    paddingHorizontal: spacing.lg,
    marginTop: 6,
    ...shadow.soft,
  },
});
