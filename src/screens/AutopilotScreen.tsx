/**
 * Leadnator — Autopilot (AI automations) screen.
 */

import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow, spacing } from '../theme';
import {
  CalendarIcon,
  ChatIcon,
  InstagramIcon,
  StarIcon,
  TrendUpIcon,
  WhatsAppIcon,
} from '../components/Icons';

type IconCmp = React.ComponentType<{ size?: number; color?: string }>;

const AUTOMATIONS: {
  key: string;
  name: string;
  desc: string;
  runs: string;
  on: boolean;
  accent: string;
  bg: string;
  icon: IconCmp;
}[] = [
  { key: 'w', name: 'Welcome New Leads', desc: 'New lead → instant WhatsApp intro', runs: '1,204 runs', on: true, accent: '#25D366', bg: '#ECFDF5', icon: WhatsAppIcon },
  { key: 'm', name: 'Missed Call → WhatsApp', desc: 'Missed call → auto follow-up message', runs: '486 runs', on: true, accent: '#16A34A', bg: '#ECFDF5', icon: ChatIcon },
  { key: 'a', name: 'Appointment Reminder', desc: '24h before → reminder + confirm', runs: '312 runs', on: true, accent: '#4285F4', bg: '#EFF6FF', icon: CalendarIcon },
  { key: 'i', name: 'Instagram DM Auto-Reply', desc: 'New DM → AI-crafted reply', runs: '890 runs', on: true, accent: '#E1306C', bg: '#FDF2F8', icon: InstagramIcon },
  { key: 'r', name: 'Review Request', desc: 'Deal won → ask for a 5-star review', runs: '74 runs', on: false, accent: '#F59E0B', bg: '#FFFBEB', icon: StarIcon },
];

function AutomationCard({ item }: { item: (typeof AUTOMATIONS)[number] }) {
  const [on, setOn] = useState(item.on);
  const Icon = item.icon;
  return (
    <View style={styles.card}>
      <View style={[styles.chip, { backgroundColor: item.bg }]}>
        <Icon size={20} color={item.accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.cardName}>{item.name}</Text>
        <Text style={styles.cardDesc}>{item.desc}</Text>
        <View style={styles.runsRow}>
          <View style={[styles.statusDot, { backgroundColor: on ? colors.primary : colors.faint }]} />
          <Text style={styles.runs}>{on ? item.runs : 'Paused'}</Text>
        </View>
      </View>
      <Switch
        value={on}
        onValueChange={setOn}
        trackColor={{ false: '#E2E8F0', true: colors.primaryLight }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

function AutopilotScreen() {
  const insets = useSafeAreaInsets();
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
          <Text style={styles.title}>Autopilot</Text>
          <Text style={styles.subtitle}>AI automations working around the clock</Text>
        </View>

        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.heroBlob} />
          <Text style={styles.heroLabel}>Active automations</Text>
          <Text style={styles.heroValue}>4 / 5 running</Text>
          <View style={styles.heroTrend}>
            <TrendUpIcon size={11} color="#FFFFFF" />
            <Text style={styles.heroTrendText}>2,966 actions this month</Text>
          </View>
          <View style={styles.heroStats}>
            <View style={styles.heroStat}>
              <Text style={styles.heroStatValue}>1.8k</Text>
              <Text style={styles.heroStatLabel}>Messages sent</Text>
            </View>
            <View style={styles.heroSep} />
            <View style={styles.heroStat}>
              <Text style={styles.heroStatValue}>312</Text>
              <Text style={styles.heroStatLabel}>Meetings booked</Text>
            </View>
            <View style={styles.heroSep} />
            <View style={styles.heroStat}>
              <Text style={styles.heroStatValue}>94%</Text>
              <Text style={styles.heroStatLabel}>Reply rate</Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Your Automations</Text>
        <View style={styles.list}>
          {AUTOMATIONS.map(a => (
            <AutomationCard key={a.key} item={a} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: spacing.lg, marginBottom: spacing.md },
  title: { fontSize: 26, fontWeight: '800', color: colors.heading, letterSpacing: -0.6 },
  subtitle: { fontSize: 13, color: colors.muted, marginTop: 3, fontWeight: '500' },

  hero: {
    marginHorizontal: spacing.lg,
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    padding: spacing.lg,
    overflow: 'hidden',
    ...shadow.green,
  },
  heroBlob: {
    position: 'absolute',
    top: -40,
    right: -30,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#FFFFFF',
    opacity: 0.1,
  },
  heroLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '600' },
  heroValue: { color: '#FFFFFF', fontSize: 30, fontWeight: '800', marginTop: 4, letterSpacing: -0.6 },
  heroTrend: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  heroTrendText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '600', marginLeft: 5 },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.18)',
  },
  heroStat: { flex: 1, alignItems: 'center' },
  heroStatValue: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  heroStatLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 11, fontWeight: '500', marginTop: 2 },
  heroSep: { width: 1, height: 26, backgroundColor: 'rgba(255,255,255,0.18)' },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.heading,
    paddingHorizontal: spacing.lg,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
    letterSpacing: -0.3,
  },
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
  chip: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  cardName: { fontSize: 14.5, fontWeight: '700', color: colors.heading },
  cardDesc: { fontSize: 12.5, color: colors.muted, marginTop: 2, fontWeight: '500' },
  runsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  statusDot: { width: 7, height: 7, borderRadius: 4, marginRight: 6 },
  runs: { fontSize: 11.5, color: colors.faint, fontWeight: '600' },
});

export default AutopilotScreen;
