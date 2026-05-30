import { useRouter } from 'expo-router';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where
} from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, firestore } from '../firebaseConfig';
import { pickImage, uploadToCloudinary } from '../imageUpload';

const VIBE_REACTIONS = ['🔥', '💫', '😍', '💪', '🎯', '🌟', '😂', '❤️'];
const DAILY_API_KEY = 'a1592c7c037085cd3e50a32d31eb676e97fea2d9332408dc3a12360ae601fed4';

export default function Messages() {
  const router = useRouter();
  const user = auth.currentUser;
  const scrollRef = useRef<ScrollView>(null);

  const [activeTab, setActiveTab] = useState<'dating' | 'social'>('dating');
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeChat, setActiveChat] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showVibeCheck, setShowVibeCheck] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [unreadDating, setUnreadDating] = useState(0);
  const [unreadSocial, setUnreadSocial] = useState(0);
  const [activeCall, setActiveCall] = useState<{ type: 'voice' | 'video'; url: string } | null>(null);
  const [callLoading, setCallLoading] = useState(false);
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [newChatUsername, setNewChatUsername] = useState('');
  const [newChatLoading, setNewChatLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(firestore, 'conversations'),
      where('participants', 'array-contains', user.uid),
      orderBy('lastMessageTime', 'desc')
    );
    const unsub = onSnapshot(q, (snap) => {
      const convos = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setConversations(convos);
      let dating = 0;
      let social = 0;
      convos.forEach((c: any) => {
        const unread = c.unreadCount?.[user.uid] || 0;
        if (c.type === 'dating') dating += unread;
        else social += unread;
      });
      setUnreadDating(dating);
      setUnreadSocial(social);
      setLoading(false);
    });
    return unsub;
  }, [user?.uid]);

  useEffect(() => {
    if (!activeChat || !user) return;
    const q = query(
      collection(firestore, 'messages'),
      where('conversationId', '==', activeChat.id),
      orderBy('timestamp', 'asc'),
      limit(100)
    );
    const unsub = onSnapshot(q, async (snap) => {
      const msgs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setMessages(msgs);
      const unreadMsgs = snap.docs.filter(
        d => d.data().senderId !== user.uid && !d.data().read
      );
      for (const msgDoc of unreadMsgs) {
        await updateDoc(msgDoc.ref, { read: true });
      }
      const convoRef = doc(firestore, 'conversations', activeChat.id);
      await updateDoc(convoRef, { [`unreadCount.${user.uid}`]: 0 });
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    });
    return unsub;
  }, [activeChat?.id]);

  const sendMessage = async (type = 'text', content?: string) => {
    const text = content || message;
    if (!text.trim() || !activeChat || !user) return;
    setSending(true);
    setMessage('');
    setShowVibeCheck(false);
    try {
      const otherUserId = activeChat.participants.find((p: string) => p !== user.uid);
      await addDoc(collection(firestore, 'messages'), {
        conversationId: activeChat.id,
        senderId: user.uid,
        senderName: user.displayName || 'You',
        text,
        type,
        timestamp: serverTimestamp(),
        read: false,
      });
      await updateDoc(doc(firestore, 'conversations', activeChat.id), {
        lastMessage: type === 'vibe' ? `Sent a vibe: ${text}` : text,
        lastMessageTime: serverTimestamp(),
        lastSenderId: user.uid,
        [`unreadCount.${otherUserId}`]: (activeChat.unreadCount?.[otherUserId] || 0) + 1,
      });
      await addDoc(collection(firestore, 'notifications'), {
        recipientId: otherUserId,
        senderId: user.uid,
        senderName: user.displayName || 'Someone',
        type: 'message',
        message: `${user.displayName || 'Someone'}: ${text.slice(0, 50)}`,
        read: false,
        timestamp: serverTimestamp(),
      });
    } catch (e) {
      console.error('sendMessage:', e);
      Alert.alert('Error', 'Could not send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const sendPhoto = async () => {
    if (!activeChat || !user) return;
    try {
      const media = await pickImage();
      if (!media) return;
      setPhotoUploading(true);
      const url = await uploadToCloudinary(
        media.uri,
        media.type === 'video' ? 'video' : 'image'
      );
      const otherUserId = activeChat.participants.find((p: string) => p !== user.uid);
      await addDoc(collection(firestore, 'messages'), {
        conversationId: activeChat.id,
        senderId: user.uid,
        senderName: user.displayName || 'You',
        text: '',
        mediaUrl: url,
        mediaType: media.type === 'video' ? 'video' : 'image',
        type: 'media',
        timestamp: serverTimestamp(),
        read: false,
      });
      await updateDoc(doc(firestore, 'conversations', activeChat.id), {
        lastMessage: '📷 Photo',
        lastMessageTime: serverTimestamp(),
        lastSenderId: user.uid,
        [`unreadCount.${otherUserId}`]: (activeChat.unreadCount?.[otherUserId] || 0) + 1,
      });
    } catch (e) {
      console.error('sendPhoto:', e);
      Alert.alert('Error', 'Could not send photo. Please try again.');
    } finally {
      setPhotoUploading(false);
    }
  };

  // ── Daily.co Call Handler ──────────────────────────────────────────────────

  const startCall = async (type: 'voice' | 'video') => {
    if (!user || !activeChat) return;
    setCallLoading(true);
    try {
      // Create or get existing Daily.co room using conversation ID
      const roomName = `pivvo-${activeChat.id.slice(0, 20).replace(/[^a-zA-Z0-9-]/g, '-')}`;
      const response = await fetch('https://api.daily.co/v1/rooms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${DAILY_API_KEY}`,
        },
        body: JSON.stringify({
          name: roomName,
          properties: {
            exp: Math.floor(Date.now() / 1000) + 3600, // expires in 1 hour
            enable_chat: false,
            enable_knocking: false,
            start_video_off: type === 'voice',
            start_audio_off: false,
          },
        }),
      });

      let roomData = await response.json();

      // If room already exists, just use its URL
      if (response.status === 409 || roomData.url) {
        const roomUrl = roomData.url || `https://pivvo.daily.co/${roomName}`;
        setActiveCall({ type, url: roomUrl });

        // Notify the other user via Firestore
        const otherUserId = activeChat.participants.find((p: string) => p !== user.uid);
        await addDoc(collection(firestore, 'notifications'), {
          recipientId: otherUserId,
          senderId: user.uid,
          senderName: user.displayName || 'Someone',
          type: 'call',
          message: `${user.displayName || 'Someone'} is calling you! ${type === 'video' ? '📹' : '📞'} Join: ${roomUrl}`,
          read: false,
          timestamp: serverTimestamp(),
        });

        // Also send as a message in chat
        await sendMessage('text', `${type === 'video' ? '📹' : '📞'} Started a ${type} call. Join here: ${roomUrl}`);
      } else {
        Alert.alert('Error', 'Could not create call room. Please try again.');
      }
    } catch (e) {
      console.error('startCall:', e);
      Alert.alert('Error', 'Could not start call. Please check your connection.');
    } finally {
      setCallLoading(false);
    }
  };

  const handleVoiceCall = () => startCall('voice');
  const handleVideoCall = () => startCall('video');

  const handleStartNewChat = async () => {
    if (!user || !newChatUsername.trim()) return;
    setNewChatLoading(true);
    try {
      const snap = await getDocs(
        query(
          collection(firestore, 'users'),
          where('displayNameLower', '==', newChatUsername.toLowerCase().trim())
        )
      );
      if (snap.empty) {
        Alert.alert('User Not Found', `No user found with username "${newChatUsername}".\n\nMake sure you enter the exact display name.`);
        setNewChatLoading(false);
        return;
      }
      const targetUser = snap.docs[0];
      const targetId = targetUser.id;
      const targetName = targetUser.data().displayName || newChatUsername;
      if (targetId === user.uid) {
        Alert.alert('Hey!', "You can't message yourself 😄");
        setNewChatLoading(false);
        return;
      }
      const convoId = [user.uid, targetId].sort().join('_');
      const convoRef = doc(firestore, 'conversations', convoId);
      const convoSnap = await getDoc(convoRef);
      if (!convoSnap.exists()) {
        await setDoc(convoRef, {
          participants: [user.uid, targetId],
          participantNames: {
            [user.uid]: user.displayName || 'You',
            [targetId]: targetName,
          },
          type: 'social',
          lastMessage: 'Say hello! 👋',
          lastMessageTime: serverTimestamp(),
          unreadCount: { [user.uid]: 0, [targetId]: 1 },
          createdAt: serverTimestamp(),
        });
      }
      const freshSnap = await getDoc(convoRef);
      setActiveChat({ id: convoId, ...freshSnap.data() });
      setShowNewChatModal(false);
      setNewChatUsername('');
    } catch (e) {
      console.error('handleStartNewChat:', e);
      Alert.alert('Error', 'Could not start chat. Please try again.');
    } finally {
      setNewChatLoading(false);
    }
  };

  const getOtherName = (convo: any) => {
    if (!user) return 'Unknown';
    const otherId = convo.participants?.find((p: string) => p !== user.uid);
    return convo.participantNames?.[otherId] || 'Unknown';
  };

  const getOtherAvatar = (convo: any) => {
    const name = getOtherName(convo);
    return name[0]?.toUpperCase() || '?';
  };

  const getUnread = (convo: any) => convo.unreadCount?.[user?.uid || ''] || 0;

  const filteredConvos = conversations.filter(c => {
    const matchesTab = activeTab === 'dating'
      ? c.type === 'dating'
      : c.type === 'social' || c.type === undefined || !c.type;
    if (!searchQuery.trim()) return matchesTab;
    const otherName = getOtherName(c).toLowerCase();
    return matchesTab && otherName.includes(searchQuery.toLowerCase());
  });

  const onlineConvos = filteredConvos.filter((c: any) => c.otherOnline);

  const formatTime = (timestamp: any) => {
    if (!timestamp) return '';
    const date = timestamp.toDate?.() || new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    if (diff < 60000) return 'now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h`;
    return `${Math.floor(diff / 86400000)}d`;
  };

  // ── Active Call Screen (Web iframe) ───────────────────────────────────────

  if (activeCall) {
    if (Platform.OS === 'web') {
      return (
        <View style={{ flex: 1, backgroundColor: '#000' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, paddingTop: 50, backgroundColor: '#1a1a1a' }}>
            <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>
              {activeCall.type === 'video' ? '📹 Video Call' : '📞 Voice Call'}
            </Text>
            <TouchableOpacity
              style={{ backgroundColor: '#FF4458', borderRadius: 20, paddingVertical: 8, paddingHorizontal: 16 }}
              onPress={() => setActiveCall(null)}>
              <Text style={{ color: '#fff', fontWeight: '700' }}>End Call</Text>
            </TouchableOpacity>
          </View>
          <iframe
            src={activeCall.url}
            style={{ flex: 1, width: '100%', height: '100%', border: 'none' } as any}
            allow="camera; microphone; fullscreen; speaker; display-capture"
          />
        </View>
      );
    } else {
      // On native mobile, open in browser
      if (typeof window !== 'undefined') {
        window.open(activeCall.url, '_blank');
      }
      setActiveCall(null);
      return null;
    }
  }

  // ── Chat View ──────────────────────────────────────────────────────────────

  if (activeChat) {
    return (
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>

        <View style={styles.chatHeader}>
          <TouchableOpacity onPress={() => setActiveChat(null)}>
            <Text style={styles.backText}>←</Text>
          </TouchableOpacity>
          <View style={styles.chatHeaderInfo}>
            <View style={styles.chatAvatar}>
              <Text style={styles.chatAvatarText}>{getOtherAvatar(activeChat)}</Text>
            </View>
            <View>
              <Text style={styles.chatName}>{getOtherName(activeChat)}</Text>
              <Text style={styles.chatStatus}>
                {isTyping ? '✏️ typing...' : '🟢 Active'}
              </Text>
            </View>
          </View>
          <View style={styles.chatHeaderActions}>
            <TouchableOpacity
              style={[styles.chatActionBtn, callLoading && { opacity: 0.5 }]}
              onPress={handleVoiceCall}
              disabled={callLoading}>
              {callLoading
                ? <ActivityIndicator color="#FF4458" size="small" />
                : <Text style={styles.chatActionIcon}>📞</Text>}
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.chatActionBtn, callLoading && { opacity: 0.5 }]}
              onPress={handleVideoCall}
              disabled={callLoading}>
              {callLoading
                ? <ActivityIndicator color="#FF4458" size="small" />
                : <Text style={styles.chatActionIcon}>📹</Text>}
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView
          ref={scrollRef}
          style={styles.chatMessages}
          contentContainerStyle={{ padding: 16 }}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}>

          {messages.length === 0 && (
            <Text style={styles.noMessagesText}>
              Say hello! This is the beginning of your conversation. 👋
            </Text>
          )}

          {messages.map(msg => {
            const isMe = msg.senderId === user?.uid;
            return (
              <View key={msg.id}>
                <View style={[
                  styles.messageBubble,
                  isMe ? styles.myMessage : styles.theirMessage,
                ]}>
                  {msg.type === 'media' && msg.mediaUrl ? (
                    <Image source={{ uri: msg.mediaUrl }} style={styles.messageImage} resizeMode="cover" />
                  ) : msg.type === 'vibe' ? (
                    <Text style={styles.vibeMessageText}>{msg.text}</Text>
                  ) : (
                    <Text style={[styles.messageText, isMe && styles.myMessageText]}>
                      {msg.text}
                    </Text>
                  )}
                  <View style={styles.messageFooter}>
                    <Text style={[styles.messageTime, isMe && styles.myMessageTime]}>
                      {formatTime(msg.timestamp)}
                    </Text>
                    {isMe && (
                      <Text style={styles.readReceipt}>
                        {msg.read ? '✓✓' : '✓'}
                      </Text>
                    )}
                  </View>
                </View>
              </View>
            );
          })}

          {isTyping && (
            <View style={[styles.messageBubble, styles.theirMessage]}>
              <Text style={styles.typingIndicator}>● ● ●</Text>
            </View>
          )}

          {photoUploading && (
            <View style={[styles.messageBubble, styles.myMessage]}>
              <ActivityIndicator color="#fff" size="small" />
              <Text style={[styles.messageText, styles.myMessageText]}>Uploading photo...</Text>
            </View>
          )}
        </ScrollView>

        {showVibeCheck && (
          <View style={styles.vibeCheckPanel}>
            <Text style={styles.vibeCheckTitle}>✨ Send a Vibe</Text>
            <View style={styles.vibeCheckRow}>
              {VIBE_REACTIONS.map(vibe => (
                <TouchableOpacity key={vibe} style={styles.vibeCheckBtn}
                  onPress={() => sendMessage('vibe', vibe)}>
                  <Text style={styles.vibeCheckEmoji}>{vibe}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        <View style={styles.inputRow}>
          <TouchableOpacity style={styles.vibeBtn}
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
          {message.trim() ? (
            <TouchableOpacity
              style={[styles.sendBtn, sending && { opacity: 0.7 }]}
              onPress={() => sendMessage()}
              disabled={sending}>
              {sending
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={styles.sendBtnText}>↗</Text>}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.photoBtn} onPress={sendPhoto}>
              <Text style={styles.photoBtnText}>📷</Text>
            </TouchableOpacity>
          )}
        </View>

      </KeyboardAvoidingView>
    );
  }

  // ── Conversations List ─────────────────────────────────────────────────────

  return (
    <View style={styles.container}>

      {showNewChatModal && (
        <View style={[styles.modalOverlay, { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999 }]}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>💬 New Message</Text>
            <Text style={styles.modalSubtitle}>Enter the display name of the person you want to message</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Display name (e.g. John Doe)"
              placeholderTextColor="#999"
              value={newChatUsername}
              onChangeText={setNewChatUsername}
              autoCapitalize="words"
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => { setShowNewChatModal(false); setNewChatUsername(''); }}>
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalConfirmBtn, newChatLoading && { opacity: 0.7 }]}
                onPress={handleStartNewChat}
                disabled={newChatLoading}>
                {newChatLoading
                  ? <ActivityIndicator color="#fff" size="small" />
                  : <Text style={styles.modalConfirmBtnText}>Start Chat</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      <View style={styles.header}>
        {showNewChatModal ? (
          <>
            <TextInput
              style={{ flex: 1, borderWidth: 1, borderColor: '#FFD0D0', borderRadius: 20, paddingHorizontal: 16, height: 40, fontSize: 15, color: '#333', backgroundColor: '#fff' }}
              placeholder="Enter display name..."
              placeholderTextColor="#999"
              value={newChatUsername}
              onChangeText={setNewChatUsername}
              autoFocus
            />
            <TouchableOpacity
              style={{ marginLeft: 8, backgroundColor: '#FF4458', borderRadius: 20, paddingHorizontal: 16, height: 40, alignItems: 'center', justifyContent: 'center' }}
              onPress={handleStartNewChat}>
              {newChatLoading
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={{ color: '#fff', fontWeight: '700' }}>Go</Text>}
            </TouchableOpacity>
            <TouchableOpacity
              style={{ marginLeft: 8 }}
              onPress={() => { setShowNewChatModal(false); setNewChatUsername(''); }}>
              <Text style={{ fontSize: 20, color: '#888' }}>✕</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity onPress={() => router.push('/home' as any)}>
              <Text style={styles.backText}>← Home</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>💬 Messages</Text>
            <TouchableOpacity onPress={() => setShowNewChatModal(true)}>
              <Text style={styles.newMsgBtn}>✏️</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      <View style={styles.modeTabs}>
        <TouchableOpacity
          style={[styles.modeTab, activeTab === 'dating' && styles.modeTabActive]}
          onPress={() => setActiveTab('dating')}>
          <Text style={[styles.modeTabText, activeTab === 'dating' && styles.modeTabTextActive]}>
            💘 Dating
          </Text>
          {unreadDating > 0 && (
            <View style={styles.tabBadge}>
              <Text style={styles.tabBadgeText}>{unreadDating}</Text>
            </View>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.modeTab, activeTab === 'social' && styles.modeTabActive]}
          onPress={() => setActiveTab('social')}>
          <Text style={[styles.modeTabText, activeTab === 'social' && styles.modeTabTextActive]}>
            👥 Social
          </Text>
          {unreadSocial > 0 && (
            <View style={styles.tabBadge}>
              <Text style={styles.tabBadgeText}>{unreadSocial}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="🔍 Search messages..."
          placeholderTextColor="#999"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {loading ? (
        <ActivityIndicator color="#FF4458" size="large" style={{ marginTop: 40 }} />
      ) : (
        <ScrollView showsVerticalScrollIndicator={false}>
          {onlineConvos.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>🟢 Online Now</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.onlineRow}>
                {onlineConvos.map(convo => (
                  <TouchableOpacity key={convo.id} style={styles.onlineItem}
                    onPress={() => setActiveChat(convo)}>
                    <View style={styles.onlineAvatar}>
                      <Text style={styles.onlineAvatarText}>{getOtherAvatar(convo)}</Text>
                      <View style={styles.onlineDotLarge} />
                    </View>
                    <Text style={styles.onlineName} numberOfLines={1}>
                      {getOtherName(convo).split(' ')[0]}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </>
          )}

          <Text style={styles.sectionTitle}>💬 All Messages</Text>

          {filteredConvos.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>{activeTab === 'dating' ? '💘' : '👥'}</Text>
              <Text style={styles.emptyTitle}>No messages yet!</Text>
              <Text style={styles.emptySubtitle}>
                {activeTab === 'dating'
                  ? 'Match with someone to start chatting!'
                  : 'Tap ✏️ above to start a new conversation!'}
              </Text>
              {activeTab === 'social' && (
                <TouchableOpacity
                  style={styles.newChatBtn}
                  onPress={() => setShowNewChatModal(true)}>
                  <Text style={styles.newChatBtnText}>✏️ Start New Chat</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            filteredConvos.map(convo => {
              const unread = getUnread(convo);
              return (
                <TouchableOpacity key={convo.id} style={styles.matchCard}
                  onPress={() => setActiveChat(convo)}>
                  <View style={styles.matchAvatarContainer}>
                    <View style={styles.matchAvatar}>
                      <Text style={styles.matchAvatarText}>{getOtherAvatar(convo)}</Text>
                    </View>
                    {convo.otherOnline && <View style={styles.onlineDot} />}
                  </View>
                  <View style={styles.matchInfo}>
                    <View style={styles.matchInfoTop}>
                      <Text style={styles.matchName}>{getOtherName(convo)}</Text>
                      <Text style={styles.matchTime}>{formatTime(convo.lastMessageTime)}</Text>
                    </View>
                    <View style={styles.matchInfoBottom}>
                      <Text
                        style={[styles.matchLastMsg, unread > 0 && styles.matchLastMsgUnread]}
                        numberOfLines={1}>
                        {convo.lastSenderId === user?.uid ? 'You: ' : ''}{convo.lastMessage || 'Say hello!'}
                      </Text>
                      {unread > 0 && (
                        <View style={styles.unreadBadge}>
                          <Text style={styles.unreadText}>{unread > 9 ? '9+' : unread}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF0F0' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  modalBox: { backgroundColor: '#fff', borderRadius: 20, padding: 24, width: '100%' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#333', marginBottom: 8 },
  modalSubtitle: { fontSize: 14, color: '#888', marginBottom: 16, lineHeight: 22 },
  modalInput: { borderWidth: 1, borderColor: '#FFD0D0', borderRadius: 12, padding: 14, fontSize: 16, color: '#333', backgroundColor: '#FFF8F8', marginBottom: 16 },
  modalButtons: { flexDirection: 'row', gap: 12 },
  modalCancelBtn: { flex: 1, height: 48, borderRadius: 12, borderWidth: 1, borderColor: '#ddd', alignItems: 'center', justifyContent: 'center' },
  modalCancelBtnText: { fontSize: 15, color: '#666', fontWeight: '600' },
  modalConfirmBtn: { flex: 1, height: 48, borderRadius: 12, backgroundColor: '#FF4458', alignItems: 'center', justifyContent: 'center' },
  modalConfirmBtnText: { fontSize: 15, color: '#fff', fontWeight: '700' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 50, paddingBottom: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#FFE0E0' },
  backText: { fontSize: 16, color: '#FF4458', fontWeight: '600' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  newMsgBtn: { fontSize: 22 },
  modeTabs: { flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#FFE0E0' },
  modeTab: { flex: 1, paddingVertical: 12, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8 },
  modeTabActive: { borderBottomWidth: 3, borderBottomColor: '#FF4458' },
  modeTabText: { fontSize: 15, color: '#888', fontWeight: '600' },
  modeTabTextActive: { color: '#FF4458' },
  tabBadge: { backgroundColor: '#FF4458', borderRadius: 10, paddingHorizontal: 6, paddingVertical: 2 },
  tabBadgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  searchContainer: { backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#FFE0E0' },
  searchInput: { height: 40, backgroundColor: '#FFF0F0', borderRadius: 20, paddingHorizontal: 16, fontSize: 15, color: '#333' },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#888', paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  onlineRow: { paddingHorizontal: 16, paddingBottom: 8 },
  onlineItem: { alignItems: 'center', marginRight: 16 },
  onlineAvatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#FF4458', alignItems: 'center', justifyContent: 'center', position: 'relative', marginBottom: 4, borderWidth: 3, borderColor: '#FFD0D0' },
  onlineAvatarText: { fontSize: 24, fontWeight: 'bold', color: '#fff' },
  onlineDotLarge: { position: 'absolute', bottom: 0, right: 0, width: 16, height: 16, borderRadius: 8, backgroundColor: '#00cc44', borderWidth: 2, borderColor: '#fff' },
  onlineName: { fontSize: 12, color: '#333', fontWeight: '500' },
  matchCard: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#FFE0E0', gap: 12 },
  matchAvatarContainer: { position: 'relative' },
  matchAvatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#FF4458', alignItems: 'center', justifyContent: 'center' },
  matchAvatarText: { fontSize: 24, fontWeight: 'bold', color: '#fff' },
  onlineDot: { position: 'absolute', bottom: 0, right: 0, width: 14, height: 14, borderRadius: 7, backgroundColor: '#00cc44', borderWidth: 2, borderColor: '#fff' },
  matchInfo: { flex: 1 },
  matchInfoTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  matchName: { fontSize: 16, fontWeight: '700', color: '#333' },
  matchTime: { fontSize: 12, color: '#999' },
  matchInfoBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  matchLastMsg: { fontSize: 14, color: '#888', flex: 1 },
  matchLastMsgUnread: { color: '#333', fontWeight: '600' },
  unreadBadge: { backgroundColor: '#FF4458', borderRadius: 10, minWidth: 20, height: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  unreadText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  emptyState: { alignItems: 'center', padding: 48 },
  emptyIcon: { fontSize: 64, marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: '#333', marginBottom: 8 },
  emptySubtitle: { fontSize: 15, color: '#888', textAlign: 'center', marginBottom: 20 },
  newChatBtn: { backgroundColor: '#FF4458', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 24 },
  newChatBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  chatHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 50, paddingBottom: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#FFE0E0', gap: 12 },
  chatHeaderInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  chatAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FF4458', alignItems: 'center', justifyContent: 'center' },
  chatAvatarText: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  chatName: { fontSize: 16, fontWeight: '700', color: '#333' },
  chatStatus: { fontSize: 12, color: '#888' },
  chatHeaderActions: { flexDirection: 'row', gap: 8 },
  chatActionBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFF0F0', alignItems: 'center', justifyContent: 'center' },
  chatActionIcon: { fontSize: 20 },
  chatMessages: { flex: 1, backgroundColor: '#FFF8F8' },
  noMessagesText: { textAlign: 'center', color: '#999', fontSize: 14, marginTop: 40 },
  messageBubble: { maxWidth: '75%', padding: 12, borderRadius: 16, marginBottom: 8 },
  myMessage: { backgroundColor: '#FF4458', alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  theirMessage: { backgroundColor: '#fff', alignSelf: 'flex-start', borderBottomLeftRadius: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  messageText: { fontSize: 15, color: '#333', lineHeight: 22 },
  myMessageText: { color: '#fff' },
  messageImage: { width: 200, height: 200, borderRadius: 12 },
  vibeMessageText: { fontSize: 32, textAlign: 'center' },
  messageFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4, marginTop: 4 },
  messageTime: { fontSize: 11, color: '#999' },
  myMessageTime: { color: 'rgba(255,255,255,0.7)' },
  readReceipt: { fontSize: 11, color: 'rgba(255,255,255,0.7)', fontWeight: '700' },
  typingIndicator: { fontSize: 18, color: '#999', letterSpacing: 4 },
  vibeCheckPanel: { backgroundColor: '#fff', padding: 16, borderTopWidth: 1, borderTopColor: '#FFE0E0' },
  vibeCheckTitle: { fontSize: 14, fontWeight: '700', color: '#333', marginBottom: 12 },
  vibeCheckRow: { flexDirection: 'row', justifyContent: 'space-around' },
  vibeCheckBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFF0F0', alignItems: 'center', justifyContent: 'center' },
  vibeCheckEmoji: { fontSize: 24 },
  inputRow: { flexDirection: 'row', alignItems: 'center', padding: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#FFE0E0', gap: 8 },
  vibeBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFF0F0', alignItems: 'center', justifyContent: 'center' },
  vibeBtnText: { fontSize: 20 },
  messageInput: { flex: 1, minHeight: 40, maxHeight: 100, borderWidth: 1, borderColor: '#FFD0D0', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, fontSize: 15, color: '#333', backgroundColor: '#FFF8F8' },
  sendBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FF4458', alignItems: 'center', justifyContent: 'center' },
  sendBtnText: { fontSize: 20, color: '#fff', fontWeight: '700' },
  photoBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFF0F0', alignItems: 'center', justifyContent: 'center' },
  photoBtnText: { fontSize: 20 },
});