import { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Markdown from 'react-native-markdown-display';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CHAT_CONFIG, QUICK_QUESTIONS } from '../../config/chat';
import {
  sendChatMessage,
  buildMessages,
  saveMessages,
  loadMessages,
  clearMessages,
} from '../../services/chat';
import { ChatMessage } from '../../types';

const ACCENT = '#10B981';
const MAX_HISTORY = CHAT_CONFIG.maxHistory;

let msgId = 0;
function nextId() {
  return `msg_${Date.now()}_${++msgId}`;
}

function WelcomeMessage() {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }).start();
  }, []);
  return (
    <Animated.View style={[styles.welcomeWrap, { opacity: fadeAnim }]}>
      <View style={styles.welcomeIcon}>
        <Ionicons name="chatbubble-ellipses" size={28} color={ACCENT} />
      </View>
      <Text style={styles.welcomeTitle}>Welcome! I'm your AI Tourist Assistant.</Text>
      <Text style={styles.welcomeSub}>
        I can help you with trek recommendations, weather, routes, safety tips, emergency contacts,
        transport, permits, and more.
      </Text>
      <Text style={styles.welcomeHint}>Ask me anything about traveling in Nepal.</Text>
    </Animated.View>
  );
}

function TypingIndicator() {
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const bounce = (dot: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(dot, { toValue: -6, duration: 300, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0, duration: 300, useNativeDriver: true }),
        ]),
      ).start();
    bounce(dot1, 0);
    bounce(dot2, 200);
    bounce(dot3, 400);
  }, []);
  return (
    <View style={styles.typingRow}>
      <View style={styles.typingBubble}>
        {[dot1, dot2, dot3].map((d, i) => (
          <Animated.View key={i} style={[styles.typingDot, { transform: [{ translateY: d }] }]} />
        ))}
      </View>
    </View>
  );
}

function AssistantMessage({ content }: { content: string }) {
  return (
    <View style={styles.assistantRow}>
      <View style={styles.assistantAvatar}>
        <Ionicons name="shield-checkmark" size={14} color="#fff" />
      </View>
      <View style={styles.assistantBubble}>
        <Markdown style={mdStyles}>{content}</Markdown>
      </View>
    </View>
  );
}

function UserMessage({ content }: { content: string }) {
  return (
    <View style={styles.userRow}>
      <View style={styles.userBubble}>
        <Text style={styles.userText}>{content}</Text>
      </View>
    </View>
  );
}

export default function AiAssistantScreen() {
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    loadMessages().then((saved) => {
      if (saved.length > 0) setMessages(saved);
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (loaded) saveMessages(messages.slice(-MAX_HISTORY));
  }, [messages, loaded]);

  useEffect(() => {
    if (messages.length > 0 || loaded) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [messages, loaded]);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || loading) return;
      const userMsg: ChatMessage = {
        id: nextId(),
        role: 'user',
        content: trimmed,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput('');
      setLoading(true);
      try {
        const newHistory = [...messages, userMsg];
        const msgs = buildMessages(trimmed, newHistory);
        const reply = await sendChatMessage(msgs);
        const aiMsg: ChatMessage = {
          id: nextId(),
          role: 'assistant',
          content: reply,
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, aiMsg]);
      } catch (err: any) {
        const errMsg = err?.message || '';
        let friendly = 'AI service is temporarily unavailable. Please try again.';
        if (
          errMsg.includes('timeout') ||
          errMsg.includes('TIMEOUT') ||
          errMsg.includes('exceeded')
        ) {
          friendly = 'Request timed out. Please check your connection and try again.';
        } else if (
          errMsg.includes('429') ||
          errMsg.includes('rate limit') ||
          errMsg.includes('Too Many')
        ) {
          friendly = 'Rate limit reached. Please wait a moment and try again.';
        } else if (
          errMsg.includes('401') ||
          errMsg.includes('unauthorized') ||
          errMsg.includes('API key')
        ) {
          friendly = 'AI service configuration issue. Please contact support.';
        } else if (
          errMsg.includes('Network') ||
          errMsg.includes('network') ||
          errMsg.includes('ENOTFOUND')
        ) {
          friendly = 'Unable to connect. Please check your internet connection.';
        }
        const errReply: ChatMessage = {
          id: nextId(),
          role: 'assistant',
          content: `⚠️ ${friendly}`,
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, errReply]);
      } finally {
        setLoading(false);
      }
    },
    [messages, loading],
  );

  const handleClear = () => {
    setMessages([]);
    clearMessages();
  };

  const handleQuickQuestion = (question: string) => {
    sendMessage(question);
  };

  const renderItem = ({ item }: { item: ChatMessage }) => {
    if (item.role === 'user') return <UserMessage content={item.content} />;
    return <AssistantMessage content={item.content} />;
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.headerDot} />
            <Text style={styles.headerTitle}>AI Assistant</Text>
          </View>
          {messages.length > 0 && (
            <TouchableOpacity onPress={handleClear} style={styles.clearBtn}>
              <Ionicons name="trash-outline" size={18} color="#EF4444" />
            </TouchableOpacity>
          )}
        </View>

        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={messages.length === 0 && loaded ? <WelcomeMessage /> : null}
          ListFooterComponent={loading ? <TypingIndicator /> : null}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        />

        <View style={styles.quickRow}>
          {QUICK_QUESTIONS.slice(0, 5).map((q) => (
            <TouchableOpacity
              key={q.label}
              style={styles.chip}
              onPress={() => handleQuickQuestion(q.question)}
              disabled={loading}
            >
              <Text style={styles.chipText}>{q.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.inputWrap}>
          <TextInput
            style={styles.input}
            placeholder="Ask about Nepal tourism..."
            placeholderTextColor="#9CA3AF"
            value={input}
            onChangeText={setInput}
            multiline
            maxLength={1000}
            onFocus={() => setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 300)}
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnDisabled]}
            onPress={() => sendMessage(input)}
            disabled={!input.trim() || loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons name="send" size={18} color="#fff" />
            )}
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: '#F6F6F6' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: ACCENT },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  clearBtn: { padding: 6, borderRadius: 8, backgroundColor: '#FEF2F2' },
  listContent: { paddingHorizontal: 14, paddingBottom: 8 },
  welcomeWrap: { alignItems: 'center', paddingVertical: 28, paddingHorizontal: 20 },
  welcomeIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  welcomeTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 8,
  },
  welcomeSub: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 6,
  },
  welcomeHint: { fontSize: 12, color: '#10B981', fontWeight: '600', textAlign: 'center' },
  assistantRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    marginRight: 40,
  },
  assistantAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    marginTop: 2,
  },
  assistantBubble: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderTopLeftRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#E8E8E8',
  },
  userRow: { alignItems: 'flex-end', marginBottom: 12, marginLeft: 40 },
  userBubble: {
    backgroundColor: ACCENT,
    borderRadius: 16,
    borderTopRightRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    maxWidth: '100%',
  },
  userText: { color: '#FFFFFF', fontSize: 15, lineHeight: 21 },
  typingRow: { marginBottom: 12, marginRight: 40 },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderTopLeftRadius: 4,
    paddingHorizontal: 16,
    paddingVertical: 14,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#E8E8E8',
  },
  typingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#D1D5DB',
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 14,
    paddingVertical: 6,
    gap: 6,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E8E8',
  },
  chipText: { fontSize: 12, fontWeight: '600', color: '#374151' },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 8,
    paddingBottom: 12,
    backgroundColor: '#F6F6F6',
    borderTopWidth: 1,
    borderTopColor: '#E8E8E8',
  },
  input: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E8E8E8',
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    maxHeight: 100,
    color: '#0F172A',
    marginRight: 8,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { opacity: 0.5 },
});

const mdStyles: Record<string, any> = StyleSheet.create({
  body: { color: '#1F2937', fontSize: 15, lineHeight: 22 },
  heading1: { fontSize: 20, fontWeight: '700', color: '#0F172A', marginBottom: 6, marginTop: 4 },
  heading2: { fontSize: 17, fontWeight: '700', color: '#0F172A', marginBottom: 4, marginTop: 4 },
  heading3: { fontSize: 15, fontWeight: '600', color: '#0F172A', marginBottom: 4 },
  bullet_list: { marginBottom: 4 },
  ordered_list: { marginBottom: 4 },
  list_item: { marginBottom: 2, flexDirection: 'row' as any },
  bullet_list_icon: { fontWeight: '700', marginRight: 6 },
  code_inline: {
    backgroundColor: '#F3F4F6',
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontSize: 13,
    color: '#EF4444',
  },
  fence: {
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 10,
    marginBottom: 6,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontSize: 12,
  },
  link: { color: ACCENT, textDecorationLine: 'underline' as any },
  strong: { fontWeight: '700' },
  em: { fontStyle: 'italic' },
  paragraph: { marginBottom: 6, marginTop: 0 },
});
