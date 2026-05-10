import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { auth } from '../firebaseConfig';

const DATING_MATCHES = [
  { id: '1', name: 'Sarah', lastMessage: 'Hey!! How are you? 😊', time: '2m', unread: 2, online: true },
  { id: '2', name: 'Emma', lastMessage: 'That sounds amazing!!', time: '15m', unread: 0, online: false },
  { id: '3', name: 'Grace', lastMessage: 'Would love to meet up!!', time: '1h', unread: 1, online: true },
  { id: '4', name: 'Lisa', lastMessage: 'Haha yes exactly!!', time: '2h', unread: 0, online: false },
  { id: '5', name: 'Amara', lastMessage: 'See you soon!! 😊', time: '1d', unread: 0, online: false },
];

const SOCIAL_CHATS = [
  { id: '1', name: 'David Kimani', lastMessage: 'Bro that post was 🔥', time: '5m', unread: 3, online: true },
  { id: '2', name: 'Brian Otieno', lastMessage: 'Let\'s link up this weekend!!', time: '30m', unread: 0, online: true },
  { id: '3', name: 'Kemi Adeyemi', lastMessage: 'Did you see the game??', time: '2h', unread: 1, online: false },
];

const VIBE_REACTIONS = ['🔥', '💫', '😍', '💪', '🎯', '🌟', '😂', '❤️'];

const INITIAL_CHATS: { [key: string]: any[] } = {
  '1': [
    { id: '1', text: 'Hey!! How are you? 😊', from: 'them', time: '10:30', read: true, type: 'text' },
    { id: '2', text: 'I\'m doing great!! How about you?', from: 'me', time: '10:32', read: true, type: 'text' },
    { id: '3', text: 'Amazing!! I really liked your profile 💘', from: 'them', time: '10:33', read: false, type: 'text' },
  ],
  '2': [
    { id: '1', text: 'Bro that post was 🔥', from: 'them', time: '9:00', read: true, type: 'text' },
  ],
};

export default function Messages() {
  const [activeTab, setActiveTab] = useState<'dating' | 'social'>('dating');
  const [activeChat, setActiveChat] = useState<any>(null);
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [chats, setChats] = useState(INITIAL_CHATS);
  const [showVibeCheck, setShowVibeCheck] = useState(false);
  const router = useRouter();
  const user = auth.currentUser;

  const currentList = activeTab === 'dating' ? DATING_MATCHES : SOCIAL_CHATS;

  const sendMessage = (type = 'text', content?: string) => {
    const text = content || message;
    if (!text.trim() || !activeChat) return;
    const newMsg = {
      id: Date.now().toString(),
      text,
      from: 'me',
      time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      read: false,
      type,
    };
    setChats(prev => ({
      ...prev,
      [activeChat.id]: [...(prev[activeChat.id] || []), newMsg],
    }));
    setMessage('');
    setShowVibeCheck(false);

    // Simulate typing response
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      const reply = {
        id: (Date.now() + 1).toString(),
        text: '😊 Thanks for the message!!',
        from: 'them',
        time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        read: false,
        type: 'text',
      };
      setChats(prev => ({
        ...prev,
        [activeChat.id]: [...(prev[activeChat.id] || []), reply],
      }));
    }, 2000);
  };

  const sendVoiceNote = () => {
    Alert.alert(
      '🎤 Voice Note',
      'Hold to record voice note — coming in next update!!',
      [{ text: 'OK' }]
    );
  };

  if (activeChat) {
    const chatMessages = chats[activeChat.id] || [];

    return (
      <View style={styles.container}>

        {/* Chat Header */}
        <View style={styles.chatHeader}>
          <TouchableOpacity onPress={() => setActiveChat(null)}>
            <Text style={styles.backText}>←</Text>
          </TouchableOpacity>
          <View style={styles.chatHeaderInfo}>
            <View style={styles.chatAvatar}>
              <Text style={styles.chatAvatarText}>{activeChat.name[0]}</Text>
              {activeChat.online && <View style={styles.onlineDot} />}
            </View>
            <View>
              <Text style={styles.chatName}>{activeChat.name}</Text>
              <Text style={styles.chatStatus}>
                {isTyping ? '✏️ typing...' : activeChat.online ? '🟢 Online' : '⚫ Offline'}
              </Text>
            </View>
          </View>
          <View style={styles.chatHeaderActions}>
            <TouchableOpacity
              style={styles.chatActionBtn}
              onPress={() => Alert.alert('📞 Voice Call', 'Calls coming soon!!')}>
              <Text style={styles.chatActionIcon}>📞</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.chatActionBtn}
              onPress={() => Alert.alert('📹 Video Call', 'Video calls coming soon!!')}>
              <Text style={styles.chatActionIcon}>📹</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Messages */}
        <ScrollView
          style={styles.chatMessages}
          contentContainerStyle={{ padding: 16 }}>

          {chatMessages.map(msg => (
            <View key={msg.id}>
              <View style={[
                styles.messageBubble,
                msg.from === 'me' ? styles.myMessage : styles.theirMessage
              ]}>
                {msg.type === 'vibe' ? (
                  <Text style={styles.vibeMessageText}>{msg.text}</Text>
                ) : (
                  <Text style={[
                    styles.messageText,
                    msg.from === 'me' && styles.myMessageText
                  ]}>
                    {msg.text}
                  </Text>
                )}
                <View style={styles.messageFooter}>
                  <Text style={[styles.messageTime,
                    msg.from === 'me' && styles.myMessageTime]}>
                    {msg.time}
                  </Text>
                  {msg.from === 'me' && (
                    <Text style={styles.readReceipt}>
                      {msg.read ? '✓✓' : '✓'}
                    </Text>
                  )}
                </View>
              </View>
            </View>
          ))}

          {isTyping && (
            <View style={[styles.messageBubble, styles.theirMessage]}>
              <Text style={styles.typingIndicator}>● ● ●</Text>
            </View>
          )}

        </ScrollView>

        {/* Vibe Check Panel */}
        {showVibeCheck && (
          <View style={styles.vibeCheckPanel}>
            <Text style={styles.vibeCheckTitle}>✨ Send a Vibe</Text>
            <View style={styles.vibeCheckRow}>
              {VIBE_REACTIONS.map(vibe => (
                <TouchableOpacity
                  key={vibe}
                  style={styles.vibeCheckBtn}
                  onPress={() => sendMessage('vibe', `Sent a vibe: ${vibe}`)}>
                  <Text style={styles.vibeCheckEmoji}>{vibe}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Input Row */}
        <View style={styles.inputRow}>
          <TouchableOpacity
            style={styles.vibeBtn}
            onPress={() => setShowVibeCheck(!showVibeCheck)}>
            <Text style={styles.vibeBtnText}>✨</Text>
          </TouchableOpacity>

          <TextInput
            style={styles.messageInput}
            placeholder="Type a message..."
            placeholderTextColor="#999"
            value={message}
            onChangeText={setMessage}
            multiline
          />

          <TouchableOpacity
            style={styles.voiceBtn}
            onPress={sendVoiceNote}>
            <Text style={styles.voiceBtnText}>🎤</Text>
          </TouchableOpacity>

          {message.trim() ? (
            <TouchableOpacity
              style={styles.sendBtn}
              onPress={() => sendMessage()}>
              <Text style={styles.sendBtnText}>↗</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.photoBtn}
              onPress={() => Alert.alert('📷 Photo', 'Photo sharing coming soon!!')}>
              <Text style={styles.photoBtnText}>📷</Text>
            </TouchableOpacity>
          )}
        </View>

      </View>
    );
  }

  return (
    <View style={styles.container}>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/home' as any)}>
          <Text style={styles.backText}>← Home</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>💬 Messages</Text>
        <TouchableOpacity
          onPress={() => Alert.alert('New Message', 'Search for a user to message!!')}>
          <Text style={styles.newMsgBtn}>✏️</Text>
        </TouchableOpacity>
      </View>

      {/* Mode Tabs */}
      <View style={styles.modeTabs}>
        <TouchableOpacity
          style={[styles.modeTab, activeTab === 'dating' && styles.modeTabActive]}
          onPress={() => setActiveTab('dating')}>
          <Text style={[styles.modeTabText,
            activeTab === 'dating' && styles.modeTabTextActive]}>
            💘 Dating
          </Text>
          {DATING_MATCHES.filter(m => m.unread > 0).length > 0 && (
            <View style={styles.tabBadge}>
              <Text style={styles.tabBadgeText}>
                {DATING_MATCHES.reduce((a, m) => a + m.unread, 0)}
              </Text>
            </View>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.modeTab, activeTab === 'social' && styles.modeTabActive]}
          onPress={() => setActiveTab('social')}>
          <Text style={[styles.modeTabText,
            activeTab === 'social' && styles.modeTabTextActive]}>
            👥 Social
          </Text>
          {SOCIAL_CHATS.filter(m => m.unread > 0).length > 0 && (
            <View style={styles.tabBadge}>
              <Text style={styles.tabBadgeText}>
                {SOCIAL_CHATS.reduce((a, m) => a + m.unread, 0)}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="🔍 Search messages..."
          placeholderTextColor="#999"
        />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Online Now */}
        <Text style={styles.sectionTitle}>🟢 Online Now</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.onlineRow}>
          {currentList.filter(m => m.online).map(match => (
            <TouchableOpacity
              key={match.id}
              style={styles.onlineItem}
              onPress={() => setActiveChat(match)}>
              <View style={styles.onlineAvatar}>
                <Text style={styles.onlineAvatarText}>{match.name[0]}</Text>
                <View style={styles.onlineDotLarge} />
              </View>
              <Text style={styles.onlineName}>{match.name.split(' ')[0]}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* All Messages */}
        <Text style={styles.sectionTitle}>💬 All Messages</Text>

        {currentList.map(match => (
          <TouchableOpacity
            key={match.id}
            style={styles.matchCard}
            onPress={() => setActiveChat(match)}>

            <View style={styles.matchAvatarContainer}>
              <View style={styles.matchAvatar}>
                <Text style={styles.matchAvatarText}>{match.name[0]}</Text>
              </View>
              {match.online && <View style={styles.onlineDot} />}
            </View>

            <View style={styles.matchInfo}>
              <View style={styles.matchInfoTop}>
                <Text style={styles.matchName}>{match.name}</Text>
                <Text style={styles.matchTime}>{match.time}</Text>
              </View>
              <View style={styles.matchInfoBottom}>
                <Text style={[styles.matchLastMsg,
                  match.unread > 0 && styles.matchLastMsgUnread]}
                  numberOfLines={1}>
                  {match.lastMessage}
                </Text>
                {match.unread > 0 && (
                  <View style={styles.unreadBadge}>
                    <Text style={styles.unreadText}>{match.unread}</Text>
                  </View>
                )}
              </View>
            </View>

          </TouchableOpacity>
        ))}

        {currentList.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>
              {activeTab === 'dating' ? '💘' : '👥'}
            </Text>
            <Text style={styles.emptyTitle}>No messages yet!!</Text>
            <Text style={styles.emptySubtitle}>
              {activeTab === 'dating'
                ? 'Match with someone to start chatting!!'
                : 'Connect with friends to start chatting!!'}
            </Text>
          </View>
        )}

      </ScrollView>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF0F0',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#FFE0E0',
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
  newMsgBtn: {
    fontSize: 22,
  },
  modeTabs: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#FFE0E0',
  },
  modeTab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  modeTabActive: {
    borderBottomWidth: 3,
    borderBottomColor: '#FF4458',
  },
  modeTabText: {
    fontSize: 15,
    color: '#888',
    fontWeight: '600',
  },
  modeTabTextActive: {
    color: '#FF4458',
  },
  tabBadge: {
    backgroundColor: '#FF4458',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  tabBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  searchContainer: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#FFE0E0',
  },
  searchInput: {
    height: 40,
    backgroundColor: '#FFF0F0',
    borderRadius: 20,
    paddingHorizontal: 16,
    fontSize: 15,
    color: '#333',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#888',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  onlineRow: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  onlineItem: {
    alignItems: 'center',
    marginRight: 16,
  },
  onlineAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FF4458',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginBottom: 4,
    borderWidth: 3,
    borderColor: '#FFD0D0',
  },
  onlineAvatarText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  onlineDotLarge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#00cc44',
    borderWidth: 2,
    borderColor: '#fff',
  },
  onlineName: {
    fontSize: 12,
    color: '#333',
    fontWeight: '500',
  },
  matchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#FFE0E0',
    gap: 12,
  },
  matchAvatarContainer: {
    position: 'relative',
  },
  matchAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FF4458',
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchAvatarText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#00cc44',
    borderWidth: 2,
    borderColor: '#fff',
  },
  matchInfo: {
    flex: 1,
  },
  matchInfoTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  matchName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
  },
  matchTime: {
    fontSize: 12,
    color: '#999',
  },
  matchInfoBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  matchLastMsg: {
    fontSize: 14,
    color: '#888',
    flex: 1,
  },
  matchLastMsgUnread: {
    color: '#333',
    fontWeight: '600',
  },
  unreadBadge: {
    backgroundColor: '#FF4458',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  unreadText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    padding: 48,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 15,
    color: '#888',
    textAlign: 'center',
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#FFE0E0',
    gap: 12,
  },
  chatHeaderInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  chatAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FF4458',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  chatAvatarText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  chatName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
  },
  chatStatus: {
    fontSize: 12,
    color: '#888',
  },
  chatHeaderActions: {
    flexDirection: 'row',
    gap: 8,
  },
  chatActionBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF0F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatActionIcon: {
    fontSize: 20,
  },
  chatMessages: {
    flex: 1,
    backgroundColor: '#FFF8F8',
  },
  messageBubble: {
    maxWidth: '75%',
    padding: 12,
    borderRadius: 16,
    marginBottom: 8,
  },
  myMessage: {
    backgroundColor: '#FF4458',
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  theirMessage: {
    backgroundColor: '#fff',
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  messageText: {
    fontSize: 15,
    color: '#333',
    lineHeight: 22,
  },
  myMessageText: {
    color: '#fff',
  },
  vibeMessageText: {
    fontSize: 32,
    textAlign: 'center',
  },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 4,
  },
  messageTime: {
    fontSize: 11,
    color: '#999',
  },
  myMessageTime: {
    color: 'rgba(255,255,255,0.7)',
  },
  readReceipt: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.7)',
    fontWeight: '700',
  },
  typingIndicator: {
    fontSize: 18,
    color: '#999',
    letterSpacing: 4,
  },
  vibeCheckPanel: {
    backgroundColor: '#fff',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#FFE0E0',
  },
  vibeCheckTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333',
    marginBottom: 12,
  },
  vibeCheckRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  vibeCheckBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFF0F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vibeCheckEmoji: {
    fontSize: 24,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#FFE0E0',
    gap: 8,
  },
  vibeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF0F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vibeBtnText: {
    fontSize: 20,
  },
  messageInput: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    borderWidth: 1,
    borderColor: '#FFD0D0',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 15,
    color: '#333',
    backgroundColor: '#FFF8F8',
  },
  voiceBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF0F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  voiceBtnText: {
    fontSize: 20,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FF4458',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnText: {
    fontSize: 20,
    color: '#fff',
    fontWeight: '700',
  },
  photoBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF0F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoBtnText: {
    fontSize: 20,
  },
});