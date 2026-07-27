/**
 * Leadnator mobile — Leads Automation.
 * Lists lead-automation flows that fire on lead events (new lead, status
 * change, assignment) and send Email / WhatsApp using the owner's own creds.
 * Flows are managed here (create, activate/pause, test, logs, delete); the
 * multi-step builder lives on the web app. A flow = { id, name, nodes, edges,
 * status } where status is 'draft' | 'active' | 'paused'.
 */

import React, { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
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
  EmptyState,
  StatTile,
  Badge,
  Btn,
  useApi,
} from '../whatsapp/kit';

type FlowStatus = 'draft' | 'active' | 'paused';

/** Normalize an unknown status into one of the three known states. */
function statusOf(flow: any): FlowStatus {
  const s = String(flow?.status ?? '').toLowerCase();
  if (s === 'active') return 'active';
  if (s === 'paused') return 'paused';
  return 'draft';
}

/** Badge colors per status: active→green, paused→amber, draft→gray. */
function statusBadge(status: FlowStatus): { label: string; fg: string; bg: string } {
  if (status === 'active') {
    return { label: 'Active', fg: colors.primaryDark, bg: colors.primary100 };
  }
  if (status === 'paused') {
    return { label: 'Paused', fg: '#B45309', bg: '#FEF3C7' };
  }
  return { label: 'Draft', fg: colors.muted, bg: colors.border };
}

/** Best-effort human string from a test / log payload. */
function stringifyResult(r: any): string {
  if (r == null) return 'No response.';
  if (typeof r === 'string') return r;
  if (typeof r.message === 'string' && r.message) return r.message;

  const steps: any[] = Array.isArray(r.steps) ? r.steps : [];
  if (steps.length) {
    const lines = steps
      .map((s, i) => {
        const mark = s?.ok === false ? '✗' : '✓';
        const label = s?.nodeTitle || s?.nodeType || `Step ${i + 1}`;
        const msg = s?.message ? ` — ${s.message}` : '';
        return `${mark} ${label}${msg}`;
      })
      .join('\n');
    const head =
      r.ok === false
        ? 'Test finished with errors:\n\n'
        : 'Test run complete:\n\n';
    return head + lines;
  }

  if (r.ok === true) return 'Test run complete. No steps executed.';
  if (r.ok === false) return 'Test run failed. No steps executed.';
  return 'Test run complete.';
}

export default function LeadsAutomationScreen() {
  const { data, loading, error, reload } = useApi<any>(() => leadsApi.flows());

  const flows: any[] = Array.isArray(data) ? data : data?.flows ?? [];

  const [busyId, setBusyId] = useState<string | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [logsId, setLogsId] = useState<string | null>(null);

  // ---- Create modal state ----
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');

  // ---- Logs modal state ----
  const [logsFlow, setLogsFlow] = useState<any | null>(null);
  const [logsLines, setLogsLines] = useState<string[]>([]);

  const openCreate = () => {
    setName('');
    setShowCreate(true);
  };

  const stats = useMemo(() => {
    let active = 0;
    let draft = 0;
    for (const f of flows) {
      const s = statusOf(f);
      if (s === 'active') active += 1;
      else if (s === 'draft') draft += 1;
    }
    return { active, total: flows.length, draft };
  }, [flows]);

  async function toggleFlow(flow: any, next: boolean) {
    const id = String(flow.id ?? flow._id ?? '');
    if (!id) return;
    setBusyId(id);
    try {
      await leadsApi.updateFlow(id, {
        ...flow,
        status: next ? 'active' : 'paused',
      });
      await reload();
    } catch (e) {
      Alert.alert(
        'Could not update',
        e instanceof Error ? e.message : 'Please try again.',
      );
      await reload();
    } finally {
      setBusyId(null);
    }
  }

  async function runTest(flow: any) {
    const id = String(flow.id ?? flow._id ?? '');
    if (!id) return;
    setTestingId(id);
    try {
      const r = await leadsApi.testFlow(id);
      Alert.alert(`Test — ${flow.name || 'Flow'}`, stringifyResult(r));
      await reload();
    } catch (e) {
      Alert.alert(
        'Test failed',
        e instanceof Error ? e.message : 'Could not run this flow.',
      );
    } finally {
      setTestingId(null);
    }
  }

  async function openLogs(flow: any) {
    const id = String(flow.id ?? flow._id ?? '');
    if (!id) return;
    setLogsId(id);
    setLogsFlow(flow);
    setLogsLines([]);
    try {
      const r = await leadsApi.flowLogs(id);
      const runs: any[] = Array.isArray(r)
        ? r
        : r?.runLog ?? r?.logs ?? r?.runs ?? [];
      const lines: string[] = (Array.isArray(runs) ? runs : [])
        .slice(0, 20)
        .map((run: any) => {
          if (typeof run === 'string') return run;
          const when = run?.ts || run?.at || run?.time || run?.createdAt;
          const stamp = when ? new Date(when).toLocaleString() : '';
          const who =
            run?.leadName ||
            run?.leadEmail ||
            run?.leadPhone ||
            run?.trigger ||
            'Run';
          const okSteps = Array.isArray(run?.steps)
            ? run.steps.filter((s: any) => s?.ok !== false).length
            : null;
          const totalSteps = Array.isArray(run?.steps) ? run.steps.length : null;
          const stepPart =
            totalSteps != null ? ` · ${okSteps}/${totalSteps} steps` : '';
          return `${stamp ? stamp + ' · ' : ''}${who}${stepPart}`;
        });
      setLogsLines(lines);
    } catch (e) {
      setLogsLines([
        e instanceof Error ? e.message : 'Could not load run history.',
      ]);
    } finally {
      setLogsId(null);
    }
  }

  function confirmDelete(flow: any) {
    const id = String(flow.id ?? flow._id ?? '');
    if (!id) return;
    Alert.alert(
      'Delete automation',
      `"${flow.name || 'This automation'}" will stop firing immediately. This can't be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setBusyId(id);
            try {
              await leadsApi.removeFlow(id);
              await reload();
            } catch (e) {
              Alert.alert(
                'Could not delete',
                e instanceof Error ? e.message : 'Please try again.',
              );
            } finally {
              setBusyId(null);
            }
          },
        },
      ],
    );
  }

  async function submitCreate() {
    const nm = name.trim();
    if (!nm) {
      Alert.alert('Name required', 'Give this automation a short name.');
      return;
    }
    setSaving(true);
    try {
      await leadsApi.createFlow({
        name: nm,
        nodes: [],
        edges: [],
        status: 'draft',
      });
      setShowCreate(false);
      await reload();
    } catch (e) {
      Alert.alert(
        'Could not create',
        e instanceof Error ? e.message : 'Please try again.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <WaScreen
      title="Automation"
      subtitle="Trigger follow-ups, assignments and status changes on new leads"
      onRefresh={reload}
      refreshing={loading}
      headerRight={<Btn title="New" icon="plus" onPress={openCreate} />}>
      {loading && !data ? (
        <Loader />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : flows.length === 0 ? (
        <EmptyState
          icon="zap"
          title="No automations"
          text="Automate follow-ups, assignments and status changes when leads come in."
          actionLabel="New automation"
          onAction={openCreate}
        />
      ) : (
        <>
          {/* Stats */}
          <View style={styles.statsRow}>
            <StatTile icon="zap" value={stats.active} label="Active" />
            <StatTile
              icon="layers"
              value={stats.total}
              label="Total"
              accent="#7C3AED"
              bg="#F5F3FF"
            />
            <StatTile
              icon="edit-3"
              value={stats.draft}
              label="Draft"
              accent={colors.muted}
              bg="#F1F5F9"
            />
          </View>

          <SectionLabel>Flows</SectionLabel>

          {flows.map((flow, i) => {
            const id = String(flow.id ?? flow._id ?? i);
            const status = statusOf(flow);
            const badge = statusBadge(status);
            const stepCount = Array.isArray(flow?.nodes)
              ? flow.nodes.length
              : 0;
            const on = status === 'active';
            const busy = busyId === id;
            return (
              <Card key={id} style={styles.flowCard}>
                <View style={styles.flowTop}>
                  <View style={styles.flowIcon}>
                    <FeatherIcon name="zap" size={18} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.flowName} numberOfLines={1}>
                      {flow.name || 'Untitled automation'}
                    </Text>
                    <View style={styles.metaRow}>
                      <Badge label={badge.label} fg={badge.fg} bg={badge.bg} />
                      <Text style={styles.stepsText}>
                        {stepCount} {stepCount === 1 ? 'step' : 'steps'}
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    disabled={busy}
                    onPress={() => confirmDelete(flow)}
                    style={styles.deleteBtn}>
                    <FeatherIcon
                      name="trash-2"
                      size={17}
                      color={colors.danger}
                    />
                  </TouchableOpacity>
                </View>

                <View style={styles.flowActions}>
                  <Btn
                    title="Test"
                    icon="play"
                    variant="secondary"
                    loading={testingId === id}
                    onPress={() => runTest(flow)}
                    style={styles.actionBtn}
                  />
                  <Btn
                    title="Logs"
                    icon="list"
                    variant="secondary"
                    loading={logsId === id}
                    onPress={() => openLogs(flow)}
                    style={styles.actionBtn}
                  />
                  <View style={styles.switchWrap}>
                    <Text style={styles.switchLabel}>
                      {on ? 'On' : 'Off'}
                    </Text>
                    <Switch
                      value={on}
                      disabled={busy}
                      onValueChange={next => toggleFlow(flow, next)}
                      trackColor={{ false: '#CBD5E1', true: colors.primaryLight }}
                      thumbColor={colors.white}
                      ios_backgroundColor="#CBD5E1"
                    />
                  </View>
                </View>
              </Card>
            );
          })}
        </>
      )}

      {/* Create modal */}
      <Modal
        visible={showCreate}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCreate(false)}>
        <View style={styles.modalBackdrop}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.modalWrap}>
            <View style={styles.sheet}>
              <View style={styles.sheetHandle} />
              <View style={styles.sheetHead}>
                <View style={styles.flowIcon}>
                  <FeatherIcon name="zap" size={18} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sheetTitle}>New automation</Text>
                  <Text style={styles.sheetSub}>
                    Create the flow here, then add its steps on the web builder.
                  </Text>
                </View>
                <TouchableOpacity
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  onPress={() => setShowCreate(false)}>
                  <FeatherIcon name="x" size={22} color={colors.muted} />
                </TouchableOpacity>
              </View>

              <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}>
                <Text style={styles.label}>Name</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Welcome new leads"
                  placeholderTextColor={colors.faint}
                  style={styles.input}
                  autoFocus
                />

                <View style={styles.noteBox}>
                  <FeatherIcon
                    name="info"
                    size={15}
                    color={colors.primaryDark}
                  />
                  <Text style={styles.noteText}>
                    New flows start as a draft with no steps. Open the web
                    builder to add triggers and actions, then activate it here.
                  </Text>
                </View>

                <View style={styles.sheetActions}>
                  <Btn
                    title="Cancel"
                    variant="secondary"
                    onPress={() => setShowCreate(false)}
                    style={{ flex: 1 }}
                  />
                  <Btn
                    title="Create"
                    icon="check"
                    onPress={submitCreate}
                    loading={saving}
                    style={{ flex: 1 }}
                  />
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* Logs modal */}
      <Modal
        visible={!!logsFlow}
        transparent
        animationType="slide"
        onRequestClose={() => setLogsFlow(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHead}>
              <View style={styles.flowIcon}>
                <FeatherIcon name="list" size={18} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetTitle}>Run history</Text>
                <Text style={styles.sheetSub} numberOfLines={1}>
                  {logsFlow?.name || 'Flow'}
                </Text>
              </View>
              <TouchableOpacity
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                onPress={() => setLogsFlow(null)}>
                <FeatherIcon name="x" size={22} color={colors.muted} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.logsScroll}
              showsVerticalScrollIndicator={false}>
              {logsId ? (
                <Loader />
              ) : logsLines.length === 0 ? (
                <View style={styles.logsEmpty}>
                  <Text style={styles.logsEmptyText}>
                    No runs yet. Test this flow or activate it to fire on new
                    leads.
                  </Text>
                </View>
              ) : (
                logsLines.map((line, i) => (
                  <View key={i} style={styles.logRow}>
                    <View style={styles.logDot} />
                    <Text style={styles.logText}>{line}</Text>
                  </View>
                ))
              )}
            </ScrollView>

            <Btn
              title="Close"
              variant="secondary"
              onPress={() => setLogsFlow(null)}
              style={{ marginTop: 6 }}
            />
          </View>
        </View>
      </Modal>
    </WaScreen>
  );
}

const styles = StyleSheet.create({
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: spacing.lg,
    marginBottom: 4,
  },

  flowCard: { paddingVertical: 14 },
  flowTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  flowIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.primary50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flowName: { fontSize: 15.5, fontWeight: '800', color: colors.heading },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
  },
  stepsText: { fontSize: 12.5, color: colors.muted, fontWeight: '600' },
  deleteBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },

  flowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  actionBtn: { flex: 1, height: 40, paddingHorizontal: 10 },
  switchWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  switchLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.muted,
    width: 22,
  },

  // Modals
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'flex-end',
  },
  modalWrap: { width: '100%' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: 10,
    paddingBottom: 28,
    maxHeight: '90%',
    ...shadow.card,
  },
  sheetHandle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 18,
  },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: colors.heading },
  sheetSub: {
    fontSize: 12.5,
    color: colors.muted,
    marginTop: 3,
    lineHeight: 18,
    fontWeight: '500',
  },

  label: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.body,
    marginBottom: 7,
    marginTop: 4,
  },
  input: {
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'ios' ? 13 : 10,
    fontSize: 14.5,
    color: colors.heading,
    fontWeight: '500',
    marginBottom: 12,
  },

  noteBox: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: colors.primary50,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.primary100,
    padding: 12,
    marginBottom: 4,
  },
  noteText: {
    flex: 1,
    fontSize: 12.5,
    color: colors.primaryDark,
    lineHeight: 18,
    fontWeight: '500',
  },

  sheetActions: { flexDirection: 'row', gap: 12, marginTop: 18 },

  logsScroll: { maxHeight: 340 },
  logsEmpty: { paddingVertical: 30, paddingHorizontal: 8 },
  logsEmptyText: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    lineHeight: 20,
    fontWeight: '500',
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  logDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.primary,
    marginTop: 6,
  },
  logText: {
    flex: 1,
    fontSize: 13,
    color: colors.body,
    lineHeight: 19,
    fontWeight: '500',
  },
});
