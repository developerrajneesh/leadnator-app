/**
 * Leadnator — Leads screen.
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
import { ChevronRight, PlusIcon, SearchIcon } from '../components/Icons';

const FILTERS = ['All', 'New', 'Hot', 'Follow-up', 'Won'];

type LeadStatus = 'Hot' | 'New' | 'Follow-up' | 'Won';
const STATUS_STYLE: Record<LeadStatus, { fg: string; bg: string }> = {
  Hot: { fg: '#DC2626', bg: '#FEF2F2' },
  New: { fg: '#16A34A', bg: '#ECFDF5' },
  'Follow-up': { fg: '#B45309', bg: '#FFFBEB' },
  Won: { fg: '#2563EB', bg: '#EFF6FF' },
};

const LEADS: {
  key: string;
  name: string;
  source: string;
  phone: string;
  time: string;
  status: LeadStatus;
  color: string;
}[] = [
  { key: 'l1', name: 'Aarav Sharma', source: 'WhatsApp', phone: '+91 98765 43210', time: '5m', status: 'Hot', color: '#16A34A' },
  { key: 'l2', name: 'Priya Menon', source: 'Website', phone: '+91 90123 45678', time: '22m', status: 'New', color: '#3B82F6' },
  { key: 'l3', name: 'Rohan Gupta', source: 'Referral', phone: '+91 99887 66554', time: '1h', status: 'Follow-up', color: '#F59E0B' },
  { key: 'l4', name: 'Ananya Iyer', source: 'Instagram', phone: '+91 97654 32109', time: '3h', status: 'New', color: '#7C3AED' },
  { key: 'l5', name: 'Vikram Rao', source: 'Meta Ads', phone: '+91 91234 56780', time: '5h', status: 'Won', color: '#EC4899' },
  { key: 'l6', name: 'Sneha Kapoor', source: 'WhatsApp', phone: '+91 93456 78901', time: '1d', status: 'Hot', color: '#0EA5E9' },
  { key: 'l7', name: 'Karan Malhotra', source: 'Website', phone: '+91 96789 01234', time: '2d', status: 'Follow-up', color: '#14B8A6' },
];

function initials(name: string) {
  return name.split(' ').map(n => n[0]).slice(0, 2).join('');
}

function LeadsScreen() {
  const insets = useSafeAreaInsets();
  const [active, setActive] = useState('All');

  const list = LEADS.filter(l => active === 'All' || l.status === active);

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
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Leads</Text>
            <Text style={styles.subtitle}>{LEADS.length} total · 24 this week</Text>
          </View>
          <TouchableOpacity activeOpacity={0.85} style={styles.addBtn}>
            <PlusIcon size={16} color="#FFFFFF" />
            <Text style={styles.addBtnText}>Add Lead</Text>
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={styles.search}>
          <SearchIcon size={18} color={colors.muted} />
          <TextInput
            placeholder="Search leads, phone or source"
            placeholderTextColor={colors.faint}
            style={styles.searchInput}
          />
        </View>

        {/* Filter chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}>
          {FILTERS.map(f => {
            const on = f === active;
            return (
              <TouchableOpacity
                key={f}
                activeOpacity={0.8}
                style={[styles.chip, on && styles.chipOn]}
                onPress={() => setActive(f)}>
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{f}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* List */}
        <View style={styles.list}>
          {list.map(l => {
            const badge = STATUS_STYLE[l.status];
            return (
              <TouchableOpacity key={l.key} activeOpacity={0.75} style={styles.card}>
                <View style={[styles.avatar, { backgroundColor: l.color }]}>
                  <Text style={styles.avatarText}>{initials(l.name)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.cardTop}>
                    <Text style={styles.name}>{l.name}</Text>
                    <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                      <Text style={[styles.badgeText, { color: badge.fg }]}>{l.status}</Text>
                    </View>
                  </View>
                  <Text style={styles.meta}>{l.phone}</Text>
                  <Text style={styles.sub}>
                    {l.source} · {l.time} ago
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.faint} />
              </TouchableOpacity>
            );
          })}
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.pill,
    ...shadow.green,
  },
  addBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13, marginLeft: 6 },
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
  chipsRow: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: 8 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.muted },
  chipTextOn: { color: '#FFFFFF' },
  list: { paddingHorizontal: spacing.lg, gap: 10 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.soft,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { fontSize: 15, fontWeight: '700', color: colors.heading, flex: 1 },
  badge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill, marginLeft: 8 },
  badgeText: { fontSize: 10.5, fontWeight: '700' },
  meta: { fontSize: 13, color: colors.body, marginTop: 4, fontWeight: '500' },
  sub: { fontSize: 12, color: colors.muted, marginTop: 2 },
});

export default LeadsScreen;
