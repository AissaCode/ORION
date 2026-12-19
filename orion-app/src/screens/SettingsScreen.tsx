import React from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import type { HealthSnapshot, PersonalityStyle, ResponseLength, SupportedLanguage, ThemeMode, UsageSnapshot, UserSettings } from '../types';
import type { OrionPalette } from '../theme/tokens';
import type { UiStrings } from '../i18n/strings';

interface Props {
  palette: OrionPalette;
  strings: UiStrings;
  settings: UserSettings;
  health?: HealthSnapshot | null;
  usage?: UsageSnapshot | null;
  onChange: (patch: Partial<UserSettings>) => void;
  onRefreshStatus: () => void;
  onClearAll: () => void;
}

const LANGS: Array<{ id: SupportedLanguage; label: string }> = [
  { id: 'auto', label: 'Auto' },
  { id: 'ar', label: 'العربية' },
  { id: 'dz', label: 'الدارجة DZ' },
  { id: 'en', label: 'English' },
  { id: 'fr', label: 'Français' },
];
const PERSONALITIES: PersonalityStyle[] = ['balanced', 'direct', 'warm', 'analytical'];
const LENGTHS: ResponseLength[] = ['concise', 'normal', 'detailed'];
const THEMES: ThemeMode[] = ['dark', 'light', 'system'];

export const SettingsScreen: React.FC<Props> = ({
  palette, strings, settings, health, usage, onChange, onRefreshStatus, onClearAll,
}) => {
  const chip = (active: boolean) => ({
    backgroundColor: active ? palette.accent : palette.surfaceElevated,
    borderColor: active ? palette.accent : palette.border,
  });

  return (
    <ScrollView style={[styles.container, { backgroundColor: palette.background }]} contentContainerStyle={styles.content}>
      <Text style={[styles.title, { color: palette.textPrimary }]}>{strings.settings}</Text>

      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Text style={[styles.section, { color: palette.textMuted }]}>IDENTITY & BACKEND</Text>
        <Text style={[styles.label, { color: palette.textSecondary }]}>Companion Name</Text>
        <TextInput
          value={settings.aiName}
          onChangeText={(aiName) => onChange({ aiName })}
          style={[styles.input, { color: palette.textPrimary, borderColor: palette.border }]}
        />
        <Text style={[styles.label, { color: palette.textSecondary }]}>Secure Backend URL (HTTPS)</Text>
        <TextInput
          value={settings.backendUrl}
          autoCapitalize="none"
          onChangeText={(backendUrl) => onChange({ backendUrl })}
          style={[styles.input, { color: palette.textPrimary, borderColor: palette.border }]}
        />
        <Text style={[styles.label, { color: palette.textSecondary }]}>App Auth Token (Optional, NOT FAL_KEY)</Text>
        <TextInput
          value={settings.appToken}
          secureTextEntry
          autoCapitalize="none"
          onChangeText={(appToken) => onChange({ appToken })}
          style={[styles.input, { color: palette.textPrimary, borderColor: palette.border }]}
        />
        <Pressable onPress={onRefreshStatus} style={[styles.actionBtn, { backgroundColor: palette.accentSoft }]}>
          <Text style={{ color: palette.accent, fontWeight: '600' }}>
            {health ? `Connected · FAL_KEY: ${health.falKeyConfigured ? 'Set' : 'Missing'}` : 'Test Connection'}
          </Text>
        </Pressable>
      </View>

      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Text style={[styles.section, { color: palette.textMuted }]}>LANGUAGE</Text>
        <View style={styles.chipRow}>
          {LANGS.map((l) => (
            <Pressable key={l.id} onPress={() => onChange({ language: l.id })} style={[styles.chip, chip(settings.language === l.id)]}>
              <Text style={{ color: settings.language === l.id ? '#FFF' : palette.textSecondary, fontSize: 13, fontWeight: '600' }}>{l.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Text style={[styles.section, { color: palette.textMuted }]}>PERSONALITY & LENGTH</Text>
        <View style={styles.chipRow}>
          {PERSONALITIES.map((p) => (
            <Pressable key={p} onPress={() => onChange({ personality: p })} style={[styles.chip, chip(settings.personality === p)]}>
              <Text style={{ color: settings.personality === p ? '#FFF' : palette.textSecondary, fontSize: 13, textTransform: 'capitalize' }}>{p}</Text>
            </Pressable>
          ))}
        </View>
        <View style={[styles.chipRow, { marginTop: 10 }]}>
          {LENGTHS.map((len) => (
            <Pressable key={len} onPress={() => onChange({ responseLength: len })} style={[styles.chip, chip(settings.responseLength === len)]}>
              <Text style={{ color: settings.responseLength === len ? '#FFF' : palette.textSecondary, fontSize: 13, textTransform: 'capitalize' }}>{len}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Text style={[styles.section, { color: palette.textMuted }]}>AUDIO & THEME</Text>
        <View style={styles.switchRow}>
          <Text style={{ color: palette.textPrimary, fontSize: 14 }}>Auto-speak AI replies</Text>
          <Switch value={settings.autoSpeak} onValueChange={(autoSpeak) => onChange({ autoSpeak })} />
        </View>
        <View style={[styles.chipRow, { marginTop: 10 }]}>
          {THEMES.map((t) => (
            <Pressable key={t} onPress={() => onChange({ theme: t })} style={[styles.chip, chip(settings.theme === t)]}>
              <Text style={{ color: settings.theme === t ? '#FFF' : palette.textSecondary, fontSize: 13, textTransform: 'capitalize' }}>{t}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {usage ? (
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.section, { color: palette.textMuted }]}>USAGE & COST TODAY</Text>
          <Text style={{ color: palette.textPrimary, fontSize: 14 }}>
            Requests: {usage.requestsToday} / {usage.dailyMaxRequests}
          </Text>
          <Text style={{ color: palette.textSecondary, fontSize: 14, marginTop: 4 }}>
            Estimated cost: ${usage.estimatedUsdToday.toFixed(4)} / ${usage.dailyMaxUsd.toFixed(2)}
          </Text>
        </View>
      ) : null}

      <Pressable onPress={onClearAll} style={[styles.dangerBtn, { backgroundColor: palette.dangerSoft, borderColor: palette.danger }]}>
        <Text style={{ color: palette.danger, fontWeight: '600' }}>Clear All Local Conversations & Settings</Text>
      </Pressable>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 18, paddingBottom: 40, gap: 14 },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 4 },
  card: { borderRadius: 18, borderWidth: 1, padding: 16, gap: 8 },
  section: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginBottom: 4 },
  label: { fontSize: 12, marginTop: 4 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  actionBtn: { marginTop: 8, paddingVertical: 11, borderRadius: 12, alignItems: 'center' },
  dangerBtn: { paddingVertical: 13, borderRadius: 14, borderWidth: 1, alignItems: 'center' },
});
