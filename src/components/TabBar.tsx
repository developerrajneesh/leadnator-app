/**
 * Leadnator — bottom tab bar (mirrors the web MobileTabBar).
 * Flat full-width bar: 4 primary tabs + a "More" bottom-sheet with every module.
 * Pure RN Animated — no navigation library.
 */

import React, { useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow } from '../theme';
import { CloseIcon, GridIcon } from './Icons';
import { getModule, MODULES, PRIMARY_KEYS } from '../tabs';

type Props = {
  activeKey: string;
  onChange: (key: string) => void;
};

function BarItem({
  label,
  active,
  icon: Icon,
  onPress,
}: {
  label: string;
  active: boolean;
  icon: React.ComponentType<{ size?: number; color?: string }>;
  onPress: () => void;
}) {
  const color = active ? colors.primary : colors.muted;
  return (
    <TouchableOpacity activeOpacity={0.7} style={styles.item} onPress={onPress}>
      <Icon size={22} color={color} />
      <Text style={[styles.itemLabel, { color }]} numberOfLines={1}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

function TabBar({ activeKey, onChange }: Props) {
  const insets = useSafeAreaInsets();
  const [rendered, setRendered] = useState(false);
  const anim = useRef(new Animated.Value(0)).current;

  const primary = PRIMARY_KEYS.map(getModule).filter(Boolean) as ReturnType<
    typeof getModule
  >[];

  const openSheet = () => {
    setRendered(true);
    Animated.timing(anim, {
      toValue: 1,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };
  const closeSheet = () => {
    Animated.timing(anim, {
      toValue: 0,
      duration: 200,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(() => setRendered(false));
  };

  const select = (key: string) => {
    onChange(key);
    if (rendered) closeSheet();
  };

  const moreActive = rendered || !PRIMARY_KEYS.includes(activeKey);

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [600, 0],
  });

  return (
    <>
      <View
        style={[
          styles.bar,
          { paddingBottom: insets.bottom + 6, paddingLeft: insets.left, paddingRight: insets.right },
        ]}>
        {primary.map(m => (
          <BarItem
            key={m!.key}
            label={m!.label}
            icon={m!.icon}
            active={activeKey === m!.key}
            onPress={() => select(m!.key)}
          />
        ))}
        <BarItem
          label="More"
          icon={GridIcon}
          active={moreActive}
          onPress={() => (rendered ? closeSheet() : openSheet())}
        />
      </View>

      <Modal
        visible={rendered}
        transparent
        statusBarTranslucent
        animationType="none"
        onRequestClose={closeSheet}>
        <Animated.View style={[styles.backdrop, { opacity: anim }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeSheet} />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheet,
            { paddingBottom: insets.bottom + 24, transform: [{ translateY }] },
          ]}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHead}>
            <Text style={styles.sheetTitle}>All sections</Text>
            <TouchableOpacity activeOpacity={0.7} style={styles.closeBtn} onPress={closeSheet}>
              <CloseIcon size={16} color={colors.body} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.grid}>
              {MODULES.map(m => {
                const Icon = m.icon;
                const isActive = m.key === activeKey;
                return (
                  <TouchableOpacity
                    key={m.key}
                    activeOpacity={0.8}
                    style={[styles.gridItem, isActive && styles.gridItemActive]}
                    onPress={() => select(m.key)}>
                    <Icon size={24} color={m.brand} />
                    <Text style={styles.gridLabel} numberOfLines={1}>
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        </Animated.View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 12,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 4,
  },
  itemLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.1,
  },

  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 10,
    maxHeight: '80%',
    ...shadow.card,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
    marginBottom: 12,
  },
  sheetHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.heading,
    letterSpacing: -0.3,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  gridItem: {
    width: '23%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    marginBottom: 10,
    borderRadius: 16,
    backgroundColor: colors.bg,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  gridItemActive: {
    backgroundColor: colors.primary50,
    borderColor: colors.primary,
  },
  gridLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.body,
    marginTop: 8,
    textAlign: 'center',
  },
});

export default TabBar;
