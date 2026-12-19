import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { OrbState } from '../types';
import type { OrionPalette } from '../theme/tokens';

interface Props {
  state: OrbState;
  audioLevel: number; // 0..1
  palette: OrionPalette;
  onPress: () => void;
  size?: number;
}

/**
 * Interactive animated ORION AI orb with 5 states:
 * idle, listening, thinking, speaking, error.
 */
export const OrionOrb: React.FC<Props> = ({ state, audioLevel, palette, onPress, size = 210 }) => {
  const pulse = useRef(new Animated.Value(1)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const ringOpacity = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    pulse.stopAnimation();
    spin.stopAnimation();
    ringOpacity.stopAnimation();

    if (state === 'idle') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1.045, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 0.97, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ]),
      ).start();
      Animated.timing(ringOpacity, { toValue: 0.25, duration: 400, useNativeDriver: true }).start();
    } else if (state === 'thinking') {
      Animated.loop(
        Animated.timing(spin, { toValue: 1, duration: 2600, easing: Easing.linear, useNativeDriver: true }),
      ).start();
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1.07, duration: 650, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 0.95, duration: 650, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ]),
      ).start();
      Animated.timing(ringOpacity, { toValue: 0.72, duration: 250, useNativeDriver: true }).start();
    } else if (state === 'speaking') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1.12, duration: 420, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 0.96, duration: 420, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ]),
      ).start();
      Animated.timing(ringOpacity, { toValue: 0.88, duration: 200, useNativeDriver: true }).start();
    } else if (state === 'error') {
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.08, duration: 180, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.96, duration: 180, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1.0, duration: 180, useNativeDriver: true }),
      ]).start();
      Animated.timing(ringOpacity, { toValue: 0.75, duration: 200, useNativeDriver: true }).start();
    } else {
      Animated.timing(ringOpacity, { toValue: 0.85, duration: 200, useNativeDriver: true }).start();
    }
  }, [state, pulse, spin, ringOpacity]);

  const reactiveScale = state === 'listening' ? 1 + audioLevel * 0.22 : 1;
  const rotation = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const colors: [string, string, string] =
    state === 'error'
      ? ['#FF5D73', '#D92D4B', '#7A1B35']
      : state === 'listening'
        ? ['#4BE3FF', '#3DE39C', '#7C9EFF']
        : palette.orbCore;

  return (
    <Pressable onPress={onPress} style={[styles.wrapper, { width: size + 76, height: size + 76 }]} accessibilityRole="button" accessibilityLabel="ORION voice orb">
      <Animated.View
        style={[
          styles.halo,
          {
            width: size + 64,
            height: size + 64,
            borderRadius: (size + 64) / 2,
            borderColor: state === 'error' ? palette.danger : palette.accentCyan,
            opacity: ringOpacity,
            transform: [{ scale: state === 'listening' ? reactiveScale * 1.06 : pulse }, { rotate: rotation }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.coreContainer,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            shadowColor: state === 'error' ? palette.danger : palette.accentCyan,
            transform: [{ scale: state === 'listening' ? reactiveScale : pulse }, { rotate: rotation }],
          },
        ]}
      >
        <LinearGradient colors={colors} start={{ x: 0.1, y: 0.1 }} end={{ x: 0.9, y: 0.9 }} style={[styles.gradient, { borderRadius: size / 2 }]}>
          <View style={[styles.innerSheen, { width: size * 0.72, height: size * 0.72, borderRadius: size * 0.36 }]} />
        </LinearGradient>
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', borderWidth: 1.5, borderStyle: 'dashed' },
  coreContainer: {
    elevation: 22,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 34,
  },
  gradient: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  innerSheen: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.32)',
  },
});
