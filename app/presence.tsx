import {
    collection,
    deleteDoc,
    doc,
    onSnapshot,
    query,
    serverTimestamp,
    setDoc,
    where,
} from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { auth, firestore } from '../firebaseConfig';

const ROOMS = [
  { id: 'study', title: 'Study & Focus' },
  { id: 'music', title: 'Listen Together' },
  { id: 'midnight', title: 'Midnight Energy' },
  { id: 'deep', title: 'Deep Thoughts' },
  { id: 'heartbreak', title: 'Heartbreak Room' },
];

export default function Presence() {
  const user = auth.currentUser;
  const [participants, setParticipants] = useState<Record<string, any[]>>({});
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null);
  const [isWaving, setIsWaving] = useState(false);
  const [musicOn, setMusicOn] = useState(false);

  // Subscribe to presence collection and build map of roomId -> participants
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

  // Clean up any presence docs for this user when component unmounts
  useEffect(() => {
    return () => {
      if (!user) return;
      // remove any presence docs belonging to this user
      const q = query(collection(firestore, 'presence'), where('userId', '==', user.uid));
      const unsub = onSnapshot(q, (snap) => {
        snap.forEach((d) => {
          deleteDoc(doc(firestore, 'presence', d.id)).catch(() => {});
        });
      });
      // Immediately unsubscribe - we just wanted to run deletion once
      unsub();
    };
  }, [user]);

  const isInRoom = (roomId: string) => {
    if (!user) return false;
    const list = participants[roomId] || [];
    return list.some((p) => p.userId === user.uid);
  };

  const joinRoom = async (roomId: string) => {
    if (!user) {
      Alert.alert('Sign in required', 'Please sign in to join a room.');
      return;
    }
    setJoining((s) => ({ ...s, [roomId]: true }));
    try {
      const id = `${roomId}_${user.uid}`;
      await setDoc(doc(firestore, 'presence', id), {
        roomId,
        userId: user.uid,
        displayName: user.displayName || '',
        joinedAt: serverTimestamp(),
      });
    } catch (e) {
      console.warn('join error', e);
      Alert.alert('Unable to join', 'Please try again.');
    } finally {
      setJoining((s) => ({ ...s, [roomId]: false }));
    }
  };

  const leaveRoom = async (roomId: string) => {
    if (!user) return;
    setJoining((s) => ({ ...s, [roomId]: true }));
    try {
      const id = `${roomId}_${user.uid}`;
      await deleteDoc(doc(firestore, 'presence', id));
    } catch (e) {
      console.warn('leave error', e);
    } finally {
      setJoining((s) => ({ ...s, [roomId]: false }));
    }
  };

  const renderItem = ({ item }: { item: { id: string; title: string } }) => {
    const list = participants[item.id] || [];
    return (
      <View style={styles.card}>
        <Pressable style={{ flex: 1 }} onPress={() => {
          if (isInRoom(item.id)) setSelectedRoom(item.id);
          else joinRoom(item.id).then(() => setSelectedRoom(item.id));
        }}>
          <Text style={styles.cardTitle}>{item.title}</Text>
          <Text style={styles.cardDesc}>{list.length} present</Text>
          {list.length > 0 && (
            <Text style={styles.small}>
              {list.slice(0, 4).map((p) => p.displayName || 'Anon').join(', ')}{list.length > 4 ? '...' : ''}
            </Text>
          )}
        </Pressable>
        <Pressable
          style={[styles.joinBtn, isInRoom(item.id) ? styles.leaveBtn : styles.enterBtn]}
          onPress={() => (isInRoom(item.id) ? leaveRoom(item.id) : joinRoom(item.id))}
        >
          <Text style={styles.joinText}>{isInRoom(item.id) ? 'Leave' : 'Join'}</Text>
        </Pressable>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Presence Rooms</Text>
      <Text style={styles.desc}>Join a silent room to be present with others — no audio/video required.</Text>
      <FlatList data={ROOMS} keyExtractor={(r) => r.id} renderItem={renderItem} style={{ marginTop: 12 }} />

      {/* In-room panel */}
      {selectedRoom && (
        <View style={styles.roomPanel}>
          <Text style={styles.roomTitle}>{ROOMS.find(r => r.id === selectedRoom)?.title}</Text>
          <Text style={styles.roomSub}>You are in this room. Presence is silent and respectful.</Text>

          <View style={{ marginTop: 12 }}>
            <Text style={{ fontWeight: '700', marginBottom: 8 }}>Participants</Text>
            {(participants[selectedRoom] || []).length === 0 ? (
              <Text style={{ color: '#666' }}>No one else here yet.</Text>
            ) : (
              (participants[selectedRoom] || []).map((p) => (
                <View key={p.id} style={styles.participantRow}>
                  <View style={styles.avatar}><Text style={{ fontWeight: '700' }}>{(p.displayName || 'A').slice(0,1)}</Text></View>
                  <View style={{ marginLeft: 10 }}>
                    <Text style={{ fontWeight: '600' }}>{p.displayName || 'Anon'}</Text>
                    <Text style={{ color: '#888', fontSize: 12 }}>{formatJoinedAt(p.joinedAt)}</Text>
                  </View>
                </View>
              ))
            )}
          </View>

          <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
            <Pressable style={[styles.actionBtn, isWaving && { opacity: 0.7 }]} onPress={() => {
              setIsWaving(true);
              setTimeout(() => setIsWaving(false), 1200);
            }}>
              <Text style={styles.actionText}>{isWaving ? 'Waving…' : 'Wave'}</Text>
            </Pressable>
            <Pressable style={[styles.actionBtn, musicOn && { backgroundColor: '#1877F2' }]} onPress={() => setMusicOn(s => !s)}>
              <Text style={styles.actionText}>{musicOn ? 'Music On' : 'Music Off'}</Text>
            </Pressable>
            <Pressable style={[styles.leaveRoomBtn]} onPress={() => { leaveRoom(selectedRoom); setSelectedRoom(null); }}>
              <Text style={styles.leaveText}>Leave Room</Text>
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
    const d = ts.toDate ? ts.toDate() : (ts instanceof Date ? ts : null);
    if (!d) return '';
    return d.toLocaleTimeString();
  } catch { return ''; }
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 22, fontWeight: '700' },
  desc: { marginTop: 6, color: '#666' },
  card: { marginTop: 12, padding: 12, backgroundColor: '#f7f8fb', borderRadius: 10, flexDirection: 'row', alignItems: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  cardDesc: { fontSize: 13, color: '#666', marginTop: 4 },
  small: { marginTop: 6, fontSize: 12, color: '#888' },
  joinBtn: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 },
  enterBtn: { backgroundColor: '#1877F2' },
  leaveBtn: { backgroundColor: '#999' },
  joinText: { color: '#fff', fontWeight: '700' },
  roomPanel: { position: 'absolute', left: 16, right: 16, bottom: 20, backgroundColor: '#fff', borderRadius: 12, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 6 },
  roomTitle: { fontSize: 18, fontWeight: '800' },
  roomSub: { color: '#666', marginTop: 6 },
  participantRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#eee', alignItems: 'center', justifyContent: 'center', fontWeight: '700' },
  actionBtn: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10, backgroundColor: '#f1f3f8' },
  actionText: { fontWeight: '700' },
  leaveRoomBtn: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10, backgroundColor: '#FF4458' },
  leaveText: { fontWeight: '700', color: '#fff' }
});
