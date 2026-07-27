/**
 * Leadnator — WhatsApp / Conversations screen.
 */

import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow, spacing } from '../theme';
import { ChatIcon, SearchIcon } from '../components/Icons';

const TABS = ['All', 'Unread', 'Bot', 'Archived'];

const CHATS: {
  key: string;
  name: string;
  last: string;
  time: string;
  unread: number;
  color: string;
  bot?: boolean;
  online?: boolean;
}[] = [
  { key: 'c1', name: 'Aarav Sharma', last: 'Great, what are the pricing plans?', time: '2m', unread: 3, color: '#16A34A', online: true },
  { key: 'c2', name: 'Priya Menon', last: 'Bot: Your appointment is confirmed ✅', time: '18m', unread: 0, color: '#3B82F6', bot: true },
  { key: 'c3', name: 'Rohan Gupta', last: 'Can you share the brochure?', time: '46m', unread: 1, color: '#F59E0B' },
  { key: 'c4', name: 'Sneha Kapoor', last: 'You: Sure, booking it now.', time: '1h', unread: 0, color: '#0EA5E9', online: true },
  { key: 'c5', name: 'Vikram Rao', last: 'Thanks for the quick reply!', time: '3h', unread: 0, color: '#EC4899' },
  { key: 'c6', name: 'Ananya Iyer', last: 'Bot: Welcome to Leadnator 👋', time: '5h', unread: 0, color: '#7C3AED', bot: true },
  { key: 'c7', name: 'Karan Malhotra', last: 'Is there a free trial?', time: '1d', unread: 0, color: '#14B8A6' },
];

function initials(name: string) {
  return name.split(' ').map(n => n[0]).slice(0, 2).join('');
}

function ConversationsScreen() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState('All');

  const list = CHATS.filter(c => {
    if (tab === 'Unread') return c.unread > 0;
    if (tab === 'Bot') return c.bot;
    return tab !== 'Archived';
  });

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: 10,
          paddingBottom: insets.bottom + 96,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        }}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Conversations</Text>
            <Text style={styles.subtitle}>WhatsApp · 4 unread messages</Text>
          </View>
          <TouchableOpacity activeOpacity={0.85} style={styles.composeBtn}>
            <ChatIcon size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <View style={styles.search}>
          <SearchIcon size={18} color={colors.muted} />
          <TextInput
            placeholder="Search conversations"
            placeholderTextColor={colors.faint}
            style={styles.searchInput}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}>
          {TABS.map(t => {
            const on = t === tab;
            return (
              <TouchableOpacity
                key={t}
                activeOpacity={0.8}
                style={[styles.tab, on && styles.tabOn]}
                onPress={() => setTab(t)}>
                <Text style={[styles.tabText, on && styles.tabTextOn]}>{t}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.list}>
          {list.map(c => (
            <TouchableOpacity key={c.key} activeOpacity={0.75} style={styles.row}>
              <View>
                <View style={[styles.avatar, { backgroundColor: c.color }]}>
                  <Text style={styles.avatarText}>{initials(c.name)}</Text>
                </View>
                {c.online && <View style={styles.onlineDot} />}
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.rowTop}>
                  <Text style={styles.name}>{c.name}</Text>
                  <Text style={[styles.time, c.unread > 0 && styles.timeUnread]}>{c.time}</Text>
                </View>
                <View style={styles.rowBottom}>
                  <Text
                    style={[styles.preview, c.unread > 0 && styles.previewUnread]}
                    numberOfLines={1}>
                    {c.last}
                  </Text>
                  {c.unread > 0 && (
                    <View style={styles.unreadBadge}>
                      <Text style={styles.unreadText}>{c.unread}</Text>
                    </View>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  title: { fontSize: 26, fontWeight: '800', color: colors.heading, letterSpacing: -0.6 },
  subtitle: { fontSize: 13, color: colors.muted, marginTop: 3, fontWeight: '500' },
  composeBtn: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.green,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    height: 46,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 14, color: colors.heading, padding: 0 },
  tabsRow: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: 8 },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  tabText: { fontSize: 13, fontWeight: '600', color: colors.muted },
  tabTextOn: { color: '#FFFFFF' },
  list: {
    marginHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.soft,
  },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  onlineDot: {
    position: 'absolute',
    right: 10,
    bottom: 0,
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: colors.primaryLight,
    borderWidth: 2.5,
    borderColor: colors.surface,
  },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { fontSize: 15, fontWeight: '700', color: colors.heading, flex: 1 },
  time: { fontSize: 12, color: colors.muted, marginLeft: 8, fontWeight: '500' },
  timeUnread: { color: colors.primary, fontWeight: '700' },
  rowBottom: { flexDirection: 'row', alignItems: 'center', marginTop: 3 },
  preview: { flex: 1, fontSize: 13, color: colors.muted },
  previewUnread: { color: colors.body, fontWeight: '600' },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    marginLeft: 8,
  },
  unreadText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
});

export default ConversationsScreen;
