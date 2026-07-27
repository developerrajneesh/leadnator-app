/**
 * Leadnator — navigation drawer (opened by the header hamburger).
 * Shows the active module's sub-routes (web Sidebar), plus profile + logout.
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, spacing } from '../theme';
import { FeatherIcon, LogOutIcon } from './Icons';
import { getSection } from '../sections';
import { getModule } from '../tabs';
import { AuthUser, getStoredUser } from '../api/client';

function initials(user: AuthUser | null): string {
  const n = user?.name || user?.email || 'Leadnator';
  return n
    .split(/[\s@.]+/)
    .filter(Boolean)
    .map(p => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export default function Drawer({
  visible,
  onClose,
  moduleKey,
  activeSub,
  onSelect,
  onLogout,
}: {
  visible: boolean;
  onClose: () => void;
  moduleKey: string;
  activeSub: string | null;
  onSelect: (to: string) => void;
  onLogout: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const panelW = Math.min(width * 0.84, 340);
  const [rendered, setRendered] = useState(false);
  const anim = useRef(new Animated.Value(0)).current;
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    if (visible) {
      getStoredUser().then(setUser);
      setRendered(true);
      Animated.timing(anim, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else if (rendered) {
      Animated.timing(anim, {
        toValue: 0,
        duration: 190,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(() => setRendered(false));
    }
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const section = getSection(moduleKey);
  const mod = getModule(moduleKey);

  const translateX = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [-panelW - 8, 0],
  });

  return (
    <Modal visible={rendered} transparent statusBarTranslucent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[styles.backdrop, { opacity: anim }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>

      <Animated.View
        style={[
          styles.panel,
          {
            width: panelW,
            paddingTop: insets.top,
            paddingBottom: insets.bottom,
            transform: [{ translateX }],
          },
        ]}>
        {/* Profile */}
        <View style={styles.profile}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials(user)}</Text>
          </View>
          <Text style={styles.name} numberOfLines={1}>
            {user?.name || 'Your account'}
          </Text>
          <Text style={styles.email} numberOfLines={1}>
            {user?.email || 'Signed in'}
          </Text>
        </View>

        {/* Section title */}
        <View style={styles.sectionHead}>
          {mod && <mod.icon size={16} color={colors.primary} />}
          <Text style={styles.sectionTitle}>{section.title}</Text>
        </View>

        {/* Sub-routes */}
        <ScrollView showsVerticalScrollIndicator={false} style={styles.list}>
          {section.items.map(item => {
            const active = item.to === (activeSub || 'overview');
            return (
              <TouchableOpacity
                key={item.to}
                activeOpacity={0.7}
                style={[styles.item, active && styles.itemActive]}
                onPress={() => onSelect(item.to)}>
                <FeatherIcon
                  name={item.icon}
                  size={19}
                  color={active ? colors.primary : colors.muted}
                />
                <Text style={[styles.itemLabel, active && styles.itemLabelActive]} numberOfLines={1}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Logout */}
        <TouchableOpacity activeOpacity={0.8} style={styles.logout} onPress={onLogout}>
          <LogOutIcon size={19} color={colors.danger} />
          <Text style={styles.logoutText}>Log out</Text>
        </TouchableOpacity>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  panel: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    borderTopRightRadius: 22,
    borderBottomRightRadius: 22,
  },
  profile: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: { color: '#FFFFFF', fontWeight: '800', fontSize: 17, letterSpacing: 0.5 },
  name: { fontSize: 16, fontWeight: '800', color: colors.heading },
  email: { fontSize: 12.5, color: colors.muted, marginTop: 2, fontWeight: '500' },

  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: 8,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.faint,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  list: { flex: 1, paddingHorizontal: 10 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: radius.md,
  },
  itemActive: { backgroundColor: colors.primary50 },
  itemLabel: { fontSize: 14.5, color: colors.body, fontWeight: '500' },
  itemLabelActive: { color: colors.primaryDark, fontWeight: '700' },

  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: spacing.lg,
    marginTop: 8,
    marginBottom: 8,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    backgroundColor: '#FEF2F2',
  },
  logoutText: { fontSize: 14.5, fontWeight: '700', color: colors.danger },
});
