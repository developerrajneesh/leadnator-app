/**
 * Leadnator mobile — WhatsApp Ice Breakers.
 * Up to 4 tappable conversation-starter prompts shown to first-time chatters.
 */

import React, { useEffect, useState } from 'react';
import {
  Alert,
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
  Btn,
  Card,
  ErrorState,
  Loader,
  SectionLabel,
  WaScreen,
  useApi,
} from './kit';

const MAX_PROMPTS = 4;
const MAX_LEN = 80;

const PLACEHOLDERS = [
  'e.g. What are your prices?',
  'e.g. Tell me more about your services',
  'e.g. Is there a demo available?',
  'e.g. How can I contact support?',
];

/**
 * Read the many shapes the API might return and flatten to plain strings.
 * Accepts: string[], { prompts: [...] }, { iceBreakers: [{ text }, ...] },
 * or objects carrying { text } / { label } / { value }.
 */
function normalizePrompts(data: any): string[] {
  let raw: any[] = [];
  if (Array.isArray(data)) raw = data;
  else if (Array.isArray(data?.iceBreakers)) raw = data.iceBreakers;
  else if (Array.isArray(data?.prompts)) raw = data.prompts;
  else if (Array.isArray(data?.items)) raw = data.items;

  const strings = raw
    .map(item => {
      if (typeof item === 'string') return item;
      if (item && typeof item === 'object') {
        return item.text ?? item.label ?? item.value ?? item.title ?? '';
      }
      return '';
    })
    .map(s => String(s))
    .filter(s => s.trim().length > 0);

  return strings.slice(0, MAX_PROMPTS);
}

export default function WaIceBreakersScreen() {
  const { data, loading, error, reload } = useApi<any>(() =>
    waApi.iceBreakers(),
  );

  const [items, setItems] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  // Seed local editable state once data lands. Always keep at least one input
  // so a fresh account can start typing immediately (no blocking empty state).
  useEffect(() => {
    if (data === null || data === undefined) return;
    const normalized = normalizePrompts(data);
    setItems(normalized.length ? normalized : ['']);
  }, [data]);

  function updateItem(index: number, value: string) {
    setItems(cur => cur.map((v, i) => (i === index ? value.slice(0, MAX_LEN) : v)));
  }

  function removeItem(index: number) {
    setItems(cur => {
      const next = cur.filter((_, i) => i !== index);
      return next.length ? next : [''];
    });
  }

  function addItem() {
    setItems(cur => (cur.length < MAX_PROMPTS ? [...cur, ''] : cur));
  }

  async function save() {
    const prompts = items.map(t => t.trim()).filter(Boolean);
    if (prompts.length === 0) {
      Alert.alert(
        'Add a prompt',
        'Write at least one ice breaker before saving.',
      );
      return;
    }
    setSaving(true);
    try {
      await waApi.saveIceBreakers({ prompts });
      Alert.alert(
        'Ice breakers saved',
        'Your prompts are live and will show to new chatters.',
      );
    } catch (e: any) {
      Alert.alert(
        'Could not save',
        e?.message || 'Failed to save ice breakers. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <WaScreen
        title="Ice Breakers"
        subtitle="Up to 4 quick prompts users can tap to start a chat">
        <Loader />
      </WaScreen>
    );
  }

  if (error) {
    return (
      <WaScreen
        title="Ice Breakers"
        subtitle="Up to 4 quick prompts users can tap to start a chat">
        <ErrorState message={error} onRetry={reload} />
      </WaScreen>
    );
  }

  const filled = items.map(t => t.trim()).filter(Boolean);

  return (
    <WaScreen
      title="Ice Breakers"
      subtitle="Up to 4 quick prompts users can tap to start a chat">
      {/* Explainer */}
      <Card style={styles.explainer}>
        <View style={styles.explainerRow}>
          <View style={styles.explainerChip}>
            <FeatherIcon name="message-circle" size={20} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.explainerTitle}>
              Give first-time chatters a head start
            </Text>
            <Text style={styles.explainerText}>
              Ice breakers are tappable question chips shown when someone opens a
              new chat with your WhatsApp number for the very first time. They
              help people start a conversation without typing. Add up to{' '}
              {MAX_PROMPTS} short prompts — each up to {MAX_LEN} characters.
            </Text>
          </View>
        </View>
      </Card>

      <SectionLabel>Prompts · {filled.length} of {MAX_PROMPTS} used</SectionLabel>

      {items.map((value, index) => (
        <Card key={index} style={styles.itemCard}>
          <View style={styles.itemHead}>
            <View style={styles.numberChip}>
              <Text style={styles.numberText}>{index + 1}</Text>
            </View>
            <Text style={styles.charCount}>
              {value.length}/{MAX_LEN}
            </Text>
            <TouchableOpacity
              onPress={() => removeItem(index)}
              activeOpacity={0.7}
              style={styles.removeBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <FeatherIcon name="x" size={16} color={colors.danger} />
            </TouchableOpacity>
          </View>
          <TextInput
            value={value}
            onChangeText={t => updateItem(index, t)}
            maxLength={MAX_LEN}
            placeholder={PLACEHOLDERS[index] || 'Type an ice breaker'}
            placeholderTextColor={colors.faint}
            style={styles.input}
            multiline
          />
        </Card>
      ))}

      {items.length < MAX_PROMPTS && (
        <View style={styles.addWrap}>
          <Btn
            title="Add ice breaker"
            icon="plus"
            variant="secondary"
            onPress={addItem}
          />
        </View>
      )}

      {/* Live preview — how it appears in the customer's WhatsApp chat */}
      <SectionLabel>Preview</SectionLabel>
      <Card style={styles.previewCard}>
        <View style={styles.previewHead}>
          <View style={styles.waAvatar}>
            <FeatherIcon name="message-circle" size={16} color={colors.white} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.waName}>Your Business</Text>
            <Text style={styles.waStatus}>Business Account</Text>
          </View>
        </View>

        <View style={styles.chatArea}>
          <View style={styles.welcomeBubble}>
            <Text style={styles.welcomeText}>Hi there! 👋</Text>
            <Text style={styles.welcomeText}>How can we help you today?</Text>
          </View>

          {filled.length === 0 ? (
            <View style={styles.previewEmpty}>
              <Text style={styles.previewEmptyText}>
                Add an ice breaker above to see it here.
              </Text>
            </View>
          ) : (
            <View style={styles.pillWrap}>
              {filled.map((label, i) => (
                <View key={i} style={styles.pill}>
                  <FeatherIcon
                    name="zap"
                    size={13}
                    color={colors.primaryDark}
                  />
                  <Text style={styles.pillText} numberOfLines={1}>
                    {label}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        <View style={styles.hintRow}>
          <FeatherIcon name="eye" size={12} color={colors.primary} />
          <Text style={styles.hintText}>
            This is how it appears to new users.
          </Text>
        </View>
      </Card>

      {/* Save */}
      <View style={styles.saveWrap}>
        <Btn title="Save ice breakers" loading={saving} onPress={save} />
      </View>
    </WaScreen>
  );
}

const styles = StyleSheet.create({
  explainer: { marginTop: 4 },
  explainerRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  explainerChip: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.primary50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  explainerTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: colors.heading,
    letterSpacing: -0.2,
  },
  explainerText: {
    fontSize: 12.5,
    color: colors.muted,
    marginTop: 5,
    lineHeight: 19,
    fontWeight: '500',
  },

  itemCard: { paddingBottom: 12 },
  itemHead: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  numberChip: {
    width: 26,
    height: 26,
    borderRadius: 9,
    backgroundColor: colors.primary50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberText: { fontSize: 12.5, fontWeight: '800', color: colors.primaryDark },
  charCount: {
    flex: 1,
    textAlign: 'right',
    fontSize: 11.5,
    color: colors.faint,
    fontWeight: '600',
    marginRight: 12,
  },
  removeBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 12,
    fontSize: 14.5,
    color: colors.heading,
    backgroundColor: colors.bg,
    fontWeight: '500',
    textAlignVertical: 'top',
  },

  addWrap: { paddingHorizontal: spacing.lg, marginTop: 2, marginBottom: 4 },

  previewCard: { paddingTop: 14 },
  previewHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  waAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waName: { fontSize: 14, fontWeight: '800', color: colors.heading },
  waStatus: { fontSize: 11, color: colors.muted, marginTop: 1, fontWeight: '500' },

  chatArea: {
    backgroundColor: '#EFEAE2',
    borderRadius: radius.md,
    padding: 12,
    marginTop: 12,
  },
  welcomeBubble: {
    alignSelf: 'flex-start',
    maxWidth: '85%',
    backgroundColor: colors.white,
    borderRadius: 12,
    borderTopLeftRadius: 3,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 12,
    ...shadow.soft,
  },
  welcomeText: { fontSize: 13, color: '#111B21', lineHeight: 18 },

  pillWrap: { gap: 8 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    maxWidth: '100%',
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  pillText: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },

  previewEmpty: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    borderRadius: radius.md,
    paddingVertical: 16,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
  previewEmptyText: {
    fontSize: 12.5,
    color: colors.muted,
    textAlign: 'center',
    fontWeight: '500',
  },

  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },
  hintText: { fontSize: 12, color: colors.muted, fontWeight: '600' },

  saveWrap: {
    paddingHorizontal: spacing.lg,
    marginTop: 8,
  },
});
