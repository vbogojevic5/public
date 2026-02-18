import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  ActivityIndicator,
  Keyboard,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import api from '../services/api';
import { getSocket } from '../services/socket';
import { spacing, typography, borderRadius, type ColorPalette } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { XIcon } from '../components/Icons';
import { formatDateTime } from '../utils/date';

interface Message {
  id: string;
  userId: string;
  adminId?: string | null;
  messageText: string;
  isFromAdmin: boolean;
  createdAt: string;
}

export default function SupportChatScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const styles = useMemo(() => StyleSheet.create(createSupportChatStyles(colors)), [colors]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => setKeyboardHeight(e.endCoordinates.height)
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setKeyboardHeight(0)
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const loadMessages = async () => {
    try {
      const response = await api.get('/messages');
      setMessages(response.data.data || []);
    } catch (error) {
      console.error('Failed to load messages:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadMessages();
  }, []);

  
  useEffect(() => {
    let mounted = true;
    let s: Awaited<ReturnType<typeof getSocket>> = null;

    const setupSocket = async () => {
      s = await getSocket();
      if (!s || !mounted) return;
      s.on('message:new', (message: Message) => {
        if (!mounted) return;
        if (message.isFromAdmin) {
          setMessages((prev) => {
            if (prev.some((m) => m.id === message.id)) return prev;
            return [...prev, message];
          });
        }
      });
    };
    setupSocket();

    return () => {
      mounted = false;
      s?.off('message:new');
    };
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      flatListRef.current?.scrollToEnd({ animated: true });
    }
  }, [messages]);

  const handleSend = async () => {
    const text = messageText.trim();
    if (!text || sending) return;

    setSending(true);
    setMessageText('');
    try {
      const response = await api.post('/messages', { messageText: text });
      setMessages((prev) => [...prev, response.data.data]);
    } catch (error: any) {
      console.error('Failed to send message:', error);
      setMessageText(text);
      alert(error.response?.data?.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isUser = !item.isFromAdmin;
    return (
      <View
        style={[
          styles.messageBubble,
          isUser ? styles.messageBubbleUser : styles.messageBubbleSupport,
        ]}
      >
        <Text style={isUser ? styles.messageTextUser : styles.messageTextSupport}>
          {item.messageText}
        </Text>
        <Text style={isUser ? styles.messageTimeUser : styles.messageTimeSupport}>
          {formatDateTime(item.createdAt)}
        </Text>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeButton} onPress={() => navigation.goBack()}>
            <XIcon size={24} color={colors.surface} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Support</Text>
          <View style={styles.closeButton} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading messages...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Contact Support</Text>
        <TouchableOpacity style={styles.closeButton} onPress={() => navigation.goBack()}>
          <XIcon size={24} color={colors.surface} />
        </TouchableOpacity>
      </View>

      <View style={[styles.chatContainer, { paddingBottom: keyboardHeight }]}>
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={styles.messagesList}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No messages yet.</Text>
              <Text style={styles.emptySubtext}>Send a message and we'll get back to you.</Text>
            </View>
          }
          onRefresh={loadMessages}
          refreshing={refreshing}
        />

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={messageText}
            onChangeText={setMessageText}
            placeholder="Type your message..."
            placeholderTextColor={colors.textLight}
            multiline
            maxLength={1000}
            editable={!sending}
          />
          <TouchableOpacity
            style={[styles.sendButton, (!messageText.trim() || sending) && styles.sendButtonDisabled]}
            onPress={handleSend}
            disabled={!messageText.trim() || sending}
          >
            {sending ? (
              <ActivityIndicator size="small" color={colors.surface} />
            ) : (
              <Text style={styles.sendButtonText}>Send</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

function createSupportChatStyles(c: ColorPalette) {
  return {
    container: { flex: 1, backgroundColor: c.background },
    header: {
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      alignItems: 'center' as const,
      padding: spacing.lg,
      backgroundColor: c.primary,
    },
    headerTitle: {
      fontSize: typography.sizes.xl,
      fontWeight: '600' as const,
      color: c.surface,
    },
    closeButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: 'rgba(255,255,255,0.2)',
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
    },
    loadingText: {
      marginTop: spacing.md,
      fontSize: typography.sizes.md,
      color: c.textLight,
    },
    chatContainer: { flex: 1 },
    messagesList: { padding: spacing.lg, paddingBottom: spacing.md },
    messageBubble: {
      maxWidth: '85%',
      padding: spacing.md,
      borderRadius: borderRadius.lg,
      marginBottom: spacing.sm,
    },
    messageBubbleUser: {
      alignSelf: 'flex-end' as const,
      backgroundColor: c.primary,
    },
    messageBubbleSupport: {
      alignSelf: 'flex-start' as const,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
    },
    messageTextUser: {
      fontSize: typography.sizes.md,
      color: c.surface,
    },
    messageTextSupport: {
      fontSize: typography.sizes.md,
      color: c.textDark,
    },
    messageTimeUser: {
      fontSize: typography.sizes.xs,
      marginTop: spacing.xs,
      color: 'rgba(255,255,255,0.8)',
    },
    messageTimeSupport: {
      fontSize: typography.sizes.xs,
      marginTop: spacing.xs,
      color: c.textLight,
    },
    emptyContainer: {
      paddingVertical: spacing.xl,
      alignItems: 'center' as const,
    },
    emptyText: { fontSize: typography.sizes.md, color: c.textLight },
    emptySubtext: {
      fontSize: typography.sizes.sm,
      color: c.textLight,
      marginTop: spacing.xs,
    },
    inputRow: {
      flexDirection: 'row' as const,
      alignItems: 'flex-end' as const,
      padding: spacing.md,
      paddingBottom: spacing.lg,
      borderTopWidth: 1,
      borderTopColor: c.border,
      backgroundColor: c.surface,
    },
    input: {
      flex: 1,
      minHeight: 44,
      maxHeight: 120,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: borderRadius.md,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.background,
      fontSize: typography.sizes.md,
      color: c.textDark,
      marginRight: spacing.sm,
    },
    sendButton: {
      backgroundColor: c.primary,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      borderRadius: borderRadius.md,
      justifyContent: 'center' as const,
      minHeight: 44,
    },
    sendButtonDisabled: { opacity: 0.5 },
    sendButtonText: {
      color: c.surface,
      fontWeight: '600' as const,
      fontSize: typography.sizes.md,
    },
  };
}
