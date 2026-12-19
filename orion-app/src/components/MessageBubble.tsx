import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import type { Message } from '../types';
import type { OrionPalette } from '../theme/tokens';
import type { UiStrings } from '../i18n/strings';

interface Props {
  message: Message;
  palette: OrionPalette;
  strings: UiStrings;
  onPlay?: (msg: Message) => void;
  onRegenerate?: () => void;
}

export const MessageBubble: React.FC<Props> = ({ message, palette, strings, onPlay, onRegenerate }) => {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';

  const handleCopy = async () => {
    await Clipboard.setStringAsync(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  return (
    <View style={[styles.row, { justifyContent: isUser ? 'flex-end' : 'flex-start' }]}>
      <View
        style={[
          styles.bubble,
          {
            backgroundColor: message.error
              ? palette.dangerSoft
              : isUser
                ? palette.userBubble
                : palette.assistantBubble,
            borderColor: message.error ? palette.danger : palette.border,
          },
        ]}
      >
        <Text
          selectable
          style={[
            styles.text,
            {
              color: isUser ? palette.userBubbleText : palette.assistantBubbleText,
              textAlign: message.rtl ? 'right' : 'left',
              writingDirection: message.rtl ? 'rtl' : 'ltr',
            },
          ]}
        >
          {message.content}
        </Text>
        <View style={styles.metaRow}>
          <Text style={[styles.time, { color: isUser ? 'rgba(255,255,255,0.65)' : palette.textMuted }]}>
            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
          <View style={styles.actions}>
            <Pressable onPress={handleCopy} hitSlop={8}>
              <Ionicons
                name={copied ? 'checkmark' : 'copy-outline'}
                size={14}
                color={isUser ? 'rgba(255,255,255,0.75)' : palette.textMuted}
              />
            </Pressable>
            {!isUser && !message.error && onPlay ? (
              <Pressable onPress={() => onPlay(message)} hitSlop={8}>
                <Ionicons name="volume-high-outline" size={15} color={palette.accent} />
              </Pressable>
            ) : null}
            {!isUser && onRegenerate ? (
              <Pressable onPress={onRegenerate} hitSlop={8}>
                <Ionicons name="refresh-outline" size={14} color={palette.textMuted} />
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', marginBottom: 10 },
  bubble: {
    maxWidth: '84%',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 18,
    borderWidth: 1,
  },
  text: { fontSize: 15.5, lineHeight: 23 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6, gap: 12 },
  time: { fontSize: 11 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
