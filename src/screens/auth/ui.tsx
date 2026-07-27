/**
 * Leadnator — shared auth UI (branded shell, fields, button, banners).
 */

import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow, spacing } from '../../theme';
import {
  AlertIcon,
  CheckCircleIcon,
  EyeIcon,
  EyeOffIcon,
} from '../../components/Icons';

type IconCmp = React.ComponentType<{ size?: number; color?: string }>;

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={styles.flex}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: insets.top + 24,
          paddingBottom: insets.bottom + 28,
          paddingHorizontal: 22 + insets.left,
        }}>
        <View style={styles.brand}>
          <Image
            source={require('../../../assets/leadnator_logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.wordmark}>Leadnator</Text>
          <Text style={styles.tagline}>AI-POWERED GROWTH PLATFORM</Text>
        </View>

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>

        <View style={styles.card}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function Field({
  label,
  icon: Icon,
  password,
  value,
  onChangeText,
  ...rest
}: {
  label: string;
  icon?: IconCmp;
  password?: boolean;
  value: string;
  onChangeText: (t: string) => void;
} & Omit<TextInputProps, 'value' | 'onChangeText'>) {
  const [show, setShow] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputWrap}>
        {Icon && (
          <View style={styles.leftIcon}>
            <Icon size={18} color={colors.muted} />
          </View>
        )}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholderTextColor={colors.faint}
          secureTextEntry={password && !show}
          style={[styles.input, Icon ? { paddingLeft: 44 } : null, password ? { paddingRight: 44 } : null]}
          {...rest}
        />
        {password && (
          <TouchableOpacity
            style={styles.rightIcon}
            onPress={() => setShow(s => !s)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            {show ? (
              <EyeOffIcon size={18} color={colors.muted} />
            ) : (
              <EyeIcon size={18} color={colors.muted} />
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

export function PrimaryButton({
  title,
  onPress,
  loading,
  disabled,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}) {
  const off = disabled || loading;
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={off}
      style={[styles.button, off && styles.buttonOff]}>
      {loading ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : (
        <Text style={styles.buttonText}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

export function Banner({
  type,
  message,
}: {
  type: 'error' | 'success';
  message: string;
}) {
  if (!message) return null;
  const err = type === 'error';
  return (
    <View style={[styles.banner, err ? styles.bannerErr : styles.bannerOk]}>
      {err ? (
        <AlertIcon size={16} color="#B91C1C" />
      ) : (
        <CheckCircleIcon size={16} color="#166534" />
      )}
      <Text style={[styles.bannerText, { color: err ? '#B91C1C' : '#166534' }]}>
        {message}
      </Text>
    </View>
  );
}

export function LinkRow({
  text,
  actionLabel,
  onPress,
}: {
  text?: string;
  actionLabel: string;
  onPress: () => void;
}) {
  return (
    <View style={styles.linkRow}>
      {text ? <Text style={styles.linkText}>{text} </Text> : null}
      <TouchableOpacity onPress={onPress} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <Text style={styles.linkAction}>{actionLabel}</Text>
      </TouchableOpacity>
    </View>
  );
}

export function OtpInput({
  value,
  onChange,
  length = 6,
}: {
  value: string;
  onChange: (v: string) => void;
  length?: number;
}) {
  const refs = React.useRef<Array<TextInput | null>>([]);

  const setDigit = (i: number, digit: string) => {
    const chars = value.split('');
    chars[i] = digit;
    onChange(chars.join('').replace(/\D/g, '').slice(0, length));
  };

  return (
    <View style={styles.otpRow}>
      {Array.from({ length }).map((_, i) => (
        <TextInput
          key={i}
          ref={el => {
            refs.current[i] = el;
          }}
          value={value[i] || ''}
          onChangeText={t => {
            const digit = t.replace(/\D/g, '').slice(-1);
            setDigit(i, digit);
            if (digit && i < length - 1) refs.current[i + 1]?.focus();
          }}
          onKeyPress={e => {
            if (e.nativeEvent.key === 'Backspace' && !value[i] && i > 0) {
              refs.current[i - 1]?.focus();
              setDigit(i - 1, '');
            }
          }}
          keyboardType="number-pad"
          maxLength={1}
          selectTextOnFocus
          style={[styles.otpBox, value[i] ? styles.otpBoxOn : null]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  brand: { alignItems: 'center', marginBottom: 26 },
  logo: { width: 60, height: 60, marginBottom: 10 },
  wordmark: { fontSize: 26, fontWeight: '800', color: colors.heading, letterSpacing: -0.6 },
  tagline: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.8,
    color: colors.primary,
    marginTop: 5,
  },
  title: { fontSize: 24, fontWeight: '800', color: colors.heading, letterSpacing: -0.5 },
  subtitle: { fontSize: 14, color: colors.muted, marginTop: 6, marginBottom: 20, lineHeight: 20, fontWeight: '500' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  field: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '600', color: colors.body, marginBottom: 7 },
  inputWrap: { justifyContent: 'center' },
  input: {
    height: 50,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    fontSize: 15,
    color: colors.heading,
  },
  leftIcon: { position: 'absolute', left: 14, zIndex: 1 },
  rightIcon: { position: 'absolute', right: 12, zIndex: 1, padding: 4 },
  button: {
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    ...shadow.green,
  },
  buttonOff: { opacity: 0.6 },
  buttonText: { color: '#FFFFFF', fontSize: 15.5, fontWeight: '700', letterSpacing: 0.2 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 11,
    borderRadius: radius.sm,
    marginBottom: 14,
    gap: 8,
  },
  bannerErr: { backgroundColor: '#FEE2E2' },
  bannerOk: { backgroundColor: '#F0FDF4', borderWidth: 1, borderColor: '#BBF7D0' },
  bannerText: { flex: 1, fontSize: 13, fontWeight: '500' },
  linkRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 18 },
  linkText: { fontSize: 13.5, color: colors.muted, fontWeight: '500' },
  linkAction: { fontSize: 13.5, color: colors.primary, fontWeight: '700' },
  otpRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  otpBox: {
    width: 46,
    height: 56,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: '#E2E8F0',
    backgroundColor: colors.bg,
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '800',
    color: colors.heading,
  },
  otpBoxOn: { borderColor: colors.primary, backgroundColor: colors.surface },
});
