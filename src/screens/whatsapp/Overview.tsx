/**
 * Leadnator mobile — WhatsApp Overview (dashboard).
 * Connection summary, key delivery metrics, quick actions and best-practice tips.
 */

import React from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { colors, radius, shadow, spacing } from '../../theme';
import { FeatherIcon } from '../../components/Icons';
import { waApi } from '../../api/whatsapp';
import {
  WaScreen,
  Card,
  SectionLabel,
  Loader,
  ErrorState,
  StatTile,
  Badge,
  ListRow,
  useApi,
} from './kit';

/** Coerce anything into a non-negative integer, falling back to 0. */
function num(v: any): number {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : 0;
}

/** Pull the first defined value across a list of candidate keys. */
function pick(obj: any, keys: string[]): any {
  if (!obj || typeof obj !== 'object') return undefined;
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null) return obj[k];
  }
  return undefined;
}

/** Compact large numbers (1,860 → "1,860", 12500 → "12.5k"). */
function fmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 10_000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return n.toLocaleString('en-US');
}

const QUICK_ACTIONS: { icon: string; title: string; subtitle: string; accent: string; bg: string }[] = [
  { icon: 'send', title: 'New broadcast', subtitle: 'Send an approved template to your audience', accent: colors.primary, bg: colors.primary50 },
  { icon: 'layers', title: 'Templates', subtitle: 'Create and submit Meta-approved messages', accent: '#7C3AED', bg: '#F5F3FF' },
  { icon: 'inbox', title: 'Team inbox', subtitle: 'Reply to conversations with your team', accent: colors.info, bg: '#EFF6FF' },
  { icon: 'users', title: 'Contacts', subtitle: 'Manage subscribers, opt-ins and segments', accent: colors.warning, bg: '#FFFBEB' },
  { icon: 'zap', title: 'Automation', subtitle: 'Trigger messages from CRM events', accent: '#DB2777', bg: '#FDF2F8' },
];

const TIPS: string[] = [
  'Templates need Meta approval before you can broadcast — submit early and keep the wording close to what you plan to send.',
  'Outside the 24-hour customer service window you can only reach a contact with an approved template, so time your follow-ups.',
  'Only message people who opted in. Clean opt-in lists protect your number quality rating and keep delivery high.',
];

export default function WaOverviewScreen() {
  const {
    data: status,
    loading: statusLoading,
    error: statusError,
    reload: reloadStatus,
  } = useApi<any>(() => waApi.status());

  const {
    data: stats,
    loading: statsLoading,
    error: statsError,
    reload: reloadStats,
  } = useApi<any>(() => waApi.stats());

  const loading = statusLoading || statsLoading;
  const error = statusError || statsError;

  const reloadAll = () => {
    reloadStatus();
    reloadStats();
  };

  // ---- Connection shape (defensive) ----
  const connected = !!pick(status, ['connected', 'isConnected', 'active']);
  const bizName =
    pick(status, ['name', 'businessName', 'verifiedName', 'displayName']) || 'WhatsApp Business';
  const number = pick(status, ['number', 'phone', 'displayPhoneNumber', 'phoneNumber']);

  // ---- Stats shape (may be flat or nested under a common key) ----
  const st = stats?.stats || stats?.totals || stats?.data || stats || {};
  const sent = num(pick(st, ['sent', 'messagesSent', 'totalSent']));
  const delivered = num(pick(st, ['delivered', 'messagesDelivered']));
  const read = num(pick(st, ['read', 'messagesRead', 'seen']));
  const replied = num(pick(st, ['replied', 'replies', 'responses']));
  const contacts = num(pick(st, ['contacts', 'totalContacts', 'subscribers']));
  const templates = num(pick(st, ['templates', 'totalTemplates']));

  const TILES: { icon: string; value: string; label: string; accent: string; bg: string }[] = [
    { icon: 'send', value: fmt(sent), label: 'Messages sent', accent: colors.primary, bg: colors.primary50 },
    { icon: 'check', value: fmt(delivered), label: 'Delivered', accent: colors.info, bg: '#EFF6FF' },
    { icon: 'eye', value: fmt(read), label: 'Read', accent: colors.warning, bg: '#FFFBEB' },
    { icon: 'message-circle', value: fmt(replied), label: 'Replied', accent: '#7C3AED', bg: '#F5F3FF' },
    { icon: 'users', value: fmt(contacts), label: 'Contacts', accent: '#DB2777', bg: '#FDF2F8' },
    { icon: 'layers', value: fmt(templates), label: 'Templates', accent: colors.primaryDark, bg: colors.primary100 },
  ];

  const openMenuHint = () =>
    Alert.alert('WhatsApp', 'Open this from the menu (hamburger).');

  return (
    <WaScreen
      title="WhatsApp"
      subtitle="Reach customers where they actually reply"
      onRefresh={reloadAll}
      refreshing={loading}>
      {loading && !status && !stats ? (
        <Loader />
      ) : error && !status && !stats ? (
        <ErrorState message={error} onRetry={reloadAll} />
      ) : (
        <>
          {/* Connection hero */}
          <Card style={styles.hero}>
            <View style={styles.heroTop}>
              <View style={styles.heroIcon}>
                <FeatherIcon name="message-circle" size={24} color={colors.white} />
              </View>
              {connected ? (
                <Badge label="Connected" fg={colors.primaryDark} bg={colors.white} />
              ) : (
                <Badge label="Not connected" fg={colors.white} bg="rgba(255,255,255,0.22)" />
              )}
            </View>

            {connected ? (
              <>
                <Text style={styles.heroTitle} numberOfLines={1}>
                  {bizName}
                </Text>
                <Text style={styles.heroSub}>
                  {number
                    ? `Sending from ${number}`
                    : 'Your business account is live and ready to send.'}
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.heroTitle}>Not connected</Text>
                <Text style={styles.heroSub}>
                  Connect your WhatsApp Business account from Settings to start
                  sending broadcasts and replying in the team inbox.
                </Text>
              </>
            )}
          </Card>

          {/* Metrics */}
          <SectionLabel>Performance</SectionLabel>
          <View style={styles.gridWrap}>
            {[0, 2, 4].map(row => (
              <View style={styles.gridRow} key={row}>
                {TILES.slice(row, row + 2).map(t => (
                  <StatTile
                    key={t.label}
                    icon={t.icon}
                    value={t.value}
                    label={t.label}
                    accent={t.accent}
                    bg={t.bg}
                  />
                ))}
              </View>
            ))}
          </View>

          {/* Quick actions */}
          <SectionLabel>Quick actions</SectionLabel>
          <Card style={styles.actionsCard}>
            {QUICK_ACTIONS.map((a, i) => (
              <View key={a.title}>
                <ListRow
                  icon={a.icon}
                  accent={a.accent}
                  accentBg={a.bg}
                  title={a.title}
                  subtitle={a.subtitle}
                  onPress={openMenuHint}
                  right={
                    <FeatherIcon name="chevron-right" size={18} color={colors.faint} />
                  }
                />
                {i < QUICK_ACTIONS.length - 1 && <View style={styles.divider} />}
              </View>
            ))}
          </Card>

          {/* Tips */}
          <SectionLabel>Best practices</SectionLabel>
          <Card>
            <View style={styles.tipsHead}>
              <FeatherIcon name="info" size={16} color={colors.primary} />
              <Text style={styles.tipsTitle}>Keep delivery high</Text>
            </View>
            {TIPS.map((tip, i) => (
              <View style={styles.tipRow} key={i}>
                <View style={styles.tipDot} />
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </Card>
        </>
      )}
    </WaScreen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    ...shadow.green,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  heroIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.20)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: -0.4,
  },
  heroSub: {
    fontSize: 13.5,
    color: 'rgba(255,255,255,0.92)',
    marginTop: 5,
    lineHeight: 20,
    fontWeight: '500',
  },

  gridWrap: {
    paddingHorizontal: spacing.lg,
    marginBottom: 12,
    gap: 12,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 12,
  },

  actionsCard: {
    paddingVertical: 4,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 54,
  },

  tipsHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  tipsTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: colors.heading,
  },
  tipRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  tipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
    marginTop: 7,
  },
  tipText: {
    flex: 1,
    fontSize: 13,
    color: colors.body,
    lineHeight: 19,
    fontWeight: '500',
  },
});
