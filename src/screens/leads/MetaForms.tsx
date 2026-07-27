/**
 * Leadnator mobile — LEADS ▸ Meta Form Leads.
 *
 * Leads captured from Facebook / Instagram lead ads. Mirrors the web page
 * frontend/src/leads/meta-forms/MetaForms.jsx, which:
 *   • GET /meta/status                      → { connected }
 *   • GET /meta/lead-forms/all              → { pages: [{ page, forms }] }
 *   • GET /meta/lead-forms/:formId/leads    → { leads: { data: [...] } }
 * Forms are the grouping unit; tapping a form loads & expands its recent leads.
 */

import React, { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { colors, radius, shadow, spacing } from '../../theme';
import { FeatherIcon } from '../../components/Icons';
import { leadsApi, api } from '../../api/leads';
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

/* ------------------------------------------------------------------ types */

type MetaLead = {
  id: string;
  created_time?: string;
  ad_name?: string;
  field_data?: { name: string; values?: string[] }[];
};

type MetaForm = {
  id: string;
  name?: string;
  status?: string;
  leads_count?: number;
  created_time?: string;
  _pageName?: string;
  _pageId?: string;
};

type FormsResult = { connected: boolean; forms: MetaForm[]; pages: number };

/* -------------------------------------------------------------- helpers */

/** Pull a value out of a Meta lead's field_data by trying several key names. */
function fieldValue(lead: MetaLead, keys: string[]): string {
  const fd = lead.field_data || [];
  for (const k of keys) {
    const row = fd.find(f => String(f.name).toLowerCase() === k);
    if (row?.values?.[0]) return row.values[0];
  }
  return '';
}

function leadName(l: MetaLead): string {
  return fieldValue(l, ['full_name', 'full name', 'first_name']) || 'Unnamed lead';
}
function leadContact(l: MetaLead): string {
  return (
    fieldValue(l, ['phone_number', 'phone']) ||
    fieldValue(l, ['email']) ||
    'No contact provided'
  );
}

function isToday(iso?: string): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return false;
  const n = new Date();
  return (
    d.getDate() === n.getDate() &&
    d.getMonth() === n.getMonth() &&
    d.getFullYear() === n.getFullYear()
  );
}

function timeAgo(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

/** True when an error means "Meta isn't connected" rather than a real failure. */
function isNotConnected(e: unknown): boolean {
  const status = (e as any)?.status;
  if (status === 401 || status === 403) return true;
  const msg = String((e as any)?.message || '').toLowerCase();
  return msg.includes('not connected') || msg.includes('connect meta');
}

/* ------------------------------------------------------------------ data */

async function fetchMetaForms(): Promise<FormsResult> {
  // 1) Connection gate — a 403/not-connected here means "show EmptyState".
  try {
    const s: any = await api.get('/meta/status');
    if (!s || !s.connected) return { connected: false, forms: [], pages: 0 };
  } catch (e) {
    if (isNotConnected(e)) return { connected: false, forms: [], pages: 0 };
    throw e;
  }

  // 2) All pages + their lead forms.
  let res: any;
  try {
    res = await api.get('/meta/lead-forms/all');
  } catch (e) {
    if (isNotConnected(e)) return { connected: false, forms: [], pages: 0 };
    throw e;
  }

  const pages: any[] = Array.isArray(res?.pages) ? res.pages : [];
  const forms: MetaForm[] = pages.flatMap((p: any) =>
    (Array.isArray(p?.forms) ? p.forms : []).map((f: any) => ({
      ...f,
      _pageName: p?.page?.name || 'Facebook Page',
      _pageId: p?.page?.id || '',
    })),
  );
  return { connected: true, forms, pages: pages.length };
}

/* ------------------------------------------------------------------ screen */

export default function LeadsMetaFormsScreen() {
  const { data, loading, error, reload } = useApi<FormsResult>(fetchMetaForms, []);
  const [refreshing, setRefreshing] = useState(false);

  // Lazily-loaded leads, keyed by form id.
  const [leadsByForm, setLeadsByForm] = useState<Record<string, MetaLead[]>>({});
  const [expanded, setExpanded] = useState<string | null>(null);
  const [loadingForm, setLoadingForm] = useState<string | null>(null);

  const forms = data?.forms || [];

  const stats = useMemo(() => {
    const totalLeads = forms.reduce((sum, f) => sum + (Number(f.leads_count) || 0), 0);
    const loaded = Object.values(leadsByForm).flat();
    const newToday = loaded.filter(l => isToday(l.created_time)).length;
    return { totalLeads, formsConnected: forms.length, newToday };
  }, [forms, leadsByForm]);

  async function loadFormLeads(form: MetaForm) {
    setLoadingForm(form.id);
    try {
      const res: any = await api.get(
        `/meta/lead-forms/${form.id}/leads`,
        form._pageId ? { pageId: form._pageId } : undefined,
      );
      const list: MetaLead[] = Array.isArray(res?.leads?.data)
        ? res.leads.data
        : Array.isArray(res?.leads)
        ? res.leads
        : Array.isArray(res)
        ? res
        : [];
      setLeadsByForm(prev => ({ ...prev, [form.id]: list }));
    } catch (e) {
      Alert.alert(
        'Could not sync leads',
        e instanceof Error ? e.message : 'Please try again in a moment.',
      );
      setLeadsByForm(prev => ({ ...prev, [form.id]: [] }));
    } finally {
      setLoadingForm(null);
    }
  }

  function toggleForm(form: MetaForm) {
    if (expanded === form.id) {
      setExpanded(null);
      return;
    }
    setExpanded(form.id);
    if (!leadsByForm[form.id]) loadFormLeads(form);
  }

  async function onRefresh() {
    setRefreshing(true);
    setLeadsByForm({});
    setExpanded(null);
    await reload();
    setRefreshing(false);
  }

  /* --- gated body -------------------------------------------------- */

  let body: React.ReactNode;
  if (loading) {
    body = <Loader />;
  } else if (error) {
    body = <ErrorState message={error} onRetry={reload} />;
  } else if (!data?.connected || forms.length === 0) {
    // Not connected OR connected-but-no-forms → same friendly empty copy.
    body = (
      <EmptyState
        icon="target"
        title="No Meta form leads"
        text="Leads from your Facebook & Instagram lead ads will appear here automatically once connected."
      />
    );
  } else {
    body = (
      <>
        <View style={styles.statRow}>
          <StatTile
            icon="users"
            value={stats.totalLeads}
            label="Meta-form leads"
          />
          <View style={{ width: 12 }} />
          <StatTile
            icon="file-text"
            value={stats.formsConnected}
            label="Forms connected"
            accent={colors.info}
            bg="#EFF6FF"
          />
          <View style={{ width: 12 }} />
          <StatTile
            icon="zap"
            value={stats.newToday}
            label="New today"
            accent={colors.warning}
            bg="#FFFBEB"
          />
        </View>

        <SectionLabel>Lead forms</SectionLabel>

        {forms.map(form => {
          const isOpen = expanded === form.id;
          const active = String(form.status || '').toUpperCase() === 'ACTIVE';
          const leads = leadsByForm[form.id] || [];
          const busy = loadingForm === form.id;
          return (
            <Card key={form.id} style={styles.formCard}>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => toggleForm(form)}
                style={styles.formHead}>
                <View style={styles.formIcon}>
                  <FeatherIcon name="target" size={19} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.formName} numberOfLines={1}>
                    {form.name || 'Untitled form'}
                  </Text>
                  <Text style={styles.formPage} numberOfLines={1}>
                    {form._pageName} · {Number(form.leads_count) || 0} lead
                    {Number(form.leads_count) === 1 ? '' : 's'}
                  </Text>
                </View>
                <View style={styles.formRight}>
                  <Badge
                    label={active ? 'Active' : (form.status || 'Paused').toLowerCase()}
                    fg={active ? colors.primaryDark : colors.muted}
                    bg={active ? colors.primary100 : '#F1F5F9'}
                  />
                  <FeatherIcon
                    name={isOpen ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color={colors.faint}
                  />
                </View>
              </TouchableOpacity>

              {isOpen && (
                <View style={styles.leadsWrap}>
                  {busy ? (
                    <View style={styles.inlineLoad}>
                      <Loader />
                    </View>
                  ) : leads.length === 0 ? (
                    <Text style={styles.noLeads}>
                      No leads submitted for this form yet.
                    </Text>
                  ) : (
                    leads.slice(0, 25).map((l, i) => (
                      <View
                        key={l.id || i}
                        style={[
                          styles.leadRow,
                          i === leads.slice(0, 25).length - 1 && styles.leadRowLast,
                        ]}>
                        <View style={styles.leadAvatar}>
                          <Text style={styles.leadInitial}>
                            {leadName(l).charAt(0).toUpperCase()}
                          </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.leadName} numberOfLines={1}>
                            {leadName(l)}
                          </Text>
                          <Text style={styles.leadContact} numberOfLines={1}>
                            {leadContact(l)}
                          </Text>
                        </View>
                        <View style={styles.leadMeta}>
                          <Badge label="Meta" fg="#1877F2" bg="#E7F0FE" />
                          {!!timeAgo(l.created_time) && (
                            <Text style={styles.leadTime}>
                              {timeAgo(l.created_time)}
                            </Text>
                          )}
                        </View>
                      </View>
                    ))
                  )}
                </View>
              )}
            </Card>
          );
        })}
      </>
    );
  }

  return (
    <WaScreen
      title="Meta Form Leads"
      subtitle="People who submitted your Facebook & Instagram lead ads"
      onRefresh={onRefresh}
      refreshing={refreshing}>
      {body}
    </WaScreen>
  );
}

/* ------------------------------------------------------------------ styles */

const styles = StyleSheet.create({
  statRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    marginBottom: 6,
  },

  formCard: { padding: 0, overflow: 'hidden' },
  formHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: spacing.md,
  },
  formIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: colors.primary50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formName: { fontSize: 15, fontWeight: '700', color: colors.heading },
  formPage: { fontSize: 12.5, color: colors.muted, marginTop: 2, fontWeight: '500' },
  formRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },

  leadsWrap: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.md,
    backgroundColor: '#FbFcFd',
  },
  inlineLoad: { paddingVertical: 8 },
  noLeads: {
    fontSize: 13,
    color: colors.muted,
    fontWeight: '500',
    textAlign: 'center',
    paddingVertical: 22,
  },

  leadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  leadRowLast: { borderBottomWidth: 0 },
  leadAvatar: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primary100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leadInitial: { fontSize: 15, fontWeight: '800', color: colors.primaryDark },
  leadName: { fontSize: 14, fontWeight: '700', color: colors.heading },
  leadContact: { fontSize: 12.5, color: colors.muted, marginTop: 2, fontWeight: '500' },
  leadMeta: { alignItems: 'flex-end', gap: 5 },
  leadTime: { fontSize: 11, color: colors.faint, fontWeight: '600' },
});
