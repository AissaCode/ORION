import React, { useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { MessageBubble } from '../components/MessageBubble';
import type { Message, OrbState } from '../types';
import type { OrionPalette } from '../theme/tokens';
import type { UiStrings } from '../i18n/strings';

interface Props {
  palette: OrionPalette;
  strings: UiStrings;
  messages: Message[];
  orbState: OrbState;
  rtlUi: boolean;
  onSendText: (text: string) => void;
  onVoicePress: () => void;
  onPlayMessage: (msg: Message) => void;
  onRegenerate: () => void;
  onNewChat: () => void;
}

export const ChatScreen: React.FC<Props> = ({
  palette, strings, messages, orbState, rtlUi,
  onSendText, onVoicePress, onPlayMessage, onRegenerate, onNewChat,
}) => {
  const [draft, setDraft] = useState('');

  const handleSend = () => {
    const clean = draft.trim();
    if (!clean) return;
    setDraft('');
    onSendText(clean);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.container, { backgroundColor: palette.background }]}>
      <View style={[styles.header, { borderBottomColor: palette.border }]}>
        <Text style={[styles.headerTitle, { color: palette.textPrimary }]}>{strings.chat}</Text>
        <Pressable onPress={onNewChat} style={[styles.newBtn, { backgroundColor: palette.accentSoft }]}>
          <Ionicons name="add" size={18} color={palette.accent} />
          <Text style={[styles.newBtnText, { color: palette.accent }]}>{strings.newChat}</Text>
        </Pressable>
      </View>

      <FlatList
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.list}
        renderItem={({ item, index }) => (
          <MessageBubble
            message={item}
            palette={palette}
            strings={strings}
            onPlay={onPlayMessage}
            onRegenerate={index === messages.length - 1 && item.role === 'assistant' ? onRegenerate : undefined}
          />
        )}
        ListFooterComponent={
          orbState === 'thinking' ? (
            <View style={styles.thinkingRow}>
              <ActivityIndicator size="small" color={palette.accent} />
              <Text style={{ color: palette.textMuted, fontSize: 13 }}>{strings.thinking}</Text>
            </View>
          ) : null
        }
      />

      <View style={[styles.inputBar, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Pressable onPress={onVoicePress} style={[styles.voiceBtn, { backgroundColor: orbState === 'listening' ? palette.danger : palette.accentSoft }]}>
          <Ionicons name={orbState === 'listening' ? 'stop' : 'mic'} size={20} color={orbState === 'listening' ? '#FFF' : palette.accent} />
        </Pressable>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder={strings.chatPlaceholder}
          placeholderTextColor={palette.textMuted}
          onSubmitEditing={handleSend}
          multiline
          style={[
            styles.input,
            { color: palette.textPrimary, textAlign: rtlUi ? 'right' : 'left' },
          ]}
        />
        <Pressable onPress={handleSend} disabled={!draft.trim()} style={[styles.sendBtn, { backgroundColor: draft.trim() ? palette.accent : palette.surfaceElevated }]}>
          <Ionicons name="arrow-up" size={20} color={draft.trim() ? '#FFF' : palette.textMuted} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 14, borderBottomWidth: 1 },
  headerTitle: { fontSize: 20, fontWeight: '700' },
  newBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
  newBtnText: { fontSize: 13, fontWeight: '600' },
  list: { padding: 16, paddingBottom: 24 },
  thinkingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', margin: 12, padding: 8, borderRadius: 24, borderWidth: 1, gap: 8 },
  voiceBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, fontSize: 15, maxHeight: 110, paddingVertical: 8, paddingHorizontal: 6 },
  sendBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
});
