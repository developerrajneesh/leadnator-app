/**
 * Leadnator mobile — WhatsApp Message Templates.
 * Ports frontend/src/whatsapp/templates/Templates.jsx to React Native.
 */

import React, { useMemo, useState } from 'react';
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

type WaTemplate = {
  id?: string;
  name?: string;
  status?: string;
  category?: string;
  language?: string;
  body?: string;
  components?: Array<{ type?: string; text?: string }>;
};

const CATEGORIES = ['MARKETING', 'UTILITY', 'AUTHENTICATION'];
const FILTERS = ['All', 'Approved', 'Pending', 'Rejected'];

/** Map a template status to Badge colors. */
function statusColors(status?: string): { fg: string; bg: string } {
  switch ((status || '').toUpperCase()) {
    case 'APPROVED':
      return { fg: '#065F46', bg: '#D1FAE5' };
    case 'PENDING':
    case 'PENDING_DELETION':
    case 'IN_APPEAL':
      return { fg: '#92400E', bg: '#FEF3C7' };
    case 'REJECTED':
      return { fg: '#B91C1C', bg: '#FEE2E2' };
    default:
      return { fg: colors.muted, bg: '#F1F5F9' };
  }
}

/** Extract the BODY text from a template (components or flat body). */
function bodyText(t: WaTemplate): string {
  const comp = (t.components || []).find(
    c => (c.type || '').toUpperCase() === 'BODY',
  );
  return comp?.text || t.body || '';
}

export default function WaTemplatesScreen() {
  const { data, loading, error, reload } = useApi<any>(() => waApi.templates());
  const list: WaTemplate[] = Array.isArray(data)
    ? data
    : data?.templates ?? data?.data ?? [];

  const [filter, setFilter] = useState<string>('All');
  const [deletingKey, setDeletingKey] = useState<string>('');

  // Create modal state
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('MARKETING');
  const [language, setLanguage] = useState('en_US');
  const [body, setBody] = useState('');

  const filtered = useMemo(() => {
    if (filter === 'All') return list;
    return list.filter(
      t => (t.status || '').toUpperCase() === filter.toUpperCase(),
    );
  }, [list, filter]);

  function openCreate() {
    setName('');
    setCategory('MARKETING');
    setLanguage('en_US');
    setBody('');
    setShowCreate(true);
  }

  function confirmDelete(t: WaTemplate) {
    const key = t.id || t.name || '';
    Alert.alert(
      'Delete template',
      `Delete "${t.name}"? This removes it from Meta and cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeletingKey(key);
            try {
              await waApi.deleteTemplate(t.name || '', t.id);
              reload();
            } catch (e) {
              Alert.alert(
                'Delete failed',
                e instanceof Error ? e.message : 'Could not delete template',
              );
            } finally {
              setDeletingKey('');
            }
          },
        },
      ],
    );
  }

  async function submitCreate() {
    const cleanName = name.trim();
    if (!cleanName) {
      Alert.alert('Name required', 'Give your template a name.');
      return;
    }
    if (!/^[a-z0-9_]+$/.test(cleanName)) {
      Alert.alert(
        'Invalid name',
        'Use lowercase letters, numbers and underscores only (e.g. welcome_offer).',
      );
      return;
    }
    if (!body.trim()) {
      Alert.alert('Body required', 'Write the message body Meta will review.');
      return;
    }
    setCreating(true);
    try {
      await waApi.createTemplate({
        name: cleanName,
        category,
        language,
        body: body.trim(),
        // Also provide a minimal components array in case the backend
        // expects Meta's component shape.
        components: [{ type: 'BODY', text: body.trim() }],
      });
      setShowCreate(false);
      reload();
    } catch (e) {
      Alert.alert(
        'Meta rejected this template',
        e instanceof Error ? e.message : 'Template creation failed.',
      );
    } finally {
      setCreating(false);
    }
  }

  const headerRight = <Btn title="New" icon="plus" onPress={openCreate} />;

  return (
    <WaScreen
      title="Templates"
      subtitle="Pre-approved messages you can send outside the 24-hour window."
      headerRight={headerRight}
      onRefresh={reload}
      refreshing={loading}>
      {/* Filter chips */}
      <View style={styles.chipsRow}>
        {FILTERS.map(f => {
          const active = filter === f;
          return (
            <TouchableOpacity
              key={f}
              activeOpacity={0.8}
              onPress={() => setFilter(f)}
              style={[styles.chip, active && styles.chipActive]}>
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {f}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading ? (
        <Loader />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="layers"
          title="No templates"
          text="Templates are pre-approved messages you can send outside the 24-hour window. Create one and Meta will review it."
          actionLabel="Create template"
          onAction={openCreate}
        />
      ) : (
        filtered.map((t, i) => {
          const key = t.id || t.name || String(i);
          const sc = statusColors(t.status);
          const preview = bodyText(t);
          return (
            <Card key={key}>
              <View style={styles.rowTop}>
                <Text style={styles.tplName} numberOfLines={1}>
                  {t.name || 'untitled'}
                </Text>
                <View style={styles.rowTopRight}>
                  <Badge
                    label={(t.status || 'UNKNOWN').toUpperCase()}
                    fg={sc.fg}
                    bg={sc.bg}
                  />
                  <TouchableOpacity
                    activeOpacity={0.7}
                    disabled={deletingKey === key}
                    onPress={() => confirmDelete(t)}
                    style={styles.deleteBtn}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <FeatherIcon
                      name="trash-2"
                      size={17}
                      color={
                        deletingKey === key ? colors.faint : colors.danger
                      }
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <Text style={styles.metaLine}>
                {(t.category || '—').toUpperCase()}
                {'   ·   '}
                {t.language || 'en_US'}
              </Text>

              {!!preview && (
                <Text style={styles.preview} numberOfLines={3}>
                  {preview}
                </Text>
              )}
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
              <Text style={styles.modalTitle}>New template</Text>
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
                placeholder="welcome_offer"
                placeholderTextColor={colors.faint}
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.input}
              />
              <Text style={styles.hint}>lowercase_with_underscores</Text>

              <Text style={styles.fieldLabel}>Category</Text>
              <View style={styles.chipsRowTight}>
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
                        {c}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Language</Text>
              <TextInput
                value={language}
                onChangeText={setLanguage}
                placeholder="en_US"
                placeholderTextColor={colors.faint}
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>Body</Text>
              <TextInput
                value={body}
                onChangeText={setBody}
                placeholder="Hi {{1}}, thanks for reaching out! Reply YES to learn more."
                placeholderTextColor={colors.faint}
                multiline
                textAlignVertical="top"
                style={[styles.input, styles.textarea]}
              />
              <Text style={styles.hint}>
                Use {'{{1}}'}, {'{{2}}'} for variables Meta will fill in.
              </Text>

              <View style={styles.modalActions}>
                <Btn
                  title="Cancel"
                  variant="secondary"
                  onPress={() => setShowCreate(false)}
                  style={{ flex: 1 }}
                />
                <Btn
                  title="Submit for review"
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
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: spacing.lg,
    marginBottom: 12,
  },
  chipsRowTight: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 4,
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
  chipText: { fontSize: 13, fontWeight: '700', color: colors.muted },
  chipTextActive: { color: colors.white },

  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rowTopRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tplName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: colors.heading,
    fontFamily: 'monospace',
    letterSpacing: -0.2,
  },
  deleteBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
  },
  metaLine: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.faint,
    letterSpacing: 0.4,
    marginTop: 10,
  },
  preview: {
    fontSize: 13.5,
    color: colors.body,
    lineHeight: 20,
    marginTop: 8,
    fontWeight: '500',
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
  textarea: { minHeight: 120, paddingTop: 12 },
  hint: { fontSize: 12, color: colors.muted, marginTop: 6, fontWeight: '500' },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: spacing.lg,
  },
});
