import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { auth, firestore } from '../firebaseConfig';

const ROOMS = [
  { id: 'study', title: 'Study & Focus', emoji: '📚', desc: 'Quietly be present while studying or working.' },
  { id: 'music', title: 'Listen Together', emoji: '🎵', desc: 'Share music vibes and discoveries.' },
  { id: 'midnight', title: 'Midnight Energy', emoji: '🌙', desc: 'Late-night honest conversations and vibes.' },
  { id: 'deep', title: 'Deep Thoughts', emoji: '💭', desc: 'Space for reflective, meaningful presence.' },
  { id: 'heartbreak', title: 'Heartbreak Room', emoji: '💔', desc: 'A gentle space to process feelings together.' },
];

export default function Presence() {
  const user = auth.currentUser;
  const [participants, setParticipants] = useState<Record<string, any[]>>({});
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null);
  const [joining, setJoining] = useState<Record<string, boolean>>({});
  const [isWaving, setIsWaving] = useState(false);
  const [musicOn, setMusicOn] = useState(false);

  useEffect(() => {
    const q = query(collection(firestore, 'presence'));
    const unsub = onSnapshot(q, (snap) => {
      const map: Record<string, any[]> = {};
      snap.forEach((d) => {
        const data = d.data();
        const room = data.roomId || 'unknown';
        if (!map[room]) map[room] = [];
        map[room].push({ id: d.id, ...data });
      });
      setParticipants(map);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    return () => {
      if (!user) return;
      ROOMS.forEach(async (room) => {
        try {
          await deleteDoc(doc(firestore, 'presence', `${room.id}_${user.uid}`));
        } catch {}
      });
    };
  }, [user]);

  const isInRoom = (roomId: string) => {
    if (!user) return false;
    return (participants[roomId] || []).some((p) => p.userId === user.uid);
  };

  const joinRoom = async (roomId: string) => {
    if (!user) { Alert.alert('Sign in required', 'Please sign in to join a room.'); return; }
    setJoining((s) => ({ ...s, [roomId]: true }));
    try {
      await setDoc(doc(firestore, 'presence', `${roomId}_${user.uid}`), {
        roomId,
        userId: user.uid,
        displayName: user.displayName || 'Anon',
        joinedAt: serverTimestamp(),
      });
      setSelectedRoom(roomId);
    } catch {
      Alert.alert('Unable to join', 'Please try again.');
    } finally {
      setJoining((s) => ({ ...s, [roomId]: false }));
    }
  };

  const leaveRoom = async (roomId: string) => {
    if (!user) return;
    setJoining((s) => ({ ...s, [roomId]: true }));
    try {
      await deleteDoc(doc(firestore, 'presence', `${roomId}_${user.uid}`));
    } catch {}
    finally { setJoining((s) => ({ ...s, [roomId]: false })); }
  };

  const currentRoom = ROOMS.find(r => r.id === selectedRoom);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>✨ Presence Rooms</Text>
        <Text style={styles.desc}>Join a silent room to be present with others — no audio/video required.</Text>
      </View>

      <FlatList
        data={ROOMS}
        keyExtractor={(r) => r.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 220 }}
        renderItem={({ item }) => {
          const list = participants[item.id] || [];
          const inRoom = isInRoom(item.id);
          const isLoading = joining[item.id];
          return (
            <Pressable
              style={[styles.card, inRoom && styles.cardActive]}
              onPress={() => inRoom ? setSelectedRoom(item.id) : joinRoom(item.id)}>
              <Text style={styles.cardEmoji}>{item.emoji}</Text>
              <View style={styles.cardInfo}>
                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.cardDesc}>{item.desc}</Text>
                <Text style={styles.cardCount}>
                  {list.length} {list.length === 1 ? 'person' : 'people'} present
                  {list.length > 0 ? ` · ${list.slice(0, 3).map((p: any) => p.displayName?.split(' ')[0] || 'Anon').join(', ')}` : ''}
                </Text>
              </View>
              <Pressable
                style={[styles.joinBtn, inRoom ? styles.leaveBtn : styles.enterBtn, isLoading && { opacity: 0.6 }]}
                onPress={() => inRoom ? leaveRoom(item.id) : joinRoom(item.id)}
                disabled={isLoading}>
                <Text style={styles.joinText}>{isLoading ? '...' : inRoom ? 'Leave' : 'Join'}</Text>
              </Pressable>
            </Pressable>
          );
        }}
      />

      {selectedRoom && currentRoom && (
        <View style={styles.roomPanel}>
          <View style={styles.roomPanelHeader}>
            <Text style={styles.roomTitle}>{currentRoom.emoji} {currentRoom.title}</Text>
            <Pressable onPress={() => setSelectedRoom(null)}>
              <Text style={{ fontSize: 20, color: '#888' }}>✕</Text>
            </Pressable>
          </View>
          <Text style={styles.roomSub}>You are present. This room is silent and respectful.</Text>
          <View style={styles.participantsList}>
            {(participants[selectedRoom] || []).length === 0 ? (
              <Text style={{ color: '#888', fontSize: 14 }}>No one else here yet.</Text>
            ) : (
              (participants[selectedRoom] || []).map((p: any) => (
                <View key={p.id} style={styles.participantRow}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{(p.displayName || 'A')[0].toUpperCase()}</Text>
                  </View>
                  <View>
                    <Text style={styles.participantName}>{p.displayName || 'Anon'}</Text>
                    <Text style={styles.participantTime}>{formatJoinedAt(p.joinedAt)}</Text>
                  </View>
                  {p.userId === user?.uid && (
                    <View style={styles.youBadge}><Text style={styles.youBadgeText}>You</Text></View>
                  )}
                </View>
              ))
            )}
          </View>
          <View style={styles.roomActions}>
            <Pressable
              style={[styles.actionBtn, isWaving && { backgroundColor: '#FF8C00' }]}
              onPress={() => { setIsWaving(true); setTimeout(() => setIsWaving(false), 1200); }}>
              <Text style={styles.actionText}>{isWaving ? '👋 Waving…' : '👋 Wave'}</Text>
            </Pressable>
            <Pressable
              style={[styles.actionBtn, musicOn && { backgroundColor: '#1877F2' }]}
              onPress={() => setMusicOn(s => !s)}>
              <Text style={[styles.actionText, musicOn && { color: '#fff' }]}>
                {musicOn ? '🎵 On' : '🎵 Off'}
              </Text>
            </Pressable>
            <Pressable style={styles.leaveRoomBtn}
              onPress={() => { leaveRoom(selectedRoom); setSelectedRoom(null); }}>
              <Text style={styles.leaveRoomText}>Leave</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

function formatJoinedAt(ts: any) {
  try {
    if (!ts) return '';
    const d = ts.toDate ? ts.toDate() : ts instanceof Date ? ts : null;
    if (!d) return '';
    return d.toLocaleTimeString();
  } catch { return ''; }
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { backgroundColor: '#fff', padding: 20, paddingTop: 56, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  title: { fontSize: 24, fontWeight: '800', color: '#111', marginBottom: 6 },
  desc: { fontSize: 14, color: '#666', lineHeight: 22 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: '#f0f0f0' },
  cardActive: { borderColor: '#8B5CF6', backgroundColor: '#F5F3FF' },
  cardEmoji: { fontSize: 32 },
  cardInfo: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#111', marginBottom: 4 },
  cardDesc: { fontSize: 12, color: '#666', lineHeight: 18, marginBottom: 4 },
  cardCount: { fontSize: 12, color: '#8B5CF6', fontWeight: '600' },
  joinBtn: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 12 },
  enterBtn: { backgroundColor: '#8B5CF6' },
  leaveBtn: { backgroundColor: '#e5e7eb' },
  joinText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  roomPanel: { position: 'absolute', left: 16, right: 16, bottom: 20, backgroundColor: '#fff', borderRadius: 20, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.12, shadowRadius: 20, elevation: 10 },
  roomPanelHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  roomTitle: { fontSize: 18, fontWeight: '800', color: '#111' },
  roomSub: { fontSize: 13, color: '#888', marginBottom: 12 },
  participantsList: { marginBottom: 14 },
  participantRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#f5f5f5' },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#8B5CF6', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  participantName: { fontSize: 14, fontWeight: '600', color: '#333' },
  participantTime: { fontSize: 12, color: '#888' },
  youBadge: { marginLeft: 'auto', backgroundColor: '#8B5CF622', borderRadius: 10, paddingVertical: 2, paddingHorizontal: 8 },
  youBadgeText: { fontSize: 11, color: '#8B5CF6', fontWeight: '700' },
  roomActions: { flexDirection: 'row', gap: 8 },
  actionBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, backgroundColor: '#f5f5f5', alignItems: 'center' },
  actionText: { fontWeight: '700', fontSize: 12, color: '#333' },
  leaveRoomBtn: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12, backgroundColor: '#FF4458', alignItems: 'center' },
  leaveRoomText: { color: '#fff', fontWeight: '700', fontSize: 13 },
});
