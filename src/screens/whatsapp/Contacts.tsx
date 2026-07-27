/**
 * Leadnator mobile — WhatsApp Contacts.
 * Searchable subscriber list with add / edit / delete in a single modal.
 */

import React, { useState } from 'react';
import {
  Alert,
  Modal,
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

type Contact = {
  id: string;
  name?: string;
  phone?: string;
  email?: string;
  tags?: string[];
  isOnWhatsapp?: boolean | null;
};

type Mode = 'add' | 'edit';

/** Distinct-but-stable avatar colour derived from a string. */
const AVATAR_COLORS: { fg: string; bg: string }[] = [
  { fg: '#15803D', bg: '#DCFCE7' },
  { fg: '#7C3AED', bg: '#F5F3FF' },
  { fg: '#2563EB', bg: '#EFF6FF' },
  { fg: '#DB2777', bg: '#FDF2F8' },
  { fg: '#B45309', bg: '#FFFBEB' },
  { fg: '#0F766E', bg: '#F0FDFA' },
  { fg: '#BE123C', bg: '#FFF1F2' },
];

function hashColor(seed: string): { fg: string; bg: string } {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) | 0;
  }
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

function initials(name: string, phone: string): string {
  const src = (name || '').trim();
  if (src) {
    const parts = src.split(/\s+/).filter(Boolean);
    const first = parts[0]?.[0] ?? '';
    const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
    return (first + last).toUpperCase() || first.toUpperCase();
  }
  const digits = (phone || '').replace(/\D/g, '');
  return digits.slice(-2) || '#';
}

const EMPTY_FORM = { name: '', phone: '', email: '' };

export default function WaContactsScreen() {
  const [q, setQ] = useState('');
  const { data, loading, error, reload } = useApi<any>(
    () => waApi.contacts(q || undefined),
    [q],
  );

  const list: Contact[] = Array.isArray(data)
    ? data
    : data?.contacts ?? data?.items ?? [];

  const [modalOpen, setModalOpen] = useState(false);
  const [mode, setMode] = useState<Mode>('add');
  const [editing, setEditing] = useState<Contact | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const openAdd = () => {
    setMode('add');
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (c: Contact) => {
    setMode('edit');
    setEditing(c);
    setForm({
      name: c.name ?? '',
      phone: c.phone ?? '',
      email: c.email ?? '',
    });
    setModalOpen(true);
  };

  const close = () => {
    if (saving) return;
    setModalOpen(false);
  };

  const onSave = async () => {
    const name = form.name.trim();
    const phone = form.phone.trim();
    const email = form.email.trim();
    if (!name) {
      Alert.alert('Name required', 'Please enter a contact name.');
      return;
    }
    if (!phone) {
      Alert.alert('Phone required', 'Please enter a phone number.');
      return;
    }
    setSaving(true);
    try {
      if (mode === 'add') {
        await waApi.createContact({ name, phone, email });
      } else if (editing) {
        await waApi.updateContact(editing.id, { name, phone, email });
      }
      setModalOpen(false);
      reload();
    } catch (e) {
      Alert.alert(
        'Could not save',
        e instanceof Error ? e.message : 'Something went wrong. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  const onDelete = () => {
    if (!editing) return;
    Alert.alert(
      'Delete contact',
      `Remove ${editing.name || editing.phone || 'this contact'} from your WhatsApp contacts? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setSaving(true);
            try {
              await waApi.deleteContact(editing.id);
              setModalOpen(false);
              reload();
            } catch (e) {
              Alert.alert(
                'Could not delete',
                e instanceof Error ? e.message : 'Something went wrong. Please try again.',
              );
            } finally {
              setSaving(false);
            }
          },
        },
      ],
    );
  };

  const countLabel = `${list.length} ${list.length === 1 ? 'contact' : 'contacts'}`;

  return (
    <WaScreen
      title="Contacts"
      subtitle={countLabel}
      headerRight={<Btn title="Add" icon="user-plus" onPress={openAdd} />}
      onRefresh={reload}
      refreshing={loading}>
      {/* Search */}
      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <FeatherIcon name="search" size={17} color={colors.faint} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search by name or phone…"
            placeholderTextColor={colors.faint}
            style={styles.searchInput}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          {q.length > 0 && (
            <TouchableOpacity onPress={() => setQ('')} hitSlop={10}>
              <FeatherIcon name="x" size={17} color={colors.faint} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {loading && !data ? (
        <Loader />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <EmptyState
          icon="users"
          title={q ? 'No matches' : 'No contacts'}
          text={
            q
              ? 'No contacts match your search. Try a different name or number.'
              : 'Add contacts to message them on WhatsApp and build broadcast audiences.'
          }
          actionLabel={q ? undefined : 'Add contact'}
          onAction={q ? undefined : openAdd}
        />
      ) : (
        <Card style={styles.listCard}>
          {list.map((c, i) => {
            const nm = c.name || c.phone || 'Unnamed';
            const ph = c.phone || 'No number';
            const av = hashColor(c.id || nm);
            const tags = Array.isArray(c.tags) ? c.tags.filter(Boolean) : [];
            return (
              <View key={c.id || i}>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => openEdit(c)}
                  style={styles.row}>
                  <View style={[styles.avatar, { backgroundColor: av.bg }]}>
                    <Text style={[styles.avatarText, { color: av.fg }]}>
                      {initials(c.name || '', c.phone || '')}
                    </Text>
                  </View>
                  <View style={styles.rowBody}>
                    <Text style={styles.rowTitle} numberOfLines={1}>
                      {nm}
                    </Text>
                    <Text style={styles.rowSub} numberOfLines={1}>
                      {ph}
                    </Text>
                    {tags.length > 0 && (
                      <View style={styles.tagRow}>
                        {tags.slice(0, 3).map((t, ti) => (
                          <Badge key={ti} label={t} />
                        ))}
                        {tags.length > 3 && (
                          <Text style={styles.moreTags}>+{tags.length - 3}</Text>
                        )}
                      </View>
                    )}
                  </View>
                  <FeatherIcon
                    name="chevron-right"
                    size={18}
                    color={colors.faint}
                  />
                </TouchableOpacity>
                {i < list.length - 1 && <View style={styles.divider} />}
              </View>
            );
          })}
        </Card>
      )}

      {/* Add / Edit modal */}
      <Modal
        visible={modalOpen}
        transparent
        animationType="slide"
        onRequestClose={close}>
        <View style={styles.backdrop}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={close}
          />
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>
                {mode === 'add' ? 'Add contact' : 'Edit contact'}
              </Text>
              <TouchableOpacity onPress={close} hitSlop={10}>
                <FeatherIcon name="x" size={22} color={colors.muted} />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Name</Text>
            <TextInput
              value={form.name}
              onChangeText={v => setForm(f => ({ ...f, name: v }))}
              placeholder="Full name"
              placeholderTextColor={colors.faint}
              style={styles.input}
              autoCapitalize="words"
            />

            <Text style={styles.label}>Phone</Text>
            <TextInput
              value={form.phone}
              onChangeText={v => setForm(f => ({ ...f, phone: v }))}
              placeholder="+1 555 000 1234"
              placeholderTextColor={colors.faint}
              style={styles.input}
              keyboardType="phone-pad"
            />

            <Text style={styles.label}>Email (optional)</Text>
            <TextInput
              value={form.email}
              onChangeText={v => setForm(f => ({ ...f, email: v }))}
              placeholder="name@company.com"
              placeholderTextColor={colors.faint}
              style={styles.input}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <View style={styles.actions}>
              <Btn
                title={mode === 'add' ? 'Add contact' : 'Save changes'}
                icon={mode === 'add' ? 'user-plus' : 'check'}
                onPress={onSave}
                loading={saving}
                style={{ flex: 1 }}
              />
            </View>

            {mode === 'edit' && (
              <Btn
                title="Delete contact"
                icon="trash-2"
                variant="danger"
                onPress={onDelete}
                disabled={saving}
                style={{ marginTop: 10 }}
              />
            )}
          </View>
        </View>
      </Modal>
    </WaScreen>
  );
}

const styles = StyleSheet.create({
  searchWrap: {
    paddingHorizontal: spacing.lg,
    marginBottom: 12,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    height: 48,
    ...shadow.soft,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: colors.heading,
    fontWeight: '500',
    padding: 0,
  },

  listCard: {
    paddingVertical: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  rowBody: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.heading,
  },
  rowSub: {
    fontSize: 13,
    color: colors.muted,
    marginTop: 2,
    fontWeight: '500',
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 7,
  },
  moreTags: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.faint,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 58,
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
    paddingTop: 10,
    paddingBottom: 34,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 42,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
    marginBottom: 12,
  },
  sheetHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  sheetTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.heading,
    letterSpacing: -0.4,
  },
  label: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.muted,
    marginBottom: 7,
    marginTop: 4,
  },
  input: {
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    height: 50,
    fontSize: 15,
    color: colors.heading,
    fontWeight: '500',
    marginBottom: 14,
  },
  actions: {
    flexDirection: 'row',
    marginTop: 6,
  },
});
