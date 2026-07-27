/**
 * Leadnator mobile — WhatsApp Settings.
 * Connection status, WABA phone numbers, and webhook credentials.
 * WhatsApp is linked on the web dashboard via Meta Embedded Signup; this
 * screen mirrors that connection and lets you manage numbers + the webhook.
 */

import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { FeatherIcon } from '../../components/Icons';
import { waApi } from '../../api/whatsapp';
import {
  WaScreen,
  Card,
  SectionLabel,
  Loader,
  Badge,
  Btn,
  ListRow,
  useApi,
} from './kit';

type QualityKey = 'GREEN' | 'YELLOW' | 'RED';

const QUALITY_COLORS: Record<QualityKey, { fg: string; bg: string }> = {
  GREEN: { fg: colors.primaryDark, bg: colors.primary100 },
  YELLOW: { fg: '#B45309', bg: '#FEF3C7' },
  RED: { fg: '#B91C1C', bg: '#FEE2E2' },
};

function isVerified(v?: string): boolean {
  return String(v || '').toUpperCase() === 'VERIFIED';
}

/** Small muted note shown when an independent section's fetch failed. */
function CouldntLoad({ label }: { label: string }) {
  return (
    <View style={styles.inlineNote}>
      <FeatherIcon name="alert-circle" size={15} color={colors.faint} />
      <Text style={styles.inlineNoteText}>Couldn't load {label}.</Text>
    </View>
  );
}

/** A tappable monospace credential row — taps "copy" (shows an Alert). */
function MonoRow({ label, value }: { label: string; value: string }) {
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() =>
        Alert.alert('Copied to clipboard', value, [{ text: 'OK' }])
      }
      style={styles.monoRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.monoLabel}>{label}</Text>
        <Text style={styles.monoValue} numberOfLines={2}>
          {value}
        </Text>
      </View>
      <FeatherIcon name="copy" size={16} color={colors.faint} />
    </TouchableOpacity>
  );
}

export default function WaSettingsScreen() {
  const st = useApi<any>(() => waApi.status());
  const nums = useApi<any>(() => waApi.numbers());
  const hook = useApi<any>(() => waApi.webhook());

  const [disconnecting, setDisconnecting] = useState(false);
  const [activating, setActivating] = useState<string | null>(null);
  const [rotating, setRotating] = useState(false);

  const reloadAll = () => {
    st.reload();
    nums.reload();
    hook.reload();
  };

  // ---- Connection ----
  const conn = st.data?.connection ?? st.data ?? {};
  const connected = st.data?.connected ?? !!(conn.businessAccountId || conn.wabaId);
  const wabaId = conn.businessAccountId || conn.wabaId || conn.waba_id || '';
  const wabaName = conn.wabaName || conn.name || conn.verifiedName || '';
  const businessName = conn.businessName || '';

  // ---- Numbers ----
  const list: any[] = Array.isArray(nums.data)
    ? nums.data
    : nums.data?.numbers ?? nums.data?.items ?? [];
  const activeId = String(
    nums.data?.activePhoneNumberId ?? conn.phoneNumberId ?? '',
  );

  // ---- Webhook ----
  const callbackUrl = hook.data?.callbackUrl || hook.data?.url || '';
  const verifyToken = hook.data?.verifyToken || hook.data?.verify_token || '';

  const allLoading =
    st.loading && nums.loading && hook.loading && !st.data && !nums.data && !hook.data;

  // ---- Actions ----
  const onDisconnect = () => {
    Alert.alert(
      'Disconnect WhatsApp',
      "You'll need to reconnect via Meta Embedded Signup on the web dashboard before you can send again.",
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Disconnect',
          style: 'destructive',
          onPress: async () => {
            setDisconnecting(true);
            try {
              await waApi.disconnect();
              reloadAll();
            } catch (e) {
              Alert.alert(
                'Could not disconnect',
                e instanceof Error ? e.message : 'Please try again.',
              );
            } finally {
              setDisconnecting(false);
            }
          },
        },
      ],
    );
  };

  const onOpenWebToConnect = () => {
    Alert.alert(
      'Connect on the web',
      'WhatsApp is connected through Meta Embedded Signup on your Leadnator web dashboard. Open Leadnator on a browser → WhatsApp → Settings, then follow the "Connect WhatsApp" flow. Once linked, it appears here automatically.',
      [{ text: 'Got it' }],
    );
  };

  const onSetActive = (id: string, label: string) => {
    setActivating(id);
    (async () => {
      try {
        await waApi.setActiveNumber(id);
        nums.reload();
      } catch (e) {
        Alert.alert(
          'Could not switch number',
          e instanceof Error ? e.message : `Failed to activate ${label}.`,
        );
      } finally {
        setActivating(null);
      }
    })();
  };

  const onRotateToken = () => {
    Alert.alert(
      'Rotate verify token',
      'A new verify token will be generated. You must paste it into your Meta dashboard and re-verify the webhook, or incoming messages will stop.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Rotate',
          style: 'destructive',
          onPress: async () => {
            setRotating(true);
            try {
              await waApi.rotateVerifyToken();
              hook.reload();
            } catch (e) {
              Alert.alert(
                'Could not rotate token',
                e instanceof Error ? e.message : 'Please try again.',
              );
            } finally {
              setRotating(false);
            }
          },
        },
      ],
    );
  };

  if (allLoading) {
    return (
      <WaScreen title="WhatsApp Settings" subtitle="Connection, numbers & webhook">
        <Loader />
      </WaScreen>
    );
  }

  return (
    <WaScreen
      title="WhatsApp Settings"
      subtitle="Connection, numbers & webhook"
      onRefresh={reloadAll}
      refreshing={st.loading || nums.loading || hook.loading}>
      {/* ---------- CONNECTION ---------- */}
      <SectionLabel>Connection</SectionLabel>
      {st.error && !st.data ? (
        <Card>
          <CouldntLoad label="connection status" />
          <Btn
            title="Try again"
            variant="secondary"
            onPress={st.reload}
            style={{ marginTop: 12 }}
          />
        </Card>
      ) : connected ? (
        <Card>
          <View style={styles.connHead}>
            <View style={styles.brandChip}>
              <FeatherIcon name="message-circle" size={22} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.connName} numberOfLines={1}>
                {wabaName || businessName || 'WhatsApp Business'}
              </Text>
              {!!businessName && wabaName !== businessName && (
                <Text style={styles.connSub} numberOfLines={1}>
                  {businessName}
                </Text>
              )}
            </View>
            <Badge label="Connected" fg={colors.primaryDark} bg={colors.primary100} />
          </View>

          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>WABA ID</Text>
            <Text style={styles.metaValueMono} numberOfLines={1}>
              {wabaId || '—'}
            </Text>
          </View>
          {!!businessName && (
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Business</Text>
              <Text style={styles.metaValue} numberOfLines={1}>
                {businessName}
              </Text>
            </View>
          )}

          <Btn
            title="Disconnect"
            icon="log-out"
            variant="danger"
            loading={disconnecting}
            onPress={onDisconnect}
            style={{ marginTop: 14 }}
          />
        </Card>
      ) : (
        <Card>
          <View style={styles.gateIconWrap}>
            <FeatherIcon name="link" size={26} color={colors.primary} />
          </View>
          <Text style={styles.gateTitle}>Not connected</Text>
          <Text style={styles.gateText}>
            WhatsApp is connected through Meta Embedded Signup on the Leadnator web
            dashboard. Once you complete the connect flow there, your account and
            numbers appear here automatically.
          </Text>
          <View style={styles.gateNote}>
            <FeatherIcon name="monitor" size={15} color={colors.muted} />
            <Text style={styles.gateNoteText}>Connected on web</Text>
          </View>
          <Btn
            title="Open web to connect"
            icon="external-link"
            variant="secondary"
            onPress={onOpenWebToConnect}
            style={{ marginTop: 14 }}
          />
        </Card>
      )}

      {/* ---------- PHONE NUMBERS ---------- */}
      <SectionLabel>Phone numbers</SectionLabel>
      {nums.error && !nums.data ? (
        <Card>
          <CouldntLoad label="phone numbers" />
        </Card>
      ) : list.length === 0 ? (
        <Card>
          <Text style={styles.gateText}>
            No phone numbers found on this WhatsApp Business account.
          </Text>
        </Card>
      ) : (
        <Card style={styles.listCard}>
          {list.map((n, i) => {
            const id = String(n.id ?? n.phoneNumberId ?? '');
            const active = !!id && id === activeId;
            const phone = n.display_phone_number || n.phoneNumber || 'Unknown number';
            const name = n.verified_name || n.verifiedName || 'WhatsApp number';
            const q = String(n.quality_rating || '').toUpperCase() as QualityKey;
            const qc = QUALITY_COLORS[q];
            const verified = isVerified(n.code_verification_status);
            return (
              <View key={id || i}>
                <View style={styles.numRow}>
                  <ListRow
                    icon="phone"
                    accent={active ? colors.primary : colors.muted}
                    accentBg={active ? colors.primary50 : colors.bg}
                    title={name}
                    subtitle={phone}
                    right={
                      active ? (
                        <View style={styles.activeCheck}>
                          <FeatherIcon
                            name="check-circle"
                            size={20}
                            color={colors.primary}
                          />
                        </View>
                      ) : undefined
                    }
                  />
                  <View style={styles.badgeRow}>
                    {qc && <Badge label={q} fg={qc.fg} bg={qc.bg} />}
                    {verified && (
                      <Badge
                        label="Verified"
                        fg={colors.primaryDark}
                        bg={colors.primary100}
                      />
                    )}
                    {active && (
                      <Badge label="Active" fg={colors.info} bg="#E0F2FE" />
                    )}
                    <View style={{ flex: 1 }} />
                    {!active && (
                      <Btn
                        title="Set active"
                        variant="secondary"
                        loading={activating === id}
                        onPress={() => onSetActive(id, phone)}
                        style={styles.setActiveBtn}
                      />
                    )}
                  </View>
                </View>
                {i < list.length - 1 && <View style={styles.divider} />}
              </View>
            );
          })}
        </Card>
      )}

      {/* ---------- WEBHOOK ---------- */}
      <SectionLabel>Webhook</SectionLabel>
      {hook.error && !hook.data ? (
        <Card>
          <CouldntLoad label="webhook settings" />
        </Card>
      ) : (
        <Card>
          <Text style={styles.gateText}>
            Paste these into your Meta app dashboard → WhatsApp → Configuration to
            receive incoming messages and status updates. Tap a value to copy it.
          </Text>

          <MonoRow label="Callback URL" value={callbackUrl || '—'} />
          <MonoRow label="Verify token" value={verifyToken || '—'} />

          <Btn
            title="Rotate verify token"
            icon="refresh-cw"
            variant="secondary"
            loading={rotating}
            onPress={onRotateToken}
            style={{ marginTop: 14 }}
          />
        </Card>
      )}
    </WaScreen>
  );
}

const styles = StyleSheet.create({
  inlineNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inlineNoteText: {
    fontSize: 13.5,
    color: colors.muted,
    fontWeight: '500',
  },

  // Connection
  connHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 6,
  },
  brandChip: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: colors.primary50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  connName: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.heading,
    letterSpacing: -0.3,
  },
  connSub: {
    fontSize: 12.5,
    color: colors.muted,
    marginTop: 2,
    fontWeight: '500',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 10,
  },
  metaLabel: {
    fontSize: 12.5,
    color: colors.muted,
    fontWeight: '600',
  },
  metaValue: {
    flex: 1,
    textAlign: 'right',
    fontSize: 13.5,
    color: colors.heading,
    fontWeight: '700',
  },
  metaValueMono: {
    flex: 1,
    textAlign: 'right',
    fontSize: 13,
    color: colors.heading,
    fontWeight: '700',
    fontFamily: 'monospace',
  },

  // Not-connected gate
  gateIconWrap: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: colors.primary50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  gateTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.heading,
    marginBottom: 6,
  },
  gateText: {
    fontSize: 13.5,
    color: colors.muted,
    lineHeight: 20,
    fontWeight: '500',
  },
  gateNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 12,
    backgroundColor: colors.bg,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  gateNoteText: {
    fontSize: 12.5,
    color: colors.muted,
    fontWeight: '700',
  },

  // Numbers
  listCard: {
    paddingVertical: 4,
  },
  numRow: {
    paddingVertical: 6,
  },
  activeCheck: {
    marginLeft: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
    marginLeft: 54,
  },
  setActiveBtn: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: radius.sm,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 54,
    marginVertical: 4,
  },

  // Webhook
  monoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 12,
  },
  monoLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.faint,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  monoValue: {
    fontSize: 13,
    color: colors.heading,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
});
