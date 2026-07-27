/**
 * Leadnator — auth flow (login / signup / verify OTP / forgot / reset).
 * Mirrors the web frontend/src/pages/Auth/Auth.jsx behaviour.
 */

import React, { useState } from 'react';
import { Text, TouchableOpacity, View, StyleSheet } from 'react-native';
import { api, ApiError, AuthResult } from '../../api/client';
import { colors } from '../../theme';
import {
  LockIcon,
  MailIcon,
  PhoneIcon,
  UserIcon,
} from '../../components/Icons';
import {
  AuthShell,
  Banner,
  Field,
  LinkRow,
  OtpInput,
  PrimaryButton,
} from './ui';

type AuthView = 'login' | 'signup' | 'forgot' | 'otp' | 'reset';

export default function AuthFlow({
  onAuthed,
}: {
  onAuthed: (res: AuthResult) => void;
}) {
  const [view, setView] = useState<AuthView>('login');
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [pendingEmail, setPendingEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPass, setNewPass] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }));
  const go = (v: AuthView) => {
    setError('');
    setOk('');
    setView(v);
  };
  const msg = (e: unknown, fallback: string) =>
    e instanceof Error ? e.message || fallback : fallback;

  async function handleLogin() {
    setError('');
    setLoading(true);
    try {
      const res = await api.auth.login(form.email.trim(), form.password);
      onAuthed(res);
    } catch (e) {
      if (e instanceof ApiError && e.data?.needsVerification) {
        setPendingEmail(e.data.email || form.email.trim());
        setOtp('');
        go('otp');
      } else {
        setError(msg(e, 'Authentication failed. Please try again.'));
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleSignup() {
    setError('');
    setLoading(true);
    try {
      const res = await api.auth.signup(
        form.name.trim() || 'User',
        form.email.trim(),
        form.password,
        form.phone.trim(),
      );
      if (res?.pendingVerification) {
        setPendingEmail(res.email || form.email.trim());
        setOtp('');
        go('otp');
      } else {
        onAuthed(res);
      }
    } catch (e) {
      setError(msg(e, 'Could not create your account.'));
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify() {
    setError('');
    setLoading(true);
    try {
      const res = await api.auth.verifyOtp(pendingEmail, otp.trim());
      onAuthed(res);
    } catch (e) {
      setError(msg(e, 'Verification failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setError('');
    setOk('');
    try {
      await api.auth.resendOtp(pendingEmail);
      setOk('A new code has been sent to your email.');
    } catch (e) {
      setError(msg(e, "Couldn't resend the code."));
    }
  }

  async function handleForgot() {
    setError('');
    setLoading(true);
    try {
      await api.auth.forgotPassword(form.email.trim());
      setOk('Reset link sent! Check your inbox (and spam). It expires in 1 hour.');
    } catch (e) {
      setError(msg(e, 'Failed to send reset email.'));
    } finally {
      setLoading(false);
    }
  }

  async function handleReset() {
    setError('');
    setLoading(true);
    try {
      await api.auth.resetPassword(resetToken.trim(), newPass);
      setOk('Password updated. You can sign in now.');
      setTimeout(() => go('login'), 1200);
    } catch (e) {
      setError(msg(e, 'Could not reset your password.'));
    } finally {
      setLoading(false);
    }
  }

  // ---- Views --------------------------------------------------------------
  if (view === 'otp') {
    return (
      <AuthShell
        title="Verify your email"
        subtitle={`Enter the 6-digit code we sent to ${pendingEmail}. It expires in 10 minutes.`}>
        <Banner type="error" message={error} />
        <Banner type="success" message={ok} />
        <OtpInput value={otp} onChange={setOtp} />
        <View style={{ height: 18 }} />
        <PrimaryButton
          title="Verify & continue"
          onPress={handleVerify}
          loading={loading}
          disabled={otp.length !== 6}
        />
        <View style={styles.center}>
          <Text style={styles.dim}>Didn't get it? </Text>
          <TouchableOpacity onPress={handleResend}>
            <Text style={styles.link}>Resend code</Text>
          </TouchableOpacity>
        </View>
        <LinkRow actionLabel="← Back" onPress={() => go('login')} />
      </AuthShell>
    );
  }

  if (view === 'forgot') {
    return (
      <AuthShell
        title="Forgot your password?"
        subtitle="Enter your email and we'll send you a secure link to reset it.">
        <Banner type="error" message={error} />
        <Banner type="success" message={ok} />
        <Field
          label="Email"
          icon={MailIcon}
          value={form.email}
          onChangeText={t => set('email', t)}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <PrimaryButton
          title="Send reset link"
          onPress={handleForgot}
          loading={loading}
          disabled={!form.email.trim()}
        />
        <LinkRow actionLabel="I have a reset code" onPress={() => go('reset')} />
        <LinkRow actionLabel="← Back to sign in" onPress={() => go('login')} />
      </AuthShell>
    );
  }

  if (view === 'reset') {
    return (
      <AuthShell
        title="Reset password"
        subtitle="Paste the reset code from your email and choose a new password.">
        <Banner type="error" message={error} />
        <Banner type="success" message={ok} />
        <Field
          label="Reset code"
          value={resetToken}
          onChangeText={setResetToken}
          placeholder="Paste code from email"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Field
          label="New password"
          icon={LockIcon}
          password
          value={newPass}
          onChangeText={setNewPass}
          placeholder="Enter a new password"
        />
        <PrimaryButton
          title="Update password"
          onPress={handleReset}
          loading={loading}
          disabled={!resetToken.trim() || newPass.length < 6}
        />
        <LinkRow actionLabel="← Back to sign in" onPress={() => go('login')} />
      </AuthShell>
    );
  }

  if (view === 'signup') {
    return (
      <AuthShell
        title="Create your account"
        subtitle="Start your free trial — no credit card needed.">
        <Banner type="error" message={error} />
        <Field
          label="Full name"
          icon={UserIcon}
          value={form.name}
          onChangeText={t => set('name', t)}
          placeholder="Your name"
        />
        <Field
          label="Email"
          icon={MailIcon}
          value={form.email}
          onChangeText={t => set('email', t)}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Field
          label="Phone number"
          icon={PhoneIcon}
          value={form.phone}
          onChangeText={t => set('phone', t)}
          placeholder="+91 98765 43210"
          keyboardType="phone-pad"
        />
        <Field
          label="Password"
          icon={LockIcon}
          password
          value={form.password}
          onChangeText={t => set('password', t)}
          placeholder="Create a password"
        />
        <PrimaryButton
          title="Create account"
          onPress={handleSignup}
          loading={loading}
          disabled={!form.email.trim() || form.password.length < 6}
        />
        <LinkRow
          text="Already registered?"
          actionLabel="Sign in"
          onPress={() => go('login')}
        />
      </AuthShell>
    );
  }

  // login (default)
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to access your leads, campaigns and analytics.">
      <Banner type="error" message={error} />
      <Field
        label="Email"
        icon={MailIcon}
        value={form.email}
        onChangeText={t => set('email', t)}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Field
        label="Password"
        icon={LockIcon}
        password
        value={form.password}
        onChangeText={t => set('password', t)}
        placeholder="Enter your password"
      />
      <TouchableOpacity style={styles.forgot} onPress={() => go('forgot')}>
        <Text style={styles.link}>Forgot password?</Text>
      </TouchableOpacity>
      <PrimaryButton
        title="Sign in"
        onPress={handleLogin}
        loading={loading}
        disabled={!form.email.trim() || !form.password}
      />
      <LinkRow
        text="Don't have an account?"
        actionLabel="Sign up"
        onPress={() => go('signup')}
      />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  center: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 16 },
  dim: { fontSize: 13.5, color: colors.muted, fontWeight: '500' },
  link: { fontSize: 13.5, color: colors.primary, fontWeight: '700' },
  forgot: { alignSelf: 'flex-end', marginBottom: 16, marginTop: 2 },
});
