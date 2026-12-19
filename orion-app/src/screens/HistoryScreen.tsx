import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Conversation } from '../types';
import type { OrionPalette } from '../theme/tokens';
import type { UiStrings } from '../i18n/strings';

interface Props {
  palette: OrionPalette;
  strings: UiStrings;
  conversations: Conversation[];
  activeId: string;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
}

export const HistoryScreen: React.FC<Props> = ({
  palette, strings, conversations, activeId, onSelect, onNewChat, onRename, onDelete,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <View style={[styles.header, { borderBottomColor: palette.border }]}>
        <Text style={[styles.title, { color: palette.textPrimary }]}>{strings.history}</Text>
        <Pressable onPress={onNewChat} style={[styles.addBtn, { backgroundColor: palette.accentSoft }]}>
          <Ionicons name="add" size={18} color={palette.accent} />
          <Text style={[styles.addText, { color: palette.accent }]}>{strings.newChat}</Text>
        </Pressable>
      </View>

      <FlatList
        data={conversations}
        keyExtractor={(c) => c.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={[styles.empty, { color: palette.textMuted }]}>{strings.noHistory}</Text>}
        renderItem={({ item }) => (
          <View style={[styles.card, { backgroundColor: item.id === activeId ? palette.surfaceElevated : palette.surface, borderColor: item.id === activeId ? palette.accent : palette.border }]}>
            {editingId === item.id ? (
              <View style={styles.editRow}>
                <TextInput
                  value={editTitle}
                  onChangeText={setEditTitle}
                  style={[styles.editInput, { color: palette.textPrimary, borderColor: palette.border }]}
                />
                <Pressable
                  onPress={() => {
                    onRename(item.id, editTitle.trim() || item.title);
                    setEditingId(null);
                  }}
                >
                  <Ionicons name="checkmark-circle" size={24} color={palette.success} />
                </Pressable>
              </View>
            ) : (
              <Pressable onPress={() => onSelect(item.id)} style={styles.info}>
                <Text numberOfLines={1} style={[styles.cardTitle, { color: palette.textPrimary }]}>{item.title}</Text>
                <Text style={[styles.meta, { color: palette.textMuted }]}>
                  {item.messages.length} msgs · {new Date(item.updatedAt).toLocaleDateString()}
                </Text>
              </Pressable>
            )}
            <View style={styles.actions}>
              <Pressable onPress={() => { setEditingId(item.id); setEditTitle(item.title); }} hitSlop={8}>
                <Ionicons name="pencil-outline" size={18} color={palette.textMuted} />
              </Pressable>
              <Pressable onPress={() => onDelete(item.id)} hitSlop={8}>
                <Ionicons name="trash-outline" size={18} color={palette.danger} />
              </Pressable>
            </View>
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 14, borderBottomWidth: 1 },
  title: { fontSize: 20, fontWeight: '700' },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
  addText: { fontSize: 13, fontWeight: '600' },
  list: { padding: 16, gap: 10 },
  empty: { textAlign: 'center', marginTop: 40, fontSize: 14 },
  card: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderRadius: 16, borderWidth: 1, gap: 10 },
  info: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: '600' },
  meta: { fontSize: 12, marginTop: 3 },
  actions: { flexDirection: 'row', gap: 14 },
  editRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  editInput: { flex: 1, borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, fontSize: 14 },
});
