/**
 * Leadnator mobile — WhatsApp Forms (Meta Flows).
 * Ports frontend/src/whatsapp/forms/Forms.jsx to React Native.
 * Lists WhatsApp Flows, lets you create a DRAFT, publish a draft, and delete.
 */

import React, { useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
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
  Loader,
  ErrorState,
  EmptyState,
  Badge,
  Btn,
  useApi,
} from './kit';

type MetaFlow = {
  id?: string;
  name?: string;
  status?: string;
  categories?: string[];
  category?: string;
  created_time?: string;
  updated_time?: string;
};

const CATEGORIES = [
  'SIGN_UP',
  'APPOINTMENT_BOOKING',
  'LEAD_GENERATION',
  'CONTACT_US',
  'SURVEY',
  'OTHER',
];

/** Map a flow status to Badge colors. */
function statusColors(status?: string): { fg: string; bg: string } {
  switch ((status || '').toUpperCase()) {
    case 'PUBLISHED':
      return { fg: '#065F46', bg: '#D1FAE5' };
    case 'DRAFT':
      return { fg: '#92400E', bg: '#FEF3C7' };
    case 'DEPRECATED':
      return { fg: '#B91C1C', bg: '#FEE2E2' };
    default:
      return { fg: colors.muted, bg: '#F1F5F9' };
  }
}

/** Human-readable category summary for a flow. */
function flowCategories(f: MetaFlow): string {
  const cats = f.categories && f.categories.length ? f.categories : f.category ? [f.category] : [];
  return cats.map(c => c.replace(/_/g, ' ')).join(', ');
}

/** Format a date-ish value, or empty string. */
function fmtDate(v?: string): string {
  if (!v) return '';
  const d = new Date(v);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function WaFormsScreen() {
  const { data, loading, error, reload } = useApi<any>(() => waApi.metaFlows());
  const list: MetaFlow[] = Array.isArray(data)
    ? data
    : data?.flows ?? data?.metaFlows ?? data?.items ?? [];

  const [busyId, setBusyId] = useState<string>('');

  // Create modal state
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('LEAD_GENERATION');

  function openCreate() {
    setName('');
    setCategory('LEAD_GENERATION');
    setShowCreate(true);
  }

  function confirmPublish(f: MetaFlow) {
    const id = f.id || '';
    Alert.alert(
      'Publish form',
      `Publish "${f.name || 'this form'}"? Once published it can be sent to customers and can no longer be edited.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Publish',
          onPress: async () => {
            setBusyId(id);
            try {
              await waApi.publishMetaFlow(id);
              reload();
            } catch (e) {
              Alert.alert(
                'Publish failed',
                e instanceof Error ? e.message : 'Could not publish this form.',
              );
            } finally {
              setBusyId('');
            }
          },
        },
      ],
    );
  }

  function confirmDelete(f: MetaFlow) {
    const id = f.id || '';
    Alert.alert(
      'Delete form',
      `Delete "${f.name || 'this form'}"? This removes it from Meta and cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setBusyId(id);
            try {
              await waApi.deleteMetaFlow(id);
              reload();
            } catch (e) {
              Alert.alert(
                'Delete failed',
                e instanceof Error ? e.message : 'Could not delete this form.',
              );
            } finally {
              setBusyId('');
            }
          },
        },
      ],
    );
  }

  async function submitCreate() {
    const cleanName = name.trim();
    if (!cleanName) {
      Alert.alert('Name required', 'Give your form a name.');
      return;
    }
    setCreating(true);
    try {
      await waApi.createMetaFlow({ name: cleanName, categories: [category] });
      setShowCreate(false);
      reload();
    } catch (e) {
      Alert.alert(
        'Could not create form',
        e instanceof Error ? e.message : 'Form creation failed.',
      );
    } finally {
      setCreating(false);
    }
  }

  const headerRight = <Btn title="New" icon="plus" onPress={openCreate} />;

  return (
    <WaScreen
      title="Forms"
      subtitle="WhatsApp Flows — book, sign up, or collect details right inside the chat."
      headerRight={headerRight}
      onRefresh={reload}
      refreshing={loading}>
      {loading ? (
        <Loader />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <EmptyState
          icon="file-text"
          title="No forms yet"
          text="WhatsApp Flows let customers book, sign up, or submit details inside the chat — no website needed."
          actionLabel="Create form"
          onAction={openCreate}
        />
      ) : (
        list.map((f, i) => {
          const id = f.id || String(i);
          const sc = statusColors(f.status);
          const status = (f.status || '').toUpperCase();
          const isDraft = status === 'DRAFT';
          const cats = flowCategories(f);
          const created = fmtDate(f.created_time);
          const busy = busyId === id;
          return (
            <Card key={id}>
              <View style={styles.rowTop}>
                <Text style={styles.flowName} numberOfLines={2}>
                  {f.name || 'Untitled form'}
                </Text>
                <Badge
                  label={status || 'UNKNOWN'}
                  fg={sc.fg}
                  bg={sc.bg}
                />
              </View>

              {!!cats && (
                <Text style={styles.metaLine} numberOfLines={2}>
                  {cats}
                </Text>
              )}
              {!!created && (
                <Text style={styles.createdLine}>Created {created}</Text>
              )}

              <View style={styles.actions}>
                {isDraft && (
                  <Btn
                    title="Publish"
                    variant="secondary"
                    icon="upload-cloud"
                    loading={busy}
                    onPress={() => confirmPublish(f)}
                    style={styles.publishBtn}
                  />
                )}
                <TouchableOpacity
                  activeOpacity={0.7}
                  disabled={busy}
                  onPress={() => confirmDelete(f)}
                  style={styles.deleteBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <FeatherIcon
                    name="trash-2"
                    size={18}
                    color={busy ? colors.faint : colors.danger}
                  />
                </TouchableOpacity>
              </View>
            </Card>
          );
        })
      )}

      {/* Create modal */}
      <Modal
        visible={showCreate}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCreate(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New form</Text>
              <TouchableOpacity
                onPress={() => setShowCreate(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <FeatherIcon name="x" size={22} color={colors.muted} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled">
              <Text style={styles.fieldLabel}>Name</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Appointment booking"
                placeholderTextColor={colors.faint}
                autoFocus
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>Category</Text>
              <View style={styles.chipsRow}>
                {CATEGORIES.map(c => {
                  const active = category === c;
                  return (
                    <TouchableOpacity
                      key={c}
                      activeOpacity={0.8}
                      onPress={() => setCategory(c)}
                      style={[styles.chip, active && styles.chipActive]}>
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}>
                        {c.replace(/_/g, ' ')}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.noteBox}>
                <FeatherIcon name="info" size={15} color={colors.primaryDark} />
                <Text style={styles.noteText}>
                  We'll create this as a DRAFT on your WhatsApp account. Publish
                  it when you're ready to send it to customers.
                </Text>
              </View>

              <View style={styles.modalActions}>
                <Btn
                  title="Cancel"
                  variant="secondary"
                  onPress={() => setShowCreate(false)}
                  style={{ flex: 1 }}
                />
                <Btn
                  title="Create form"
                  onPress={submitCreate}
                  loading={creating}
                  style={{ flex: 1.4 }}
                />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </WaScreen>
  );
}

const styles = StyleSheet.create({
  rowTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  flowName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
    color: colors.heading,
    letterSpacing: -0.3,
  },
  metaLine: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.faint,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginTop: 10,
  },
  createdLine: {
    fontSize: 12.5,
    color: colors.muted,
    fontWeight: '500',
    marginTop: 6,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 14,
  },
  publishBtn: { height: 40, paddingHorizontal: 14 },
  deleteBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
  },

  // Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    maxHeight: '90%',
    ...shadow.card,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  modalTitle: { fontSize: 19, fontWeight: '800', color: colors.heading },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.faint,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginTop: 14,
    marginBottom: 8,
  },
  input: {
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14.5,
    color: colors.heading,
    fontWeight: '500',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: { fontSize: 12.5, fontWeight: '700', color: colors.muted },
  chipTextActive: { color: colors.white },
  noteBox: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: colors.primary50,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.primary100,
    padding: 12,
    marginTop: 18,
  },
  noteText: {
    flex: 1,
    fontSize: 12.5,
    color: colors.primaryDark,
    lineHeight: 18,
    fontWeight: '600',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: spacing.lg,
  },
});
