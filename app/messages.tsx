import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

const DUMMY_MATCHES = [
  { id: '1', name: 'Sarah', lastMessage: 'Hey!! How are you?', time: '2m', unread: 2 },
  { id: '2', name: 'Emma', lastMessage: 'That sounds amazing!!', time: '15m', unread: 0 },
  { id: '3', name: 'Grace', lastMessage: 'Would love to meet up!!', time: '1h', unread: 1 },
  { id: '4', name: 'Lisa', lastMessage: 'Haha yes exactly!!', time: '2h', unread: 0 },
  { id: '5', name: 'Amara', lastMessage: 'See you soon!! 😊', time: '1d', unread: 0 },
];

export default function Messages() {
  const [activeChat, setActiveChat] = useState<any>(null);
  const [message, setMessage] = useState('');
  const [chats, setChats] = useState<{ [key: string]: any[] }>({
    '1': [
      { id: '1', text: 'Hey!! How are you?', from: 'them', time: '2m' },
    ],
    '2': [
      { id: '1', text: 'That sounds amazing!!', from: 'them', time: '15m' },
    ],
    '3': [
      { id: '1', text: 'Would love to meet up!!', from: 'them', time: '1h' },
    ],
  });
  const router = useRouter();

  const sendMessage = () => {
    if (!message.trim() || !activeChat) return;
    const newMsg = {
      id: Date.now().toString(),
      text: message,
      from: 'me',
      time: 'now',
    };
    setChats(prev => ({
      ...prev,
      [activeChat.id]: [...(prev[activeChat.id] || []), newMsg],
    }));
    setMessage('');
  };

  if (activeChat) {
    return (
      <View style={styles.container}>
        <View style={styles.chatHeader}>
          <TouchableOpacity onPress={() => setActiveChat(null)}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <View style={styles.chatAvatar}>
            <Text style={styles.chatAvatarText}>
              {activeChat.name[0]}
            </Text>
          </View>
          <Text style={styles.chatName}>{activeChat.name}</Text>
        </View>

        <ScrollView style={styles.chatMessages}>
          {(chats[activeChat.id] || []).map(msg => (
            <View key={msg.id} style={[
              styles.messageBubble,
              msg.from === 'me' ? styles.myMessage : styles.theirMessage
            ]}>
              <Text style={[
                styles.messageText,
                msg.from === 'me' && styles.myMessageText
              ]}>
                {msg.text}
              </Text>
              <Text style={styles.messageTime}>{msg.time}</Text>
            </View>
          ))}
        </ScrollView>

        <View style={styles.inputRow}>
          <TextInput
            style={styles.messageInput}
            placeholder="Type a message..."
            value={message}
            onChangeText={setMessage}
          />
          <TouchableOpacity
            style={styles.sendBtn}
            onPress={sendMessage}>
            <Text style={styles.sendBtnText}>Send</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/home' as any)}>
          <Text style={styles.backText}>← Home</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>💬 Messages</Text>
        <View style={{ width: 60 }} />
      </View>

      <Text style={styles.sectionTitle}>Your Matches</Text>

      <ScrollView showsVerticalScrollIndicator={false}>
        {DUMMY_MATCHES.map(match => (
          <TouchableOpacity
            key={match.id}
            style={styles.matchCard}
            onPress={() => setActiveChat(match)}>

            <View style={styles.matchAvatar}>
              <Text style={styles.matchAvatarText}>
                {match.name[0]}
              </Text>
            </View>

            <View style={styles.matchInfo}>
              <Text style={styles.matchName}>{match.name}</Text>
              <Text style={styles.matchLastMsg}>{match.lastMessage}</Text>
            </View>

            <View style={styles.matchMeta}>
              <Text style={styles.matchTime}>{match.time}</Text>
              {match.unread > 0 && (
                <View style={styles.unreadBadge}>
                  <Text style={styles.unreadText}>{match.unread}</Text>
                </View>
              )}
            </View>

          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
    paddingTop: 60,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  backText: {
    fontSize: 16,
    color: '#FF4458',
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginBottom: 16,
  },
  matchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#f9f9f9',
    marginBottom: 12,
  },
  matchAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FF4458',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  matchAvatarText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  matchInfo: {
    flex: 1,
  },
  matchName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
  },
  matchLastMsg: {
    fontSize: 14,
    color: '#666',
  },
  matchMeta: {
    alignItems: 'flex-end',
    gap: 6,
  },
  matchTime: {
    fontSize: 12,
    color: '#999',
  },
  unreadBadge: {
    backgroundColor: '#FF4458',
    borderRadius: 10,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 12,
  },
  chatAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FF4458',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatAvatarText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  chatName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
  },
  chatMessages: {
    flex: 1,
    marginBottom: 16,
  },
  messageBubble: {
    maxWidth: '75%',
    padding: 12,
    borderRadius: 16,
    marginBottom: 12,
  },
  myMessage: {
    backgroundColor: '#FF4458',
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  theirMessage: {
    backgroundColor: '#f0f0f0',
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 15,
    color: '#333',
  },
  myMessageText: {
    color: '#fff',
  },
  messageTime: {
    fontSize: 11,
    color: '#999',
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  messageInput: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 24,
    paddingHorizontal: 16,
    fontSize: 15,
    backgroundColor: '#f9f9f9',
  },
  sendBtn: {
    backgroundColor: '#FF4458',
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  sendBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
});