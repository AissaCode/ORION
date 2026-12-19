import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { DARK_PALETTE, LIGHT_PALETTE } from './src/theme/tokens';
import { UI_STRINGS, isRtl } from './src/i18n/strings';
import {
  DEFAULT_SETTINGS,
  clearAllLocalData,
  loadConversations,
  loadSettings,
  saveConversations,
  saveSettings,
} from './src/storage/localStore';
import { orionApi } from './src/services/apiClient';
import { voiceController } from './src/services/voiceController';
import { HomeScreen } from './src/screens/HomeScreen';
import { ChatScreen } from './src/screens/ChatScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import type { Conversation, HealthSnapshot, Message, OrbState, ScreenName, UsageSnapshot, UserSettings } from './src/types';

function makeConversation(): Conversation {
  const now = new Date().toISOString();
  return { id: `c_${Date.now()}`, title: 'New Conversation', createdAt: now, updatedAt: now, messages: [] };
}

export default function App() {
  const systemScheme = useColorScheme();
  const [screen, setScreen] = useState<ScreenName>('home');
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [conversations, setConversations] = useState<Conversation[]>([makeConversation()]);
  const [activeId, setActiveId] = useState<string>(conversations[0].id);
  const [orbState, setOrbState] = useState<OrbState>('idle');
  const [audioLevel, setAudioLevel] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | undefined>();
  const [health, setHealth] = useState<HealthSnapshot | null>(null);
  const [usage, setUsage] = useState<UsageSnapshot | null>(null);

  const isDark = settings.theme === 'dark' || (settings.theme === 'system' && systemScheme !== 'light');
  const palette = isDark ? DARK_PALETTE : LIGHT_PALETTE;
  const strings = UI_STRINGS[settings.language] || UI_STRINGS.en;
  const activeConv = conversations.find((c) => c.id === activeId) || conversations[0];

  useEffect(() => {
    (async () => {
      const [savedSettings, savedConvs] = await Promise.all([loadSettings(), loadConversations()]);
      setSettings(savedSettings);
      if (savedConvs.length > 0) {
        setConversations(savedConvs);
        setActiveId(savedConvs[0].id);
      }
    })();
  }, []);

  const refreshStatus = useCallback(async (cfg: UserSettings = settings) => {
    try {
      const h = await orionApi.checkHealth(cfg);
      setHealth(h);
      const u = await orionApi.getUsage(cfg).catch(() => null);
      setUsage(u);
    } catch {
      setHealth(null);
    }
  }, [settings]);

  useEffect(() => {
    refreshStatus(settings);
  }, [settings.backendUrl]);

  const updateSettings = (patch: Partial<UserSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(next).catch(() => undefined);
  };

  const appendMessage = (convId: string, msg: Message) => {
    setConversations((prev) => {
      const next = prev.map((c) => {
        if (c.id !== convId) return c;
        const updatedMsgs = [...c.messages, msg];
        const title = c.messages.length === 0 && msg.role === 'user' ? msg.content.slice(0, 34) : c.title;
        return { ...c, title, updatedAt: new Date().toISOString(), messages: updatedMsgs };
      });
      saveConversations(next).catch(() => undefined);
      return next;
    });
  };

  const playAssistantSpeech = async (text: string, lang: Message['language']) => {
    setOrbState('speaking');
    const tts = await orionApi.synthesizeSpeech(settings, text, lang);
    await voiceController.playAudioUrl(tts.audioUrl, () => setOrbState('idle'));
  };

  const handleSendText = async (text: string, speakReply = settings.autoSpeak) => {
    if (!activeConv) return;
    const userMsg: Message = {
      id: `m_${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
      language: settings.language,
      rtl: /[\u0600-\u06FF]/.test(text),
    };
    appendMessage(activeConv.id, userMsg);
    setOrbState('thinking');
    setStatusMessage(undefined);

    try {
      const historyPayload = [...activeConv.messages, userMsg].slice(-20).map((m) => ({ role: m.role, content: m.content }));
      const res = await orionApi.sendChat(settings, historyPayload);
      const aiMsg: Message = {
        id: `m_${Date.now() + 1}`,
        role: 'assistant',
        content: res.reply,
        timestamp: new Date().toISOString(),
        language: res.language,
        rtl: res.rtl,
        model: res.model,
      };
      appendMessage(activeConv.id, aiMsg);
      if (speakReply) {
        await playAssistantSpeech(res.reply, res.language);
      } else {
        setOrbState('idle');
      }
      refreshStatus(settings);
    } catch (e) {
      setOrbState('error');
      const message = e instanceof Error ? e.message : strings.error;
      setStatusMessage(message);
      appendMessage(activeConv.id, {
        id: `e_${Date.now()}`,
        role: 'assistant',
        content: message,
        timestamp: new Date().toISOString(),
        language: 'en',
        rtl: false,
        error: true,
      });
    }
  };

  const handleOrbPress = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    if (orbState === 'speaking') {
      await voiceController.stopPlayback();
      setOrbState('idle');
      return;
    }
    if (orbState === 'listening') {
      setOrbState('thinking');
      try {
        const dataUri = await voiceController.stopRecordingAsDataUri();
        if (!dataUri) {
          setOrbState('idle');
          return;
        }
        const stt = await orionApi.transcribeAudio(settings, dataUri);
        if (!stt.text.trim()) {
          setOrbState('idle');
          return;
        }
        await handleSendText(stt.text, true);
      } catch (e) {
        setOrbState('error');
        setStatusMessage(e instanceof Error ? e.message : strings.error);
      }
      return;
    }
    try {
      setStatusMessage(undefined);
      await voiceController.startRecording((lvl) => setAudioLevel(lvl));
      setOrbState('listening');
    } catch (e) {
      setOrbState('error');
      setStatusMessage(e instanceof Error && e.message === 'MIC_PERMISSION_DENIED' ? strings.micPermissionDenied : strings.error);
    }
  };

  const handleNewChat = () => {
    const conv = makeConversation();
    setConversations((prev) => {
      const next = [conv, ...prev];
      saveConversations(next).catch(() => undefined);
      return next;
    });
    setActiveId(conv.id);
    setScreen('chat');
  };

  const navItems: Array<{ id: ScreenName; icon: keyof typeof Ionicons.glyphMap; label: string }> = [
    { id: 'home', icon: 'radio-button-on', label: strings.home },
    { id: 'chat', icon: 'chatbubble-ellipses-outline', label: strings.chat },
    { id: 'history', icon: 'time-outline', label: strings.history },
    { id: 'settings', icon: 'settings-outline', label: strings.settings },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View style={styles.body}>
        {screen === 'home' && (
          <HomeScreen
            palette={palette}
            strings={strings}
            settings={settings}
            orbState={orbState}
            audioLevel={audioLevel}
            lastMessage={activeConv?.messages[activeConv.messages.length - 1]}
            statusMessage={statusMessage}
            health={health}
            onOrbPress={handleOrbPress}
            onOpenChat={() => setScreen('chat')}
            onOpenHistory={() => setScreen('history')}
            onOpenSettings={() => setScreen('settings')}
          />
        )}
        {screen === 'chat' && (
          <ChatScreen
            palette={palette}
            strings={strings}
            messages={activeConv?.messages || []}
            orbState={orbState}
            rtlUi={isRtl(settings.language)}
            onSendText={(t) => handleSendText(t)}
            onVoicePress={handleOrbPress}
            onPlayMessage={(m) => playAssistantSpeech(m.content, m.language).catch(() => setOrbState('error'))}
            onRegenerate={() => {
              const lastUser = [...(activeConv?.messages || [])].reverse().find((m) => m.role === 'user');
              if (lastUser) handleSendText(lastUser.content);
            }}
            onNewChat={handleNewChat}
          />
        )}
        {screen === 'history' && (
          <HistoryScreen
            palette={palette}
            strings={strings}
            conversations={conversations}
            activeId={activeId}
            onSelect={(id) => { setActiveId(id); setScreen('chat'); }}
            onNewChat={handleNewChat}
            onRename={(id, title) => {
              setConversations((prev) => {
                const next = prev.map((c) => (c.id === id ? { ...c, title } : c));
                saveConversations(next).catch(() => undefined);
                return next;
              });
            }}
            onDelete={(id) => {
              setConversations((prev) => {
                const filtered = prev.filter((c) => c.id !== id);
                const next = filtered.length > 0 ? filtered : [makeConversation()];
                if (activeId === id) setActiveId(next[0].id);
                saveConversations(next).catch(() => undefined);
                return next;
              });
            }}
          />
        )}
        {screen === 'settings' && (
          <SettingsScreen
            palette={palette}
            strings={strings}
            settings={settings}
            health={health}
            usage={usage}
            onChange={updateSettings}
            onRefreshStatus={() => refreshStatus(settings)}
            onClearAll={async () => {
              await clearAllLocalData();
              const fresh = makeConversation();
              setSettings(DEFAULT_SETTINGS);
              setConversations([fresh]);
              setActiveId(fresh.id);
            }}
          />
        )}
      </View>

      <View style={[styles.nav, { backgroundColor: palette.surface, borderTopColor: palette.border }]}>
        {navItems.map((item) => {
          const active = screen === item.id;
          return (
            <Pressable key={item.id} onPress={() => setScreen(item.id)} style={styles.navItem}>
              <Ionicons name={item.icon} size={21} color={active ? palette.accent : palette.textMuted} />
              <Text style={[styles.navLabel, { color: active ? palette.accent : palette.textMuted }]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  body: { flex: 1 },
  nav: { flexDirection: 'row', borderTopWidth: 1, paddingVertical: 8, paddingBottom: 10 },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  navLabel: { fontSize: 11, fontWeight: '600' },
});
