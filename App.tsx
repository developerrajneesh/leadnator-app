/**
 * Leadnator mobile app.
 *
 * @format
 */

import { useEffect, useState } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AnimatedSplash from './AnimatedSplash';
import AppHeader from './src/components/AppHeader';
import Drawer from './src/components/Drawer';
import TabBar from './src/components/TabBar';
import HomeScreen from './src/screens/HomeScreen';
import AutopilotScreen from './src/screens/AutopilotScreen';
import PlaceholderScreen from './src/screens/PlaceholderScreen';
import AuthFlow from './src/screens/auth/AuthFlow';
import WhatsAppModule from './src/screens/whatsapp/WhatsAppModule';
import LeadsModule from './src/screens/leads/LeadsModule';
import { GridIcon } from './src/components/Icons';
import { getModule } from './src/tabs';
import { getSection } from './src/sections';
import { colors } from './src/theme';
import { AuthResult, clearAuth, getToken, setAuth } from './src/api/client';

function Screen({ active, sub }: { active: string; sub: string | null }) {
  // Fully-built modules route their own sub-pages.
  if (active === 'whatsapp') {
    return <WhatsAppModule sub={sub} />;
  }
  if (active === 'leads') {
    return <LeadsModule sub={sub} />;
  }

  // A specific sub-route (not the module's overview) → placeholder for now.
  if (sub && sub !== 'overview') {
    const item = getSection(active).items.find(i => i.to === sub);
    const mod = getModule(active);
    return (
      <PlaceholderScreen
        title={item?.label ?? 'Coming soon'}
        subtitle={`${getSection(active).title} · this screen is on the way.`}
        icon={mod?.icon ?? GridIcon}
      />
    );
  }

  switch (active) {
    case 'home':
      return <HomeScreen />;
    case 'autopilot':
      return <AutopilotScreen />;
    default: {
      const m = getModule(active);
      return (
        <PlaceholderScreen
          title={m?.label ?? 'Coming soon'}
          subtitle={m?.blurb ?? 'This section is on the way.'}
          icon={m?.icon ?? GridIcon}
        />
      );
    }
  }
}

function MainApp({ onLogout }: { onLogout: () => void }) {
  const [active, setActive] = useState('home');
  const [sub, setSub] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const changeTab = (key: string) => {
    setActive(key);
    setSub(null);
  };

  const selectSub = (to: string) => {
    setSub(to === 'overview' ? null : to);
    setDrawerOpen(false);
  };

  return (
    <View style={styles.container}>
      <AppHeader onMenu={() => setDrawerOpen(true)} />
      <Screen active={active} sub={sub} />
      <TabBar activeKey={active} onChange={changeTab} />
      <Drawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        moduleKey={active}
        activeSub={sub}
        onSelect={selectSub}
        onLogout={onLogout}
      />
    </View>
  );
}

function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [authed, setAuthed] = useState<boolean | null>(null);

  useEffect(() => {
    getToken().then(t => setAuthed(!!t));
  }, []);

  const handleAuthed = async (res: AuthResult) => {
    if (res?.token) {
      await setAuth(res.token, res.user ?? {}, res.organization ?? null, res.loginAs ?? 'user');
      setAuthed(true);
    }
  };

  const handleLogout = async () => {
    await clearAuth();
    setAuthed(false);
  };

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />
      <View style={styles.container}>
        {authed === true && <MainApp onLogout={handleLogout} />}
        {authed === false && <AuthFlow onAuthed={handleAuthed} />}
      </View>
      {showSplash && <AnimatedSplash onFinish={() => setShowSplash(false)} />}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
});

export default App;
