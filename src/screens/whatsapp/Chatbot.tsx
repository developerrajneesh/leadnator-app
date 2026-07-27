/**
 * Leadnator mobile — WhatsApp Chatbot.
 * List of AI auto-responders with quick create, live test, and per-bot toggle.
 */

import React, { useState } from 'react';
import {
  Alert,
  Modal,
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

type Chatbot = {
  id?: string;
  _id?: string;
  name?: string;
  description?: string;
  type?: string;
  status?: string;
  active?: boolean;
  model?: string;
  welcome?: string;
  welcomeMessage?: string;
  messagesHandled?: number;
  ai?: {
    greeting?: string;
    knowledgeBase?: string;
    tone?: string;
    model?: string;
  };
};

/** Best-effort id across possible backend shapes. */
function botId(b: Chatbot): string {
  return String(b.id ?? b._id ?? '');
}

/** Is this bot currently on? Handles both `active` and `status` shapes. */
function isActive(b: Chatbot): boolean {
  if (typeof b.active === 'boolean') return b.active;
  return (b.status || '').toLowerCase() === 'active';
}

/** A short line to show under the name. */
function subtitleFor(b: Chatbot): string {
  const welcome = b.welcome || b.welcomeMessage || b.ai?.greeting;
  if (welcome && welcome.trim()) return welcome.trim();
  const model = b.model || b.ai?.model;
  if (model) return `AI · ${model}`;
  if (b.description && b.description.trim()) return b.description.trim();
  return b.type === 'ai' ? 'AI assistant' : 'Auto-responder';
}

/** Read a simulated reply out of whatever the API hands back. */
function readReply(res: any): string {
  if (res == null) return 'No reply.';
  if (typeof res === 'string') return res;
  return (
    res.reply ||
    res.text ||
    res.message ||
    res.answer ||
    res.output ||
    JSON.stringify(res, null, 2)
  );
}

export default function WaChatbotScreen() {
  const { data, loading, error, reload } = useApi<any>(() => waApi.chatbots());

  const list: Chatbot[] = Array.isArray(data)
    ? data
    : data?.chatbots ?? data?.items ?? [];

  const [refreshing, setRefreshing] = useState(false);
  const [togglingId, setTogglingId] = useState('');

  // Create modal
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [welcome, setWelcome] = useState('');
  const [prompt, setPrompt] = useState('');
  const [aiPowered, setAiPowered] = useState(true);

  // Test modal
  const [showTest, setShowTest] = useState(false);
  const [testBot, setTestBot] = useState<Chatbot | null>(null);
  const [testMsg, setTestMsg] = useState('');
  const [testing, setTesting] = useState(false);
  const [testReply, setTestReply] = useState('');

  async function onRefresh() {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }

  function openCreate() {
    setName('');
    setWelcome('Hi 👋 How can I help you today?');
    setPrompt('');
    setAiPowered(true);
    setShowCreate(true);
  }

  function closeCreate() {
    if (saving) return;
    setShowCreate(false);
  }

  async function submitCreate() {
    if (!name.trim()) {
      Alert.alert('Name required', 'Give your chatbot a name.');
      return;
    }
    setSaving(true);
    try {
      await waApi.createChatbot({
        name: name.trim(),
        type: aiPowered ? 'ai' : 'manual',
        description: welcome.trim(),
        welcome: welcome.trim(),
        prompt: prompt.trim(),
        ai: aiPowered
          ? { greeting: welcome.trim(), knowledgeBase: prompt.trim() }
          : undefined,
        active: true,
        status: 'active',
      });
      setShowCreate(false);
      await reload();
    } catch (e: any) {
      Alert.alert('Could not create', e?.message || 'Chatbot was not created.');
    } finally {
      setSaving(false);
    }
  }

  async function toggle(b: Chatbot, next: boolean) {
    const id = botId(b);
    if (!id) return;
    setTogglingId(id);
    try {
      await waApi.updateChatbot(id, { active: next, status: next ? 'active' : 'paused' });
      await reload();
    } catch (e: any) {
      Alert.alert('Update failed', e?.message || 'Could not change this chatbot.');
    } finally {
      setTogglingId('');
    }
  }

  function confirmDelete(b: Chatbot) {
    const id = botId(b);
    if (!id) return;
    Alert.alert(
      'Delete chatbot',
      `Delete "${b.name || 'this chatbot'}"? This can't be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await waApi.deleteChatbot(id);
              await reload();
            } catch (e: any) {
              Alert.alert('Delete failed', e?.message || 'Could not delete.');
            }
          },
        },
      ],
    );
  }

  function openTest(b: Chatbot) {
    setTestBot(b);
    setTestMsg('');
    setTestReply('');
    setTesting(false);
    setShowTest(true);
  }

  function closeTest() {
    if (testing) return;
    setShowTest(false);
    setTestBot(null);
  }

  async function runTest() {
    if (!testBot) return;
    if (!testMsg.trim()) {
      Alert.alert('Type a message', 'Enter a sample customer message to test.');
      return;
    }
    const id = botId(testBot);
    setTesting(true);
    setTestReply('');
    try {
      const res: any = await waApi.simulateChatbot(id, { message: testMsg.trim() });
      setTestReply(readReply(res));
    } catch (e: any) {
      setTestReply('');
      Alert.alert('Test failed', e?.message || 'Could not reach the chatbot.');
    } finally {
      setTesting(false);
    }
  }

  const activeCount = list.filter(isActive).length;
  const totalHandled = list.reduce(
    (sum, b) => sum + (Number(b.messagesHandled) || 0),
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
        icon="cpu"
        title="No chatbots yet"
        text="Build an AI assistant that replies to WhatsApp chats instantly, books meetings, and qualifies leads."
        actionLabel="Create chatbot"
        onAction={openCreate}
      />
    );
  } else {
    body = (
      <>
        <View style={styles.statsRow}>
          <StatTile icon="cpu" value={list.length} label="Chatbots" />
          <View style={{ width: 12 }} />
          <StatTile
            icon="zap"
            value={activeCount}
            label="Active"
            accent={colors.info}
            bg="#DBEAFE"
          />
          <View style={{ width: 12 }} />
          <StatTile
            icon="message-circle"
            value={totalHandled.toLocaleString()}
            label="Replies"
          />
        </View>

        <SectionLabel>Chatbots</SectionLabel>

        {list.map((b, i) => {
          const id = botId(b);
          const on = isActive(b);
          return (
            <Card key={id || String(i)}>
              <View style={styles.cardHead}>
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <View style={styles.titleRow}>
                    <Text style={styles.botName} numberOfLines={1}>
                      {b.name || 'Untitled chatbot'}
                    </Text>
                    {b.type === 'ai' && <Badge label="AI" />}
                  </View>
                  <Text style={styles.botSub} numberOfLines={2}>
                    {subtitleFor(b)}
                  </Text>
                </View>
                <Switch
                  value={on}
                  disabled={togglingId === id}
                  onValueChange={next => toggle(b, next)}
                  trackColor={{ false: colors.border, true: colors.primaryLight }}
                  thumbColor={colors.white}
                  ios_backgroundColor={colors.border}
                />
              </View>

              <View style={styles.actionsRow}>
                <Btn
                  title="Test"
                  icon="play"
                  variant="secondary"
                  onPress={() => openTest(b)}
                  style={styles.testBtn}
                />
                <TouchableOpacity
                  onPress={() => confirmDelete(b)}
                  activeOpacity={0.7}
                  style={styles.deleteBtn}>
                  <FeatherIcon name="trash-2" size={18} color={colors.danger} />
                </TouchableOpacity>
              </View>
            </Card>
          );
        })}
      </>
    );
  }

  return (
    <>
      <WaScreen
        title="Chatbot"
        subtitle="AI assistants that reply to your WhatsApp chats automatically"
        headerRight={headerRight}
        onRefresh={onRefresh}
        refreshing={refreshing}>
        {body}
      </WaScreen>

      {/* Create modal */}
      <Modal
        visible={showCreate}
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
                <Text style={styles.sheetTitle}>New chatbot</Text>
                <Text style={styles.sheetSub}>
                  Give it a name, a greeting, and what it should know.
                </Text>
              </View>
              <TouchableOpacity
                onPress={closeCreate}
                style={styles.closeBtn}
                activeOpacity={0.7}>
                <FeatherIcon name="x" size={20} color={colors.muted} />
              </TouchableOpacity>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              style={styles.formScroll}>
              <Text style={styles.fieldLabel}>Name</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g. Support assistant"
                placeholderTextColor={colors.faint}
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>Welcome message</Text>
              <TextInput
                value={welcome}
                onChangeText={setWelcome}
                placeholder="Hi 👋 How can I help you today?"
                placeholderTextColor={colors.faint}
                multiline
                style={[styles.input, styles.inputMultiline]}
              />

              <Text style={styles.fieldLabel}>Instructions / knowledge</Text>
              <TextInput
                value={prompt}
                onChangeText={setPrompt}
                placeholder="Paste everything the AI should know — products, pricing, policies, FAQs, hours, links."
                placeholderTextColor={colors.faint}
                multiline
                style={[styles.input, styles.inputTall]}
              />

              <View style={styles.aiRow}>
                <View style={styles.aiChip}>
                  <FeatherIcon name="zap" size={16} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.aiTitle}>AI powered</Text>
                  <Text style={styles.aiSub}>
                    Let AI craft replies from your instructions.
                  </Text>
                </View>
                <Switch
                  value={aiPowered}
                  onValueChange={setAiPowered}
                  trackColor={{ false: colors.border, true: colors.primaryLight }}
                  thumbColor={colors.white}
                  ios_backgroundColor={colors.border}
                />
              </View>
            </ScrollView>

            <Btn
              title="Create chatbot"
              icon="check"
              onPress={submitCreate}
              loading={saving}
              style={{ marginTop: spacing.md }}
            />
          </View>
        </View>
      </Modal>

      {/* Test modal */}
      <Modal
        visible={showTest}
        transparent
        animationType="slide"
        onRequestClose={closeTest}>
        <View style={styles.backdrop}>
          <TouchableOpacity
            style={styles.backdropTap}
            activeOpacity={1}
            onPress={closeTest}
          />
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHead}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetTitle}>Test chatbot</Text>
                <Text style={styles.sheetSub} numberOfLines={1}>
                  {testBot?.name || 'Chatbot'} — send it a sample message.
                </Text>
              </View>
              <TouchableOpacity
                onPress={closeTest}
                style={styles.closeBtn}
                activeOpacity={0.7}>
                <FeatherIcon name="x" size={20} color={colors.muted} />
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>Customer message</Text>
            <TextInput
              value={testMsg}
              onChangeText={setTestMsg}
              placeholder="e.g. What are your prices?"
              placeholderTextColor={colors.faint}
              multiline
              style={[styles.input, styles.inputMultiline]}
            />

            {testing ? (
              <View style={styles.replyLoading}>
                <Loader />
              </View>
            ) : testReply ? (
              <View style={styles.replyBox}>
                <View style={styles.replyHead}>
                  <FeatherIcon name="cpu" size={14} color={colors.primary} />
                  <Text style={styles.replyLabel}>Bot reply</Text>
                </View>
                <Text style={styles.replyText}>{testReply}</Text>
              </View>
            ) : null}

            <Btn
              title="Send"
              icon="send"
              onPress={runTest}
              loading={testing}
              style={{ marginTop: spacing.md }}
            />
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    marginBottom: 6,
  },

  cardHead: { flexDirection: 'row', alignItems: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  botName: {
    fontSize: 15.5,
    fontWeight: '800',
    color: colors.heading,
    letterSpacing: -0.3,
    flexShrink: 1,
  },
  botSub: {
    fontSize: 12.5,
    color: colors.muted,
    marginTop: 4,
    fontWeight: '500',
    lineHeight: 18,
  },

  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
  },
  testBtn: { flex: 1, height: 42 },
  deleteBtn: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#FEE2E2',
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },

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
    marginBottom: 6,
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

  formScroll: { maxHeight: 420 },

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
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14.5,
    color: colors.heading,
    backgroundColor: colors.bg,
    fontWeight: '500',
  },
  inputMultiline: { minHeight: 64, textAlignVertical: 'top' },
  inputTall: { minHeight: 120, textAlignVertical: 'top' },

  aiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 18,
    borderWidth: 1,
    borderColor: colors.primary100,
    backgroundColor: colors.primary50,
    borderRadius: radius.md,
    padding: 12,
  },
  aiChip: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.primary100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiTitle: { fontSize: 14, fontWeight: '800', color: colors.primaryDark },
  aiSub: { fontSize: 11.5, color: colors.muted, marginTop: 2, fontWeight: '500' },

  replyLoading: { paddingVertical: 10 },
  replyBox: {
    marginTop: 16,
    borderWidth: 1,
    borderColor: colors.primary100,
    backgroundColor: colors.primary50,
    borderRadius: radius.md,
    padding: 14,
  },
  replyHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  replyLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primaryDark,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  replyText: {
    fontSize: 14,
    color: colors.body,
    fontWeight: '500',
    lineHeight: 21,
  },
});
