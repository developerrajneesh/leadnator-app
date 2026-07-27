/**
 * Leadnator mobile — WhatsApp Team Inbox.
 *
 * Two internal views driven by local state:
 *   • LIST   (openPhone === null) — searchable list of conversations.
 *   • THREAD (openPhone set)      — chat bubbles + composer for one contact.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow, spacing } from '../../theme';
import { FeatherIcon } from '../../components/Icons';
import { waApi } from '../../api/whatsapp';
import {
  WaScreen,
  Loader,
  ErrorState,
  EmptyState,
  useApi,
} from './kit';

/* ------------------------------------------------------------------ helpers */

// Stable, pleasant avatar colour derived from the contact key so each person
// keeps the same colour across renders.
const AVATAR_COLORS = [
  '#16A34A', '#0EA5E9', '#8B5CF6', '#EC4899',
  '#F59E0B', '#14B8A6', '#6366F1', '#EF4444',
  '#0D9488', '#DB2777',
];
function colorFor(key: string = ''): string {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}
function initials(name: string = ''): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return parts
    .map(p => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function timeShort(ts?: string | number): string {
  if (!ts) return '';
  const d = new Date(ts);
  if (isNaN(d.getTime())) return '';
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  const yest = new Date();
  yest.setDate(now.getDate() - 1);
  if (isToday) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  if (d.toDateString() === yest.toDateString()) return 'Yesterday';
  if (now.getTime() - d.getTime() < 7 * 86400000) {
    return d.toLocaleDateString([], { weekday: 'short' });
  }
  return d.toLocaleDateString([], { day: 'numeric', month: 'short' });
}
function bubbleTime(ts?: string | number): string {
  if (!ts) return '';
  const d = new Date(ts);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Normalises a raw conversation record into the shape the UI wants.
type Convo = {
  phone: string;
  name: string;
  lastMessage: string;
  lastTs?: string | number;
  unread: number;
  outbound: boolean;
};
function normalizeConvo(c: any): Convo {
  const phone = c?.phone ?? c?.wa_id ?? c?.waId ?? c?.id ?? '';
  return {
    phone: String(phone),
    name: c?.name || c?.contactName || String(phone),
    lastMessage: c?.lastMessage ?? c?.last_message ?? c?.preview ?? '',
    lastTs: c?.lastTs ?? c?.timestamp ?? c?.updatedAt ?? c?.updated_at ?? c?.ts,
    unread: Number(c?.unread ?? c?.unreadCount ?? c?.unread_count ?? 0) || 0,
    outbound:
      (c?.lastDirection ?? c?.last_direction) === 'outbound' ||
      (c?.lastDirection ?? c?.last_direction) === 'out',
  };
}

// Normalises a raw message record. `out` = sent by the business.
type Msg = {
  id: string;
  text: string;
  ts?: string | number;
  out: boolean;
};
function normalizeMsg(m: any, idx: number): Msg {
  const dir = m?.direction ?? m?.from;
  const out =
    m?.fromMe === true ||
    dir === 'outbound' ||
    dir === 'out' ||
    dir === 'me' ||
    m?.from === 'me';
  return {
    id: String(m?.id ?? m?.messageId ?? m?.ts ?? idx),
    text: m?.text ?? m?.body ?? m?.message ?? '',
    ts: m?.ts ?? m?.timestamp ?? m?.createdAt ?? m?.created_at,
    out,
  };
}

/* --------------------------------------------------------------- avatar dot */

function Avatar({ name, phone, size = 46 }: { name: string; phone: string; size?: number }) {
  const bg = colorFor(phone || name);
  return (
    <View
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: bg },
      ]}>
      <Text style={[styles.avatarText, { fontSize: size * 0.38 }]}>
        {initials(name)}
      </Text>
    </View>
  );
}

/* ================================================================ LIST VIEW */

function ConversationList({ onOpen }: { onOpen: (phone: string, name: string) => void }) {
  const { data, loading, error, reload } = useApi(() => waApi.conversations());
  const [query, setQuery] = useState('');

  const convos: Convo[] = useMemo(() => {
    const raw = Array.isArray(data)
      ? data
      : ((data as any)?.conversations ?? (data as any)?.items ?? []);
    const list = (raw as any[]).map(normalizeConvo).filter(c => c.phone);
    return list.sort(
      (a, b) => new Date(b.lastTs || 0).getTime() - new Date(a.lastTs || 0).getTime(),
    );
  }, [data]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return convos;
    return convos.filter(
      c => c.name.toLowerCase().includes(q) || c.phone.includes(q),
    );
  }, [convos, query]);

  const subtitle = `${convos.length} conversation${convos.length === 1 ? '' : 's'}`;

  const renderRow = (c: Convo) => {
    const unread = c.unread > 0;
    return (
      <TouchableOpacity
        key={c.phone}
        activeOpacity={0.7}
        onPress={() => onOpen(c.phone, c.name)}
        style={styles.convoRow}>
        <Avatar name={c.name} phone={c.phone} />
        <View style={styles.convoBody}>
          <View style={styles.convoTopRow}>
            <Text style={[styles.convoName, unread && styles.convoNameUnread]} numberOfLines={1}>
              {c.name}
            </Text>
            <Text style={[styles.convoTime, unread && styles.convoTimeUnread]}>
              {timeShort(c.lastTs)}
            </Text>
          </View>
          <View style={styles.convoBottomRow}>
            <Text
              style={[styles.convoPreview, unread && styles.convoPreviewUnread]}
              numberOfLines={1}>
              {c.outbound && <Text style={styles.convoYou}>You: </Text>}
              {c.lastMessage || 'No messages yet'}
            </Text>
            {unread && (
              <View style={styles.unreadPill}>
                <Text style={styles.unreadPillText}>
                  {c.unread > 99 ? '99+' : c.unread}
                </Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <WaScreen
      title="Team Inbox"
      subtitle={subtitle}
      onRefresh={reload}
      refreshing={loading}>
      {/* Search */}
      <View style={styles.searchWrap}>
        <FeatherIcon name="search" size={18} color={colors.faint} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search name or number"
          placeholderTextColor={colors.faint}
          style={styles.searchInput}
          returnKeyType="search"
          autoCapitalize="none"
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => setQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <FeatherIcon name="x" size={17} color={colors.faint} />
          </TouchableOpacity>
        )}
      </View>

      {loading && convos.length === 0 ? (
        <Loader />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : filtered.length === 0 ? (
        query.trim() ? (
          <EmptyState
            icon="search"
            title="No matches"
            text={`No conversations match "${query.trim()}".`}
          />
        ) : (
          <EmptyState
            icon="message-circle"
            title="No conversations"
            text="Incoming WhatsApp messages from your customers will appear here."
          />
        )
      ) : (
        <View style={styles.listCard}>
          {filtered.map((c, i) => (
            <View key={c.phone}>
              {i > 0 && <View style={styles.divider} />}
              {renderRow(c)}
            </View>
          ))}
        </View>
      )}
    </WaScreen>
  );
}

/* ============================================================== THREAD VIEW */

function ThreadView({
  phone,
  name,
  onBack,
}: {
  phone: string;
  name: string;
  onBack: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [contactName, setContactName] = useState(name);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const scrollToEnd = useCallback((animated = true) => {
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated }));
  }, []);

  const load = useCallback(
    async (opts: { silent?: boolean } = {}) => {
      if (!opts.silent) setLoading(true);
      setError('');
      try {
        const res: any = await waApi.conversation(phone);
        const raw = Array.isArray(res) ? res : (res?.messages ?? []);
        const list = (raw as any[]).map(normalizeMsg);
        setMessages(list);
        if (res?.contact?.name) setContactName(res.contact.name);
        scrollToEnd(false);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load messages');
      } finally {
        setLoading(false);
      }
    },
    [phone, scrollToEnd],
  );

  // Load thread + mark read once when the conversation opens.
  useEffect(() => {
    load();
    waApi.markConversationRead(phone).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone]);

  const send = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    const optimistic: Msg = {
      id: `local-${Date.now()}`,
      text,
      ts: new Date().toISOString(),
      out: true,
    };
    setMessages(cur => [...cur, optimistic]);
    setDraft('');
    scrollToEnd();
    try {
      await waApi.reply(phone, text);
      await load({ silent: true });
    } catch (e) {
      // Restore the draft and drop the optimistic bubble on failure.
      setMessages(cur => cur.filter(m => m.id !== optimistic.id));
      setDraft(text);
      Alert.alert(
        'Message not sent',
        e instanceof Error ? e.message : 'Please try again.',
      );
    } finally {
      setSending(false);
    }
  };

  const canSend = draft.trim().length > 0 && !sending;

  return (
    <View style={styles.threadRoot}>
      {/* Top bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity
          onPress={onBack}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <FeatherIcon name="chevron-left" size={26} color={colors.heading} />
        </TouchableOpacity>
        <Avatar name={contactName} phone={phone} size={40} />
        <View style={styles.topBarText}>
          <Text style={styles.topBarName} numberOfLines={1}>
            {contactName}
          </Text>
          <Text style={styles.topBarPhone} numberOfLines={1}>
            {phone}
          </Text>
        </View>
      </View>

      {/* Messages */}
      {loading ? (
        <Loader />
      ) : error ? (
        <ErrorState message={error} onRetry={() => load()} />
      ) : (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={insets.top + 8}>
          <ScrollView
            ref={scrollRef}
            style={styles.msgScroll}
            contentContainerStyle={styles.msgContent}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() => scrollToEnd(false)}
            keyboardShouldPersistTaps="handled">
            {messages.length === 0 ? (
              <View style={styles.threadEmpty}>
                <View style={styles.threadEmptyIcon}>
                  <FeatherIcon name="message-circle" size={26} color={colors.primary} />
                </View>
                <Text style={styles.threadEmptyTitle}>No messages yet</Text>
                <Text style={styles.threadEmptyText}>
                  Say hello — your reply will start the conversation.
                </Text>
              </View>
            ) : (
              messages.map(m => (
                <View
                  key={m.id}
                  style={[styles.bubbleRow, m.out ? styles.rowRight : styles.rowLeft]}>
                  <View style={[styles.bubble, m.out ? styles.bubbleOut : styles.bubbleIn]}>
                    {!!m.text && (
                      <Text style={m.out ? styles.bubbleTextOut : styles.bubbleTextIn}>
                        {m.text}
                      </Text>
                    )}
                    <Text style={m.out ? styles.bubbleTimeOut : styles.bubbleTimeIn}>
                      {bubbleTime(m.ts)}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </ScrollView>

          {/* Composer */}
          <View style={[styles.inputBar, { paddingBottom: insets.bottom + 74 }]}>
            <View style={styles.inputWrap}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder="Type a message"
                placeholderTextColor={colors.faint}
                style={styles.input}
                multiline
                editable={!sending}
              />
            </View>
            <TouchableOpacity
              onPress={send}
              disabled={!canSend}
              activeOpacity={0.85}
              style={[styles.sendBtn, !canSend && styles.sendBtnOff]}>
              {sending ? (
                <ActivityIndicator color={colors.white} size="small" />
              ) : (
                <FeatherIcon name="send" size={20} color={colors.white} />
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

/* ==================================================================== SCREEN */

export default function WaInboxScreen() {
  const [openPhone, setOpenPhone] = useState<string | null>(null);
  const [openName, setOpenName] = useState('');

  if (openPhone === null) {
    return (
      <ConversationList
        onOpen={(phone, name) => {
          setOpenName(name);
          setOpenPhone(phone);
        }}
      />
    );
  }

  return (
    <ThreadView
      phone={openPhone}
      name={openName}
      onBack={() => setOpenPhone(null)}
    />
  );
}

/* ===================================================================== styles */

const styles = StyleSheet.create({
  /* avatar */
  avatar: { alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.white, fontWeight: '800' },

  /* search */
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: spacing.lg,
    marginBottom: 14,
    paddingHorizontal: 14,
    height: 46,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.soft,
  },
  searchInput: {
    flex: 1,
    fontSize: 14.5,
    color: colors.heading,
    padding: 0,
    fontWeight: '500',
  },

  /* conversation list */
  listCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    marginHorizontal: spacing.lg,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadow.soft,
  },
  divider: { height: 1, backgroundColor: colors.border, marginLeft: 74 },
  convoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  convoBody: { flex: 1, minWidth: 0 },
  convoTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  convoName: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.heading },
  convoNameUnread: { fontWeight: '800' },
  convoTime: { fontSize: 11.5, color: colors.faint, fontWeight: '500' },
  convoTimeUnread: { color: colors.primary, fontWeight: '700' },
  convoBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 3,
  },
  convoPreview: { flex: 1, fontSize: 13, color: colors.muted, fontWeight: '500' },
  convoPreviewUnread: { color: colors.body, fontWeight: '600' },
  convoYou: { color: colors.faint, fontWeight: '500' },
  unreadPill: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadPillText: { color: colors.white, fontSize: 11, fontWeight: '800' },

  /* thread */
  threadRoot: { flex: 1, backgroundColor: colors.bg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: spacing.md,
    paddingBottom: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    ...shadow.soft,
  },
  backBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -4,
  },
  topBarText: { flex: 1, minWidth: 0 },
  topBarName: { fontSize: 16, fontWeight: '800', color: colors.heading },
  topBarPhone: { fontSize: 12.5, color: colors.muted, marginTop: 1, fontWeight: '500' },

  msgScroll: { flex: 1 },
  msgContent: { padding: spacing.md, paddingBottom: 8 },

  bubbleRow: { flexDirection: 'row', marginBottom: 8 },
  rowLeft: { justifyContent: 'flex-start' },
  rowRight: { justifyContent: 'flex-end' },
  bubble: {
    maxWidth: '82%',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 18,
  },
  bubbleIn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderTopLeftRadius: 6,
    ...shadow.soft,
  },
  bubbleOut: {
    backgroundColor: colors.primary,
    borderTopRightRadius: 6,
    ...shadow.soft,
  },
  bubbleTextIn: { fontSize: 14.5, color: colors.body, lineHeight: 20 },
  bubbleTextOut: { fontSize: 14.5, color: colors.white, lineHeight: 20 },
  bubbleTimeIn: {
    fontSize: 10.5,
    color: colors.faint,
    marginTop: 4,
    alignSelf: 'flex-end',
    fontWeight: '500',
  },
  bubbleTimeOut: {
    fontSize: 10.5,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 4,
    alignSelf: 'flex-end',
    fontWeight: '500',
  },

  threadEmpty: { alignItems: 'center', justifyContent: 'center', paddingVertical: 70 },
  threadEmptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: colors.primary50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  threadEmptyTitle: { fontSize: 16, fontWeight: '800', color: colors.heading },
  threadEmptyText: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 5,
    fontWeight: '500',
    paddingHorizontal: 40,
    lineHeight: 19,
  },

  /* composer */
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: spacing.md,
    paddingTop: 10,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  inputWrap: {
    flex: 1,
    backgroundColor: colors.bg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'ios' ? 10 : 4,
    minHeight: 46,
    justifyContent: 'center',
  },
  input: {
    fontSize: 15,
    color: colors.heading,
    maxHeight: 120,
    padding: 0,
    fontWeight: '500',
  },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.green,
  },
  sendBtnOff: { backgroundColor: colors.faint, ...shadow.soft },
});
