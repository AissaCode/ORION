import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { OrionLogo } from '../components/OrionLogo';
import { OrionOrb } from '../components/OrionOrb';
import { SoundWave } from '../components/SoundWave';
import type { HealthSnapshot, Message, OrbState, UserSettings } from '../types';
import type { OrionPalette } from '../theme/tokens';
import type { UiStrings } from '../i18n/strings';

interface Props {
  palette: OrionPalette;
  strings: UiStrings;
  settings: UserSettings;
  orbState: OrbState;
  audioLevel: number;
  lastMessage?: Message;
  statusMessage?: string;
  health?: HealthSnapshot | null;
  onOrbPress: () => void;
  onOpenChat: () => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
}

export const HomeScreen: React.FC<Props> = ({
  palette, strings, settings, orbState, audioLevel, lastMessage, statusMessage, health,
  onOrbPress, onOpenChat, onOpenHistory, onOpenSettings,
}) => {
  const statusLabel =
    statusMessage ||
    (orbState === 'listening'
      ? strings.listening
      : orbState === 'thinking'
        ? strings.thinking
        : orbState === 'speaking'
          ? strings.speaking
          : orbState === 'error'
            ? strings.error
            : strings.idle);

  const hintLabel =
    orbState === 'listening'
      ? strings.tapToStop
      : orbState === 'speaking'
        ? strings.interrupt
        : strings.tapToSpeak;

  const badgeColor = !health
    ? palette.textMuted
    : health.falKeyConfigured
      ? palette.success
      : palette.danger;
  const badgeText = !health
    ? strings.backendOffline
    : health.falKeyConfigured
      ? strings.backendOnline
      : strings.keyMissing;

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <View style={styles.topBar}>
        <View style={styles.brand}>
          <OrionLogo size={26} colorA={palette.accentCyan} colorB={palette.accentViolet} />
          <View>
            <Text style={[styles.title, { color: palette.textPrimary }]}>{settings.aiName}</Text>
            <Text style={[styles.subtitle, { color: palette.textMuted }]}>{strings.tagline}</Text>
          </View>
        </View>
        <View style={[styles.pill, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <View style={[styles.dot, { backgroundColor: badgeColor }]} />
          <Text style={[styles.pillText, { color: palette.textSecondary }]} numberOfLines={1}>{badgeText}</Text>
        </View>
      </View>

      <View style={styles.center}>
        <OrionOrb state={orbState} audioLevel={audioLevel} palette={palette} onPress={onOrbPress} size={208} />
        <View style={styles.waveWrap}>
          <SoundWave state={orbState} audioLevel={audioLevel} color={orbState === 'error' ? palette.danger : palette.accentCyan} />
        </View>
        <Text style={[styles.status, { color: palette.textPrimary }]}>{statusLabel}</Text>
        <Text style={[styles.hint, { color: palette.textMuted }]}>{hintLabel}</Text>
      </View>

      {lastMessage ? (
        <Pressable onPress={onOpenChat} style={[styles.preview, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text
            numberOfLines={2}
            style={[
              styles.previewText,
              { color: palette.textSecondary, textAlign: lastMessage.rtl ? 'right' : 'left' },
            ]}
          >
            {lastMessage.content}
          </Text>
        </Pressable>
      ) : null}

      <View style={styles.controls}>
        <Pressable onPress={onOpenHistory} style={[styles.iconBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Ionicons name="time-outline" size={22} color={palette.textSecondary} />
        </Pressable>
        <Pressable
          onPress={onOrbPress}
          style={[
            styles.micBtn,
            { backgroundColor: orbState === 'listening' ? palette.danger : palette.accent },
          ]}
        >
          <Ionicons
            name={orbState === 'listening' ? 'stop' : orbState === 'speaking' ? 'volume-mute' : 'mic'}
            size={28}
            color="#FFFFFF"
          />
        </Pressable>
        <Pressable onPress={onOpenSettings} style={[styles.iconBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Ionicons name="options-outline" size={22} color={palette.textSecondary} />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 20, justifyContent: 'space-between' },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontSize: 18, fontWeight: '700', letterSpacing: 2.2 },
  subtitle: { fontSize: 11, marginTop: 1 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1, maxWidth: 165 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  pillText: { fontSize: 11, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  waveWrap: { marginTop: 10, marginBottom: 8 },
  status: { fontSize: 19, fontWeight: '600', marginTop: 6 },
  hint: { fontSize: 13, marginTop: 5 },
  preview: { padding: 14, borderRadius: 16, borderWidth: 1, marginBottom: 18 },
  previewText: { fontSize: 13.5, lineHeight: 20 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 28, marginBottom: 6 },
  iconBtn: { width: 52, height: 52, borderRadius: 26, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  micBtn: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', elevation: 8 },
});
