/**
 * Leadnator mobile — WhatsApp Automation.
 * Keyword auto-replies / flows: greet new chats, reply to keywords and route
 * messages 24/7. No visual builder — quick keyword → auto-reply rules.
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
import { waApi } from '../../api/whatsapp';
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
} from './kit';

/** First defined value across candidate keys. */
function pick(obj: any, keys: string[]): any {
  if (!obj || typeof obj !== 'object') return undefined;
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null) return obj[k];
  }
  return undefined;
}

/** Coerce anything into a non-negative integer, falling back to 0. */
function num(v: any): number {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : 0;
}

/** Is a flow currently switched on? Handles active/enabled/status shapes. */
function isFlowOn(flow: any): boolean {
  if (typeof flow?.active === 'boolean') return flow.active;
  if (typeof flow?.enabled === 'boolean') return flow.enabled;
  if (typeof flow?.status === 'string') return flow.status === 'active';
  return false;
}

/** The keyword(s) that trigger a flow. */
function flowTrigger(flow: any): string {
  const t = pick(flow, ['trigger', 'keyword', 'keywords', 'match', 'triggerText']);
  if (Array.isArray(t)) return t.filter(Boolean).join(', ');
  return typeof t === 'string' ? t : '';
}

export default function WaAutomationScreen() {
  const { data, loading, error, reload } = useApi<any>(() => waApi.flows());

  const list: any[] = Array.isArray(data)
    ? data
    : data?.flows ?? data?.items ?? [];

  const [busyId, setBusyId] = useState<string | null>(null);

  // ---- Create modal state ----
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [trigger, setTrigger] = useState('');
  const [reply, setReply] = useState('');

  const openCreate = () => {
    setName('');
    setTrigger('');
    setReply('');
    setShowCreate(true);
  };

  const stats = useMemo(() => {
    const total = list.length;
    const active = list.filter(isFlowOn).length;
    const handled = list.reduce(
      (sum, f) =>
        sum +
        num(pick(f, ['runs', 'matched', 'matches', 'handled', 'messagesHandled', 'triggered', 'count'])),
      0,
    );
    return { total, active, handled };
  }, [list]);

  async function toggleFlow(flow: any, next: boolean) {
    const id = String(flow.id ?? flow._id ?? '');
    if (!id) return;
    setBusyId(id);
    try {
      await waApi.updateFlow(id, {
        active: next,
        enabled: next,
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

  function confirmDelete(flow: any) {
    const id = String(flow.id ?? flow._id ?? '');
    if (!id) return;
    Alert.alert(
      'Delete automation',
      `"${flow.name || 'This automation'}" will stop replying immediately. This can't be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setBusyId(id);
            try {
              await waApi.deleteFlow(id);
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
    const tr = trigger.trim();
    const rp = reply.trim();
    if (!nm) {
      Alert.alert('Name required', 'Give this automation a short name.');
      return;
    }
    if (!tr) {
      Alert.alert('Keyword required', 'Add at least one trigger keyword.');
      return;
    }
    if (!rp) {
      Alert.alert('Reply required', 'Write the message to auto-send.');
      return;
    }
    setSaving(true);
    try {
      await waApi.createFlow({
        name: nm,
        trigger: tr,
        keyword: tr,
        reply: rp,
        message: rp,
        active: true,
        enabled: true,
        status: 'active',
        nodes: [],
        edges: [],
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
      subtitle="Auto-reply to keywords and greet new chats 24/7"
      onRefresh={reload}
      refreshing={loading}
      headerRight={<Btn title="New" icon="plus" onPress={openCreate} />}>
      {loading && !data ? (
        <Loader />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <EmptyState
          icon="zap"
          title="No automations"
          text="Auto-reply to keywords, greet new chats, and route messages 24/7."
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
              icon="message-circle"
              value={stats.handled}
              label="Handled"
              accent={colors.info}
              bg="#EFF6FF"
            />
          </View>

          <SectionLabel>Automations</SectionLabel>

          {list.map((flow, i) => {
            const id = String(flow.id ?? flow._id ?? i);
            const on = isFlowOn(flow);
            const tr = flowTrigger(flow);
            const runs = num(
              pick(flow, ['runs', 'matched', 'matches', 'handled', 'messagesHandled', 'triggered']),
            );
            const desc = tr
              ? `When message contains "${tr}" → auto-reply`
              : 'Auto-reply rule';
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
                    <Text style={styles.flowDesc} numberOfLines={2}>
                      {desc}
                    </Text>
                  </View>
                  <TouchableOpacity
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    disabled={busyId === id}
                    onPress={() => confirmDelete(flow)}
                    style={styles.deleteBtn}>
                    <FeatherIcon name="trash-2" size={17} color={colors.danger} />
                  </TouchableOpacity>
                </View>

                <View style={styles.flowFooter}>
                  <View style={styles.footerLeft}>
                    <Badge
                      label={on ? 'Active' : 'Paused'}
                      fg={on ? colors.primaryDark : colors.muted}
                      bg={on ? colors.primary100 : colors.border}
                    />
                    {runs > 0 && (
                      <Text style={styles.runsText}>
                        {runs.toLocaleString('en-US')} matched
                      </Text>
                    )}
                  </View>
                  <Switch
                    value={on}
                    disabled={busyId === id}
                    onValueChange={next => toggleFlow(flow, next)}
                    trackColor={{ false: '#CBD5E1', true: colors.primaryLight }}
                    thumbColor={colors.white}
                    ios_backgroundColor="#CBD5E1"
                  />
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
                    Reply automatically when a message matches a keyword.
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

                <Text style={styles.label}>Trigger keyword(s)</Text>
                <TextInput
                  value={trigger}
                  onChangeText={setTrigger}
                  placeholder="price, pricing, cost"
                  placeholderTextColor={colors.faint}
                  style={styles.input}
                  autoCapitalize="none"
                />
                <Text style={styles.hint}>
                  Separate multiple keywords with commas.
                </Text>

                <Text style={styles.label}>Reply message</Text>
                <TextInput
                  value={reply}
                  onChangeText={setReply}
                  placeholder="Hi! Thanks for reaching out — our plans start at…"
                  placeholderTextColor={colors.faint}
                  style={[styles.input, styles.textArea]}
                  multiline
                  textAlignVertical="top"
                />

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
  flowDesc: {
    fontSize: 12.5,
    color: colors.muted,
    marginTop: 3,
    lineHeight: 18,
    fontWeight: '500',
  },
  deleteBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },

  flowFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  runsText: { fontSize: 12, color: colors.faint, fontWeight: '600' },

  // Modal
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
  textArea: { height: 108, paddingTop: 12 },
  hint: {
    fontSize: 11.5,
    color: colors.faint,
    marginTop: -6,
    marginBottom: 12,
    fontWeight: '500',
  },

  sheetActions: { flexDirection: 'row', gap: 12, marginTop: 6 },
});
