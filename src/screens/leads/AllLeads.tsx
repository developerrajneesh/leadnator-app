/**
 * Leadnator mobile — Leads › All Leads.
 * Search, filter, add, edit and delete the full lead database.
 * Ports the web `leads/all-leads/AllLeads.jsx` flow into a single mobile screen.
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
import { leadsApi } from '../../api/leads';
import {
  Badge,
  Btn,
  Card,
  EmptyState,
  ErrorState,
  Loader,
  WaScreen,
  useApi,
} from '../whatsapp/kit';

type Lead = {
  id?: string;
  _id?: string;
  name?: string;
  phone?: string;
  email?: string;
  source?: string;
  status?: string;
  value?: number | string;
  tags?: string[];
  assignee?: { name?: string } | null;
  createdAt?: string;
};

const FALLBACK_STATUSES = ['New', 'Contacted', 'Qualified', 'Won', 'Lost'];
const SOURCES = ['Manual', 'Website', 'Meta Ads', 'Referral', 'Google Ads', 'LinkedIn', 'Event'];
const AVATAR_COLORS = ['#16A34A', '#3B82F6', '#8B5CF6', '#F59E0B', '#EC4899', '#0EA5E9', '#EF4444'];

/** Pull a display id off a lead regardless of backend field name. */
function leadId(l: Lead): string {
  return String(l.id ?? l._id ?? '');
}

/** Normalize a pipeline stage entry (string | {name} | {label}) to a label. */
function stageLabel(s: any): string {
  if (typeof s === 'string') return s;
  return String(s?.label ?? s?.name ?? s?.key ?? '').trim();
}

/** Badge colors keyed off the status name (matches web stage palette). */
function statusColors(status?: string): { fg: string; bg: string } {
  const s = (status || '').toLowerCase();
  if (s.includes('won') || s.includes('convert') || s.includes('closed won'))
    return { fg: colors.white, bg: colors.primary }; // solid green
  if (s.includes('lost') || s.includes('dead') || s.includes('reject'))
    return { fg: '#B91C1C', bg: '#FEE2E2' }; // red
  if (s.includes('qualif') || s.includes('proposal'))
    return { fg: '#6D28D9', bg: '#EDE9FE' }; // violet
  if (s.includes('contact') || s.includes('follow') || s.includes('progress'))
    return { fg: '#1D4ED8', bg: '#DBEAFE' }; // blue
  if (s.includes('new') || s.includes('open') || s.includes('lead'))
    return { fg: colors.primaryDark, bg: colors.primary100 }; // green tint
  return { fg: '#475569', bg: '#F1F5F9' }; // gray
}

function avatarColor(name: string): string {
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}

function initials(name?: string): string {
  const n = (name || '').trim();
  if (!n) return '?';
  const parts = n.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatValue(v: number | string | undefined): string | null {
  const n = Number(v);
  if (!v || Number.isNaN(n) || n <= 0) return null;
  return '₹' + n.toLocaleString('en-IN');
}

type FormState = {
  name: string;
  phone: string;
  email: string;
  source: string;
  status: string;
  value: string;
};

const EMPTY_FORM: FormState = {
  name: '',
  phone: '',
  email: '',
  source: 'Manual',
  status: '',
  value: '',
};

export default function LeadsAllScreen() {
  const { data, loading, error, reload } = useApi<any>(() => leadsApi.list());
  const settings = useApi<any>(() => leadsApi.settings());

  const leads: Lead[] = Array.isArray(data)
    ? data
    : data?.leads ?? data?.items ?? [];

  // Pipeline stages -> plain status labels (with graceful fallback).
  const statuses: string[] = useMemo(() => {
    const res = settings.data;
    const raw =
      res?.settings?.pipelineStages ?? res?.settings?.statuses ?? null;
    if (Array.isArray(raw) && raw.length) {
      const labels = raw.map(stageLabel).filter(Boolean);
      if (labels.length) return labels;
    }
    return FALLBACK_STATUSES;
  }, [settings.data]);

  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Add/Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [mode, setMode] = useState<'add' | 'edit'>('add');
  const [editingId, setEditingId] = useState('');
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function onRefresh() {
    setRefreshing(true);
    await Promise.all([reload(), settings.reload()]);
    setRefreshing(false);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads.filter(l => {
      if (
        statusFilter !== 'all' &&
        (l.status || '').toLowerCase() !== statusFilter.toLowerCase()
      )
        return false;
      if (q) {
        const hay = `${l.name || ''} ${l.phone || ''} ${l.email || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [leads, query, statusFilter]);

  function setField<K extends keyof FormState>(key: K, val: FormState[K]) {
    setForm(f => ({ ...f, [key]: val }));
  }

  function openAdd() {
    setMode('add');
    setEditingId('');
    setForm({ ...EMPTY_FORM, status: statuses[0] || '' });
    setModalOpen(true);
  }

  function openEdit(l: Lead) {
    setMode('edit');
    setEditingId(leadId(l));
    setForm({
      name: l.name || '',
      phone: l.phone || '',
      email: l.email || '',
      source: l.source || 'Manual',
      status: l.status || statuses[0] || '',
      value: l.value != null ? String(l.value) : '',
    });
    setModalOpen(true);
  }

  function closeModal() {
    if (saving || deleting) return;
    setModalOpen(false);
  }

  async function submit() {
    if (!form.name.trim()) {
      Alert.alert('Name required', 'Please enter the lead’s name.');
      return;
    }
    if (!form.phone.trim() && !form.email.trim()) {
      Alert.alert('Contact required', 'Add at least a phone number or an email.');
      return;
    }
    const payload = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      source: form.source,
      status: form.status,
      value: Number(form.value) || 0,
    };
    setSaving(true);
    try {
      if (mode === 'add') await leadsApi.create(payload);
      else await leadsApi.update(editingId, payload);
      setModalOpen(false);
      await reload();
    } catch (e: any) {
      Alert.alert(
        mode === 'add' ? 'Could not add lead' : 'Could not save lead',
        e?.message || 'Something went wrong. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete() {
    Alert.alert(
      'Delete lead',
      `Delete “${form.name || 'this lead'}”? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await leadsApi.remove(editingId);
              setModalOpen(false);
              await reload();
            } catch (e: any) {
              Alert.alert('Could not delete', e?.message || 'Please try again.');
            } finally {
              setDeleting(false);
            }
          },
        },
      ],
    );
  }

  const headerRight = <Btn title="Add" icon="plus" onPress={openAdd} />;

  let body: React.ReactNode;
  if (loading) {
    body = <Loader />;
  } else if (error) {
    body = <ErrorState message={error} onRetry={reload} />;
  } else if (leads.length === 0) {
    body = (
      <EmptyState
        icon="users"
        title="No leads yet"
        text="Add your first lead or import a CSV to start tracking your pipeline."
        actionLabel="Add lead"
        onAction={openAdd}
      />
    );
  } else {
    body = (
      <>
        {/* Search */}
        <View style={styles.searchWrap}>
          <FeatherIcon name="search" size={17} color={colors.faint} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search by name, phone or email"
            placeholderTextColor={colors.faint}
            style={styles.searchInput}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')} hitSlop={hit}>
              <FeatherIcon name="x" size={16} color={colors.muted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Status filter chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}>
          <FilterChip
            label="All"
            active={statusFilter === 'all'}
            onPress={() => setStatusFilter('all')}
          />
          {statuses.map(s => (
            <FilterChip
              key={s}
              label={s}
              active={statusFilter.toLowerCase() === s.toLowerCase()}
              onPress={() => setStatusFilter(s)}
            />
          ))}
        </ScrollView>

        {/* Lead list */}
        {filtered.length === 0 ? (
          <View style={styles.noMatch}>
            <FeatherIcon name="search" size={22} color={colors.faint} />
            <Text style={styles.noMatchText}>
              No leads match your search or filter.
            </Text>
          </View>
        ) : (
          filtered.map((l, i) => {
            const sc = statusColors(l.status);
            const val = formatValue(l.value);
            const sub = l.phone || l.email || 'No contact info';
            return (
              <TouchableOpacity
                key={leadId(l) || String(i)}
                activeOpacity={0.85}
                onPress={() => openEdit(l)}>
                <Card style={styles.leadCard}>
                  <View style={styles.leadRow}>
                    <View
                      style={[
                        styles.avatar,
                        { backgroundColor: avatarColor(l.name || '?') },
                      ]}>
                      <Text style={styles.avatarText}>{initials(l.name)}</Text>
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={styles.leadName} numberOfLines={1}>
                        {l.name || 'Unnamed lead'}
                      </Text>
                      <Text style={styles.leadSub} numberOfLines={1}>
                        {sub}
                      </Text>
                      {!!l.source && (
                        <Text style={styles.leadSource} numberOfLines={1}>
                          {l.source}
                        </Text>
                      )}
                    </View>

                    <View style={styles.leadRight}>
                      {!!l.status && (
                        <Badge label={l.status} fg={sc.fg} bg={sc.bg} />
                      )}
                      {!!val && <Text style={styles.leadValue}>{val}</Text>}
                    </View>
                  </View>
                </Card>
              </TouchableOpacity>
            );
          })
        )}
      </>
    );
  }

  return (
    <>
      <WaScreen
        title="All Leads"
        subtitle={`${leads.length} ${leads.length === 1 ? 'lead' : 'leads'}`}
        headerRight={headerRight}
        onRefresh={onRefresh}
        refreshing={refreshing}>
        {body}
      </WaScreen>

      {/* Add / Edit modal */}
      <Modal
        visible={modalOpen}
        transparent
        animationType="slide"
        onRequestClose={closeModal}>
        <View style={styles.backdrop}>
          <TouchableOpacity
            style={styles.backdropTap}
            activeOpacity={1}
            onPress={closeModal}
          />
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHead}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetTitle}>
                  {mode === 'add' ? 'Add lead' : 'Edit lead'}
                </Text>
                <Text style={styles.sheetSub}>
                  {mode === 'add'
                    ? 'Capture the essentials — enrich the details later.'
                    : 'Update this lead’s details or remove them.'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={closeModal}
                style={styles.closeBtn}
                activeOpacity={0.7}>
                <FeatherIcon name="x" size={20} color={colors.muted} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.formScroll}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              <Field label="Name">
                <TextInput
                  value={form.name}
                  onChangeText={t => setField('name', t)}
                  placeholder="Full name"
                  placeholderTextColor={colors.faint}
                  style={styles.input}
                />
              </Field>

              <Field label="Phone">
                <TextInput
                  value={form.phone}
                  onChangeText={t => setField('phone', t)}
                  placeholder="+91 98765 43210"
                  placeholderTextColor={colors.faint}
                  keyboardType="phone-pad"
                  style={styles.input}
                />
              </Field>

              <Field label="Email">
                <TextInput
                  value={form.email}
                  onChangeText={t => setField('email', t)}
                  placeholder="name@company.com"
                  placeholderTextColor={colors.faint}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={styles.input}
                />
              </Field>

              <Field label="Source">
                <View style={styles.chipWrap}>
                  {SOURCES.map(s => {
                    const active = form.source === s;
                    return (
                      <TouchableOpacity
                        key={s}
                        activeOpacity={0.8}
                        onPress={() => setField('source', s)}
                        style={[styles.selChip, active && styles.selChipActive]}>
                        <Text
                          style={[
                            styles.selChipText,
                            active && styles.selChipTextActive,
                          ]}>
                          {s}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </Field>

              <Field label="Status">
                <View style={styles.chipWrap}>
                  {statuses.map(s => {
                    const active =
                      form.status.toLowerCase() === s.toLowerCase();
                    return (
                      <TouchableOpacity
                        key={s}
                        activeOpacity={0.8}
                        onPress={() => setField('status', s)}
                        style={[styles.selChip, active && styles.selChipActive]}>
                        <Text
                          style={[
                            styles.selChipText,
                            active && styles.selChipTextActive,
                          ]}>
                          {s}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </Field>

              <Field label="Value (₹)">
                <TextInput
                  value={form.value}
                  onChangeText={t => setField('value', t.replace(/[^0-9]/g, ''))}
                  placeholder="0"
                  placeholderTextColor={colors.faint}
                  keyboardType="numeric"
                  style={styles.input}
                />
              </Field>

              <Btn
                title={mode === 'add' ? 'Add lead' : 'Save changes'}
                icon={mode === 'add' ? 'plus' : 'check'}
                onPress={submit}
                loading={saving}
                disabled={deleting}
                style={{ marginTop: spacing.lg }}
              />

              {mode === 'edit' && (
                <Btn
                  title="Delete lead"
                  icon="trash-2"
                  variant="danger"
                  onPress={confirmDelete}
                  loading={deleting}
                  disabled={saving}
                  style={{ marginTop: 10 }}
                />
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const hit = { top: 8, bottom: 8, left: 8, right: 8 };

function FilterChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      style={[styles.filterChip, active && styles.filterChipActive]}>
      <Text
        style={[styles.filterChipText, active && styles.filterChipTextActive]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <View style={{ marginBottom: 4 }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  // Search
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    height: 48,
    marginHorizontal: spacing.lg,
    marginBottom: 12,
    ...shadow.soft,
  },
  searchInput: {
    flex: 1,
    fontSize: 14.5,
    color: colors.heading,
    fontWeight: '500',
    padding: 0,
  },

  // Filter chips
  chipsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: spacing.lg,
    paddingBottom: 14,
  },
  filterChip: {
    paddingHorizontal: 16,
    height: 36,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: { fontSize: 13, fontWeight: '700', color: colors.body },
  filterChipTextActive: { color: colors.white },

  // Lead card
  leadCard: { paddingVertical: 14 },
  leadRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 15, fontWeight: '800', color: colors.white, letterSpacing: 0.3 },
  leadName: {
    fontSize: 15.5,
    fontWeight: '800',
    color: colors.heading,
    letterSpacing: -0.3,
  },
  leadSub: { fontSize: 13, color: colors.body, marginTop: 2, fontWeight: '500' },
  leadSource: { fontSize: 11.5, color: colors.faint, marginTop: 2, fontWeight: '600' },
  leadRight: { alignItems: 'flex-end', gap: 6 },
  leadValue: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primaryDark,
    letterSpacing: -0.3,
  },

  noMatch: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 44,
    paddingHorizontal: spacing.xl,
    gap: 10,
  },
  noMatchText: {
    fontSize: 13.5,
    color: colors.muted,
    fontWeight: '500',
    textAlign: 'center',
  },

  // Modal / sheet
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.45)' },
  backdropTap: { flex: 1 },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: 10,
    paddingBottom: 24,
    maxHeight: '88%',
    ...shadow.card,
  },
  sheetHandle: {
    width: 42,
    height: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHead: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 6 },
  sheetTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.heading,
    letterSpacing: -0.4,
  },
  sheetSub: { fontSize: 12.5, color: colors.muted, marginTop: 3, fontWeight: '500' },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },

  formScroll: { marginTop: 8 },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.faint,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    fontSize: 14.5,
    color: colors.heading,
    backgroundColor: colors.bg,
    fontWeight: '500',
  },

  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  selChip: {
    paddingHorizontal: 14,
    height: 38,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selChipActive: {
    backgroundColor: colors.primary50,
    borderColor: colors.primary,
  },
  selChipText: { fontSize: 13, fontWeight: '600', color: colors.body },
  selChipTextActive: { color: colors.primaryDark, fontWeight: '700' },
});
