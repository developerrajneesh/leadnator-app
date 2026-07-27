/**
 * Leadnator mobile — WhatsApp Broadcasts.
 * Send an approved WhatsApp template to many contacts at once.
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
  Badge,
  Btn,
  Card,
  EmptyState,
  ErrorState,
  Loader,
  SectionLabel,
  StatTile,
  WaScreen,
  useApi,
} from './kit';

type Campaign = {
  id?: string;
  name?: string;
  templateName?: string;
  status?: string;
  contacts?: any[];
  recipients?: number;
  sent?: number;
  delivered?: number;
  failed?: number;
  audience?: string;
  createdAt?: string;
};

type Template = {
  name?: string;
  language?: string;
  status?: string;
  category?: string;
};

/** Map a campaign status to badge colors. */
function statusColors(status?: string): { label: string; fg: string; bg: string } {
  const s = (status || 'draft').toLowerCase();
  if (s === 'scheduled') return { label: 'Scheduled', fg: '#B45309', bg: '#FEF3C7' };
  if (s === 'sending' || s === 'processing')
    return { label: 'Sending', fg: '#1D4ED8', bg: '#DBEAFE' };
  if (s === 'sent' || s === 'completed' || s === 'done')
    return { label: s === 'sent' ? 'Sent' : 'Completed', fg: colors.primaryDark, bg: colors.primary100 };
  if (s === 'failed') return { label: 'Failed', fg: '#B91C1C', bg: '#FEE2E2' };
  return { label: 'Draft', fg: '#475569', bg: '#F1F5F9' };
}

function recipientCount(c: Campaign): number {
  if (typeof c.recipients === 'number') return c.recipients;
  if (Array.isArray(c.contacts)) return c.contacts.length;
  return 0;
}

function formatDate(iso?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function WaBroadcastsScreen() {
  const { data, loading, error, reload } = useApi<any>(() => waApi.campaigns());

  const list: Campaign[] = Array.isArray(data)
    ? data
    : data?.campaigns ?? data?.items ?? [];

  const [refreshing, setRefreshing] = useState(false);

  // Create modal state
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [template, setTemplate] = useState('');
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loadingTpl, setLoadingTpl] = useState(false);

  async function onRefresh() {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }

  async function loadTemplates() {
    setLoadingTpl(true);
    try {
      const res: any = await waApi.templates();
      const raw: Template[] = Array.isArray(res)
        ? res
        : res?.templates ?? res?.items ?? [];
      const approved = raw.filter(
        t => !t.status || String(t.status).toUpperCase() === 'APPROVED',
      );
      setTemplates(approved.length ? approved : raw);
    } catch {
      setTemplates([]);
    } finally {
      setLoadingTpl(false);
    }
  }

  function openCreate() {
    setName('');
    setTemplate('');
    setTemplates([]);
    setShowModal(true);
    loadTemplates();
  }

  function closeCreate() {
    if (saving) return;
    setShowModal(false);
  }

  async function submit() {
    if (!name.trim()) {
      Alert.alert('Name required', 'Give this broadcast a name.');
      return;
    }
    if (!template) {
      Alert.alert('Template required', 'Pick an approved template to send.');
      return;
    }
    setSaving(true);
    try {
      await waApi.createCampaign({
        name: name.trim(),
        template,
        templateName: template,
        audience: 'all',
      });
      setShowModal(false);
      await reload();
    } catch (e: any) {
      Alert.alert('Could not create', e?.message || 'Broadcast failed to send.');
    } finally {
      setSaving(false);
    }
  }

  // Summary tiles
  const totalCampaigns = list.length;
  const totalSent = list.reduce((sum, c) => sum + (Number(c.sent) || 0), 0);
  const totalDelivered = list.reduce(
    (sum, c) => sum + (Number(c.delivered) || 0),
    0,
  );

  const headerRight = <Btn title="New" icon="plus" onPress={openCreate} />;

  let body: React.ReactNode;
  if (loading) {
    body = <Loader />;
  } else if (error) {
    body = <ErrorState message={error} onRetry={reload} />;
  } else if (list.length === 0) {
    body = (
      <EmptyState
        icon="send"
        title="No broadcasts yet"
        text="Send a WhatsApp message to many contacts at once using an approved template."
        actionLabel="New broadcast"
        onAction={openCreate}
      />
    );
  } else {
    body = (
      <>
        <View style={styles.statsRow}>
          <StatTile icon="send" value={totalCampaigns} label="Campaigns" />
          <View style={{ width: 12 }} />
          <StatTile
            icon="check"
            value={totalSent.toLocaleString()}
            label="Messages sent"
            accent={colors.info}
            bg="#DBEAFE"
          />
          <View style={{ width: 12 }} />
          <StatTile
            icon="check-circle"
            value={totalDelivered.toLocaleString()}
            label="Delivered"
          />
        </View>

        <SectionLabel>Broadcasts</SectionLabel>

        {list.map((c, i) => {
          const sc = statusColors(c.status);
          const created = formatDate(c.createdAt);
          const recips = recipientCount(c);
          return (
            <Card key={c.id ?? String(i)}>
              <View style={styles.cardHead}>
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={styles.campaignName} numberOfLines={1}>
                    {c.name || 'Untitled broadcast'}
                  </Text>
                  <Text style={styles.campaignSub} numberOfLines={1}>
                    {(c.templateName || 'No template') +
                      ' · ' +
                      recips +
                      ' ' +
                      (recips === 1 ? 'recipient' : 'recipients')}
                  </Text>
                </View>
                <Badge label={sc.label} fg={sc.fg} bg={sc.bg} />
              </View>

              <View style={styles.metricsRow}>
                <Metric value={recips} label="Recipients" />
                <Metric value={Number(c.sent) || 0} label="Sent" />
                <Metric value={Number(c.delivered) || 0} label="Delivered" />
                <Metric
                  value={Number(c.failed) || 0}
                  label="Failed"
                  danger={(Number(c.failed) || 0) > 0}
                />
              </View>

              {!!created && (
                <View style={styles.metaRow}>
                  <FeatherIcon name="clock" size={12} color={colors.faint} />
                  <Text style={styles.metaText}>Created {created}</Text>
                </View>
              )}
            </Card>
          );
        })}
      </>
    );
  }

  return (
    <>
      <WaScreen
        title="Broadcasts"
        subtitle="Send approved templates to your contacts in bulk"
        headerRight={headerRight}
        onRefresh={onRefresh}
        refreshing={refreshing}>
        {body}
      </WaScreen>

      <Modal
        visible={showModal}
        transparent
        animationType="slide"
        onRequestClose={closeCreate}>
        <View style={styles.backdrop}>
          <TouchableOpacity
            style={styles.backdropTap}
            activeOpacity={1}
            onPress={closeCreate}
          />
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHead}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetTitle}>New broadcast</Text>
                <Text style={styles.sheetSub}>
                  Send an approved template to all your contacts.
                </Text>
              </View>
              <TouchableOpacity
                onPress={closeCreate}
                style={styles.closeBtn}
                activeOpacity={0.7}>
                <FeatherIcon name="x" size={20} color={colors.muted} />
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>Campaign name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. July offer blast"
              placeholderTextColor={colors.faint}
              style={styles.input}
            />

            <Text style={styles.fieldLabel}>Template</Text>
            {loadingTpl ? (
              <View style={styles.tplLoading}>
                <Loader />
              </View>
            ) : templates.length === 0 ? (
              <View style={styles.tplEmpty}>
                <FeatherIcon
                  name="alert-circle"
                  size={15}
                  color={colors.warning}
                />
                <Text style={styles.tplEmptyText}>
                  No approved templates. Create one under WhatsApp → Templates
                  first.
                </Text>
              </View>
            ) : (
              <View style={styles.tplList}>
                {templates.map((t, i) => {
                  const active = template === t.name;
                  return (
                    <TouchableOpacity
                      key={(t.name || '') + i}
                      activeOpacity={0.8}
                      onPress={() => setTemplate(t.name || '')}
                      style={[styles.tplRow, active && styles.tplRowActive]}>
                      <View
                        style={[
                          styles.tplRadio,
                          active && styles.tplRadioActive,
                        ]}>
                        {active && (
                          <FeatherIcon
                            name="check"
                            size={12}
                            color={colors.white}
                          />
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.tplName} numberOfLines={1}>
                          {t.name}
                        </Text>
                        <Text style={styles.tplMeta}>
                          {(t.language || 'en_US') +
                            (t.category ? ' · ' + t.category : '')}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            <Text style={styles.fieldLabel}>Audience</Text>
            <View style={styles.audience}>
              <FeatherIcon name="users" size={16} color={colors.primary} />
              <Text style={styles.audienceText}>All contacts</Text>
            </View>

            <Btn
              title="Create & send"
              icon="send"
              onPress={submit}
              loading={saving}
              disabled={templates.length === 0}
              style={{ marginTop: spacing.lg }}
            />
          </View>
        </View>
      </Modal>
    </>
  );
}

function Metric({
  value,
  label,
  danger,
}: {
  value: number;
  label: string;
  danger?: boolean;
}) {
  return (
    <View style={styles.metric}>
      <Text style={[styles.metricValue, danger && { color: colors.danger }]}>
        {value.toLocaleString()}
      </Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    marginBottom: 6,
  },

  cardHead: { flexDirection: 'row', alignItems: 'center' },
  campaignName: {
    fontSize: 15.5,
    fontWeight: '800',
    color: colors.heading,
    letterSpacing: -0.3,
  },
  campaignSub: {
    fontSize: 12.5,
    color: colors.muted,
    marginTop: 3,
    fontWeight: '500',
  },

  metricsRow: {
    flexDirection: 'row',
    marginTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
  },
  metric: { flex: 1, alignItems: 'flex-start' },
  metricValue: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.heading,
    letterSpacing: -0.3,
  },
  metricLabel: {
    fontSize: 11,
    color: colors.faint,
    marginTop: 2,
    fontWeight: '600',
  },

  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  metaText: { fontSize: 11.5, color: colors.faint, fontWeight: '500' },

  // Modal
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.45)' },
  backdropTap: { flex: 1 },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: 10,
    paddingBottom: 34,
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
  sheetHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 18,
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.heading,
    letterSpacing: -0.4,
  },
  sheetSub: {
    fontSize: 12.5,
    color: colors.muted,
    marginTop: 3,
    fontWeight: '500',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },

  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.faint,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 8,
    marginTop: 14,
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

  tplLoading: { paddingVertical: 4 },
  tplEmpty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: radius.md,
    padding: 12,
  },
  tplEmptyText: { flex: 1, fontSize: 12.5, color: '#92400E', fontWeight: '500' },

  tplList: { gap: 8 },
  tplRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 12,
    backgroundColor: colors.surface,
  },
  tplRowActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary50,
  },
  tplRadio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tplRadioActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  tplName: { fontSize: 14, fontWeight: '700', color: colors.heading },
  tplMeta: { fontSize: 11.5, color: colors.muted, marginTop: 2, fontWeight: '500' },

  audience: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: colors.primary100,
    backgroundColor: colors.primary50,
    borderRadius: radius.md,
    padding: 14,
  },
  audienceText: { fontSize: 14, fontWeight: '700', color: colors.primaryDark },
});
