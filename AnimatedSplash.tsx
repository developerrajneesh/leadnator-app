/**
 * Leadnator — Animated Splash Screen
 * Pure React Native Animated API (no native dependencies).
 */

import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';

const BRAND_GREEN = '#16A34A';

type Props = {
  onFinish: () => void;
};

function AnimatedSplash({ onFinish }: Props) {
  const container = useRef(new Animated.Value(1)).current; // whole-screen fade-out
  const logoScale = useRef(new Animated.Value(0.7)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textShift = useRef(new Animated.Value(16)).current;
  const halo = useRef(new Animated.Value(0)).current; // pulsing halo behind logo
  const bar = useRef(new Animated.Value(0)).current; // loading bar progress

  useEffect(() => {
    // Soft pulsing halo behind the logo (loops until fade-out)
    const haloLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(halo, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(halo, {
          toValue: 0,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    haloLoop.start();

    Animated.sequence([
      // Logo pops in
      Animated.parallel([
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 6,
          tension: 60,
          useNativeDriver: true,
        }),
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 500,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
      // Wordmark + tagline rise up
      Animated.parallel([
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 450,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(textShift, {
          toValue: 0,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      // Loading bar fills
      Animated.timing(bar, {
        toValue: 1,
        duration: 900,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: false,
      }),
      Animated.delay(200),
      // Fade the whole splash out
      Animated.timing(container, {
        toValue: 0,
        duration: 450,
        easing: Easing.in(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start(() => {
      haloLoop.stop();
      onFinish();
    });
  }, [bar, container, halo, logoOpacity, logoScale, textOpacity, textShift, onFinish]);

  const haloScale = halo.interpolate({
    inputRange: [0, 1],
    outputRange: [0.9, 1.25],
  });
  const haloOpacity = halo.interpolate({
    inputRange: [0, 1],
    outputRange: [0.28, 0],
  });
  const barWidth = bar.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Animated.View style={[styles.root, { opacity: container }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <View style={styles.center}>
        <View style={styles.logoWrap}>
          <Animated.View
            style={[
              styles.halo,
              { opacity: haloOpacity, transform: [{ scale: haloScale }] },
            ]}
          />
          <Animated.Image
            source={require('./assets/leadnator_logo.png')}
            style={[
              styles.logo,
              { opacity: logoOpacity, transform: [{ scale: logoScale }] },
            ]}
            resizeMode="contain"
          />
        </View>

        <Animated.View
          style={{
            opacity: textOpacity,
            transform: [{ translateY: textShift }],
          }}>
          <Text style={styles.wordmark}>Leadnator</Text>
          <Text style={styles.tagline}>Smarter Leads. Faster Growth.</Text>
        </Animated.View>
      </View>

      <View style={styles.barTrack}>
        <Animated.View style={[styles.barFill, { width: barWidth }]} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  halo: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: BRAND_GREEN,
  },
  logo: {
    width: 116,
    height: 116,
  },
  wordmark: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: 0.5,
    color: '#111827',
    textAlign: 'center',
  },
  tagline: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: '500',
    letterSpacing: 0.3,
    color: '#6B7280',
    textAlign: 'center',
  },
  barTrack: {
    position: 'absolute',
    bottom: 72,
    width: 150,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: BRAND_GREEN,
  },
});

export default AnimatedSplash;
