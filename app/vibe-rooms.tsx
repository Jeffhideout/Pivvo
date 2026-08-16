import {
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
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

const ROOMS = [
  { id: 'study', title: 'Study & Focus', emoji: '📚', color: '#8B5CF6', desc: 'Quietly be together while studying or working.' },
  { id: 'music', title: 'Listen Together', emoji: '🎵', color: '#0EA5E9', desc: 'Share music vibes and discoveries.' },
  { id: 'midnight', title: 'Midnight Energy', emoji: '🌙', color: '#1a1a2e', desc: 'Late-night honest conversations.' },
  { id: 'deep', title: 'Deep Thoughts', emoji: '💭', color: '#6366F1', desc: 'Space for reflective, meaningful chats.' },
  { id: 'heartbreak', title: 'Heartbreak Room', emoji: '💔', color: '#F43F5E', desc: 'A gentle space to process feelings together.' },
];

export default function VibeRooms() {
  const user = auth.currentUser;
  const scrollRef = useRef<ScrollView>(null);
  const [activeRoom, setActiveRoom] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [onlineCount, setOnlineCount] = useState<Record<string, number>>({});
  const presenceDocRef = useRef<any>(null);

  // Online counts
  useEffect(() => {
    const unsub = onSnapshot(query(collection(firestore, 'vibeRoomPresence')), (snap) => {
      const counts: Record<string, number> = {};
      snap.docs.forEach(d => {
        const room = d.data().roomId;
        counts[room] = (counts[room] || 0) + 1;
      });
      setOnlineCount(counts);
    });
    return () => unsub();
  }, []);

  // Messages for active room
  useEffect(() => {
    if (!activeRoom) return;
    const q = query(
      collection(firestore, 'vibeRoomMessages'),
      where('roomId', '==', activeRoom.id),
      orderBy('timestamp', 'asc')
    );
    const unsub = onSnapshot(q, (snap) => {
      setMessages(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    });
    return () => unsub();
  }, [activeRoom?.id]);

  // Presence when in room
  useEffect(() => {
    if (!activeRoom || !user) return;
    let docRef: any = null;
    addDoc(collection(firestore, 'vibeRoomPresence'), {
      roomId: activeRoom.id,
      userId: user.uid,
      displayName: user.displayName || 'Anon',
      joinedAt: serverTimestamp(),
    }).then(ref => { docRef = ref; presenceDocRef.current = ref; });

    return () => {
      if (docRef) {
        import('firebase/firestore').then(({ deleteDoc }) => deleteDoc(docRef).catch(() => {}));
      }
    };
  }, [activeRoom?.id, user]);

  const sendMessage = async () => {
    if (!message.trim() || !activeRoom || !user) return;
    setSending(true);
    const text = message.trim();
    setMessage('');
    try {
      await addDoc(collection(firestore, 'vibeRoomMessages'), {
        roomId: activeRoom.id,
        userId: user.uid,
        displayName: user.displayName || 'Anon',
        avatar: user.displayName?.[0]?.toUpperCase() || 'A',
        text,
        timestamp: serverTimestamp(),
      });
    } catch (e) { console.error('sendMessage:', e); }
    finally { setSending(false); }
  };

  const formatTime = (ts: any) => {
    if (!ts) return '';
    try {
      const d = ts.toDate?.() || new Date(ts);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch { return ''; }
  };

  // Chat view
  if (activeRoom) {
    const isMe = (msg: any) => msg.userId === user?.uid;
    return (
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.chatHeader, { backgroundColor: activeRoom.color }]}>
          <TouchableOpacity onPress={() => { setActiveRoom(null); setMessages([]); }}>
            <Text style={styles.backBtn}>←</Text>
          </TouchableOpacity>
          <Text style={styles.chatRoomEmoji}>{activeRoom.emoji}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.chatRoomTitle}>{activeRoom.title}</Text>
            <Text style={styles.chatRoomOnline}>{onlineCount[activeRoom.id] || 1} online</Text>
          </View>
        </View>

        <ScrollView
          ref={scrollRef}
          style={styles.messagesArea}
          contentContainerStyle={{ padding: 16 }}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}>
          {messages.length === 0 && (
            <View style={styles.emptyChat}>
              <Text style={styles.emptyChatEmoji}>{activeRoom.emoji}</Text>
              <Text style={styles.emptyChatText}>You joined {activeRoom.title}!</Text>
              <Text style={styles.emptyChatSub}>Say something to get the conversation going 👋</Text>
            </View>
          )}
          {messages.map(msg => (
            <View key={msg.id} style={[styles.msgRow, isMe(msg) && styles.msgRowMe]}>
              {!isMe(msg) && (
                <View style={[styles.msgAvatar, { backgroundColor: activeRoom.color }]}>
                  <Text style={styles.msgAvatarText}>{msg.avatar}</Text>
                </View>
              )}
              <View style={[styles.msgBubble, isMe(msg) ? [styles.msgBubbleMe, { backgroundColor: activeRoom.color }] : styles.msgBubbleThem]}>
                {!isMe(msg) && <Text style={styles.msgSender}>{msg.displayName}</Text>}
                <Text style={[styles.msgText, isMe(msg) && styles.msgTextMe]}>{msg.text}</Text>
                <Text style={[styles.msgTime, isMe(msg) && styles.msgTimeMe]}>{formatTime(msg.timestamp)}</Text>
              </View>
            </View>
          ))}
        </ScrollView>

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder={`Message ${activeRoom.title}...`}
            placeholderTextColor="#999"
            value={message}
            onChangeText={setMessage}
            multiline
          />
          <TouchableOpacity
            style={[styles.sendBtn, { backgroundColor: activeRoom.color }, (!message.trim() || sending) && { opacity: 0.5 }]}
            onPress={sendMessage}
            disabled={!message.trim() || sending}>
            {sending ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.sendBtnText}>↗</Text>}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    );
  }

  // Room list
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🎧 Vibe Rooms</Text>
        <Text style={styles.subtitle}>Jump into themed live rooms and chat with your community.</Text>
      </View>
      <FlatList
        data={ROOMS}
        keyExtractor={r => r.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.roomCard, { borderColor: item.color + '44' }]}
            onPress={() => setActiveRoom(item)}
            activeOpacity={0.85}>
            <View style={[styles.roomIcon, { backgroundColor: item.color + '20' }]}>
              <Text style={styles.roomEmoji}>{item.emoji}</Text>
            </View>
            <View style={styles.roomInfo}>
              <Text style={styles.roomTitle}>{item.title}</Text>
              <Text style={styles.roomDesc}>{item.desc}</Text>
              <Text style={[styles.roomOnline, { color: item.color }]}>
                {onlineCount[item.id] || 0} online
              </Text>
            </View>
            <View style={[styles.joinBtn, { backgroundColor: item.color }]}>
              <Text style={styles.joinBtnText}>Join →</Text>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { backgroundColor: '#fff', padding: 20, paddingTop: 56, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  title: { fontSize: 24, fontWeight: '800', color: '#111', marginBottom: 6 },
  subtitle: { fontSize: 14, color: '#666', lineHeight: 22 },
  roomCard: { backgroundColor: '#fff', borderRadius: 20, padding: 16, marginBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 1.5 },
  roomIcon: { width: 60, height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  roomEmoji: { fontSize: 28 },
  roomInfo: { flex: 1 },
  roomTitle: { fontSize: 16, fontWeight: '800', color: '#111', marginBottom: 4 },
  roomDesc: { fontSize: 13, color: '#666', lineHeight: 18, marginBottom: 6 },
  roomOnline: { fontSize: 12, fontWeight: '700' },
  joinBtn: { borderRadius: 12, paddingVertical: 10, paddingHorizontal: 16 },
  joinBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  chatHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 56, paddingBottom: 16, gap: 12 },
  backBtn: { color: '#fff', fontSize: 24, fontWeight: '700' },
  chatRoomEmoji: { fontSize: 28 },
  chatRoomTitle: { color: '#fff', fontSize: 16, fontWeight: '800' },
  chatRoomOnline: { color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: '600' },
  messagesArea: { flex: 1, backgroundColor: '#f5f5f5' },
  emptyChat: { alignItems: 'center', paddingTop: 60 },
  emptyChatEmoji: { fontSize: 48, marginBottom: 12 },
  emptyChatText: { fontSize: 18, fontWeight: '700', color: '#333', marginBottom: 8 },
  emptyChatSub: { fontSize: 14, color: '#888', textAlign: 'center' },
  msgRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 10 },
  msgRowMe: { flexDirection: 'row-reverse' },
  msgAvatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  msgAvatarText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  msgBubble: { maxWidth: '75%', padding: 12, borderRadius: 16 },
  msgBubbleMe: { borderBottomRightRadius: 4 },
  msgBubbleThem: { backgroundColor: '#fff', borderBottomLeftRadius: 4 },
  msgSender: { fontSize: 11, fontWeight: '700', color: '#888', marginBottom: 4 },
  msgText: { fontSize: 15, color: '#333', lineHeight: 22 },
  msgTextMe: { color: '#fff' },
  msgTime: { fontSize: 10, color: '#999', marginTop: 4, textAlign: 'right' },
  msgTimeMe: { color: 'rgba(255,255,255,0.7)' },
  inputRow: { flexDirection: 'row', alignItems: 'center', padding: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#f0f0f0', gap: 8 },
  input: { flex: 1, minHeight: 40, maxHeight: 100, borderWidth: 1, borderColor: '#eee', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, fontSize: 15, color: '#333', backgroundColor: '#f9f9f9' },
  sendBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  sendBtnText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
