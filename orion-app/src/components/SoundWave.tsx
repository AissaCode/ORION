import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import type { OrbState } from '../types';

interface Props {
  state: OrbState;
  audioLevel: number;
  color: string;
}

const BAR_FACTORS = [0.45, 0.75, 1, 0.85, 0.6, 0.95, 0.7, 0.5, 0.8];

export const SoundWave: React.FC<Props> = ({ state, audioLevel, color }) => {
  const anims = useRef(BAR_FACTORS.map(() => new Animated.Value(0.22))).current;

  useEffect(() => {
    if (state === 'idle' || state === 'error') {
      anims.forEach((a) => Animated.timing(a, { toValue: 0.2, duration: 250, useNativeDriver: true }).start());
      return;
    }
    if (state === 'listening') {
      anims.forEach((a, i) => {
        const target = Math.max(0.22, Math.min(1, 0.24 + audioLevel * BAR_FACTORS[i] * 0.9));
        Animated.timing(a, { toValue: target, duration: 110, useNativeDriver: true }).start();
      });
      return;
    }
    const loops = anims.map((a, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(a, { toValue: 0.35 + BAR_FACTORS[i] * 0.65, duration: 260 + i * 35, useNativeDriver: true }),
          Animated.timing(a, { toValue: 0.2, duration: 260 + i * 35, useNativeDriver: true }),
        ]),
      ),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [state, audioLevel, anims]);

  return (
    <View style={styles.row}>
      {anims.map((val, idx) => (
        <Animated.View
          key={idx}
          style={[
            styles.bar,
            { backgroundColor: color, transform: [{ scaleY: val }] },
          ]}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 34 },
  bar: { width: 4, height: 30, borderRadius: 4, opacity: 0.88 },
});
