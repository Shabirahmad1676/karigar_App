// app/chat/[jobId].tsx

import React, { useState, useRef } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  StyleSheet, ActivityIndicator, KeyboardAvoidingView,
  Platform
} from 'react-native';
import { useChat } from '../../../hooks/useChat';
import { Message } from '../../../features/services/chatService';
import Ionicon from '@react-native-vector-icons/ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
export default function ChatScreen() {
  const params = useLocalSearchParams<{
    jobId: string;
    currentUserId: string;
    token: string;
    jobTitle: string;
  }>();

  const router = useRouter();
  const jobId = Number(params.jobId);
  const currentUserId = Number(params.currentUserId);
  const token = params.token || '';
  const jobTitle = params.jobTitle || 'Job Chat';
  
  const [inputMessage, setInputMessage] = useState('');
  const flatListRef = useRef<FlatList>(null);

  const { messages, loading, error, dispatchMessage } = useChat(
    jobId,
    currentUserId,
    token
  );

  const handleSend = () => {
    if (!inputMessage.trim()) return;
    dispatchMessage(inputMessage);
    setInputMessage('');
  };

  const renderMessageItem = ({ item }: { item: Message }) => {
    const isMyMessage = Number(item.senderId) === Number(currentUserId);
    return (
      <View style={[styles.messageBubble, isMyMessage ? styles.myMessage : styles.otherMessage]}>
        <Text style={[styles.messageText, isMyMessage ? styles.myText : styles.otherText]}>
          {item.text}
        </Text>
        <Text style={[styles.timestamp, isMyMessage ? { color: '#BFDBFE' } : { color: '#94A3B8' }]}>
          {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#1e3a8a" />
        <Text style={styles.loadingText}>Connecting to secure job chat...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 12 }}>
          <Ionicon name="arrow-back" size={24} color="#1e3a8a" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>{jobTitle}</Text>
          <Text style={styles.headerSubtitle}>Ticket #{jobId}</Text>
        </View>
      </View>

      {/* ✅ KEYBOARD AVOIDING VIEW FIXED WITH VERTICAL OFFSET */}
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderMessageItem}
          contentContainerStyle={styles.messageList}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          onLayout={() => flatListRef.current?.scrollToEnd({ animated: true })}
        />

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.textInput}
            placeholder="Type your message..."
            placeholderTextColor="#9ca3af"
            value={inputMessage}
            onChangeText={setInputMessage}
            multiline
          />
          <TouchableOpacity style={styles.sendButton} onPress={handleSend}>
            <Ionicon name="send" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f8fafc' },
  container: { flex: 1 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 10, color: '#4b5563', fontSize: 14 },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: 16, 
    backgroundColor: '#ffffff', 
    borderBottomWidth: 1, 
    borderBottomColor: '#e2e8f0' 
  },
  headerTitle: { fontSize: 16, fontWeight: '700', color: '#1e3a8a' },
  headerSubtitle: { fontSize: 12, color: '#64748b', marginTop: 2 },
  messageList: { padding: 16, paddingBottom: 24 },
  messageBubble: { maxWidth: '80%', padding: 12, borderRadius: 16, marginBottom: 10 },
  myMessage: { alignSelf: 'flex-end', backgroundColor: '#1e3a8a', borderBottomRightRadius: 2 },
  otherMessage: { alignSelf: 'flex-start', backgroundColor: '#e2e8f0', borderBottomLeftRadius: 2 },
  messageText: { fontSize: 14, lineHeight: 20 },
  myText: { color: '#ffffff' },
  otherText: { color: '#1f2937' },
  timestamp: { fontSize: 10, alignSelf: 'flex-end', marginTop: 4 },
  inputContainer: { 
    flexDirection: 'row', 
    padding: 12, 
    backgroundColor: '#ffffff', 
    borderTopWidth: 1, 
    borderTopColor: '#e2e8f0', 
    alignItems: 'center',
    gap: 8
  },
  textInput: { 
    flex: 1, 
    backgroundColor: '#f1f5f9', 
    borderRadius: 20, 
    paddingHorizontal: 16, 
    paddingVertical: 10, 
    maxHeight: 100, 
    fontSize: 14, 
    color: '#1f2937' 
  },
  sendButton: { 
    width: 42, 
    height: 42, 
    backgroundColor: '#1e3a8a', 
    borderRadius: 21, 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
});