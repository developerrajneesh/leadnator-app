/**
 * Leadnator — top app bar: hamburger + logo (opens the section drawer).
 */

import React from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, shadow } from '../theme';
import { BellIcon, MenuIcon } from './Icons';

function AppHeader({
  onMenu,
  onBell,
}: {
  onMenu: () => void;
  onBell?: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.wrap,
        { paddingTop: insets.top, paddingLeft: insets.left + 8, paddingRight: insets.right + 12 },
      ]}>
      <View style={styles.row}>
        <TouchableOpacity
          activeOpacity={0.7}
          style={styles.menuBtn}
          onPress={onMenu}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <MenuIcon size={24} color={colors.heading} />
        </TouchableOpacity>

        <Image
          source={require('../../assets/leadnator_logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.wordmark}>Leadnator</Text>

        <View style={styles.spacer} />

        <TouchableOpacity
          activeOpacity={0.7}
          style={styles.bellBtn}
          onPress={onBell}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <BellIcon size={21} color={colors.body} />
          <View style={styles.dot} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    ...shadow.soft,
  },
  row: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuBtn: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: { width: 30, height: 30, marginLeft: 2 },
  wordmark: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.heading,
    letterSpacing: -0.4,
    marginLeft: 8,
  },
  spacer: { flex: 1 },
  bellBtn: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.danger,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
});

export default AppHeader;
