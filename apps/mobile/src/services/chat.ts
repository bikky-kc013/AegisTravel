import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CHAT_CONFIG, SYSTEM_PROMPT } from '../config/chat';
import type { ChatMessage } from '../types';

const STORAGE_KEY = '@tourist_safety_chat';

const api = axios.create({
  baseURL: CHAT_CONFIG.apiUrl,
  timeout: CHAT_CONFIG.timeout,
  headers: {
    'Content-Type': 'application/json',
    'HTTP-Referer': 'https://tourist-safety.app',
    'X-Title': 'Tourist Safety Assistant',
  },
});

api.interceptors.request.use((config) => {
  const key = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;
  if (key) {
    config.headers.Authorization = `Bearer ${key}`;
  }
  return config;
});

export function buildMessages(input: string, history: ChatMessage[]) {
  const recent = history.slice(-CHAT_CONFIG.maxHistory);
  return [
    { role: 'system', content: SYSTEM_PROMPT },
    ...recent.map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: input },
  ];
}

export async function sendChatMessage(messages: { role: string; content: string }[]) {
  const key = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;
  if (!key) {
    throw new Error('API key not configured');
  }
  const res = await api.post('', {
    model: CHAT_CONFIG.model,
    messages,
    max_tokens: CHAT_CONFIG.maxTokens,
    temperature: CHAT_CONFIG.temperature,
  });
  const choice = res.data?.choices?.[0];
  if (!choice?.message?.content) {
    throw new Error('Empty response from AI');
  }
  return choice.message.content as string;
}

export async function saveMessages(messages: ChatMessage[]) {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  } catch {}
}

export async function loadMessages(): Promise<ChatMessage[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
}

export async function clearMessages() {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {}
}
