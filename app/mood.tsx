import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, firestore } from '../firebaseConfig';

const MOODS = [
  { id: 'happy', emoji: '😊', label: 'Happy', color: '#FFD700', bg: '#FFFBF0' },
  { id: 'hyped', emoji: '🔥', label: 'Hyped', color: '#FF4458', bg: '#FFF0F0' },
  { id: 'chill', emoji: '😌', label: 'Chill', color: '#0EA5E9', bg: '#F0F9FF' },
  { id: 'sad', emoji: '😢', label: 'Sad', color: '#8B5CF6', bg: '#F5F3FF' },
  { id: 'creative', emoji: '🎨', label: 'Creative', color: '#EC4899', bg: '#FDF2F8' },
  { id: 'focused', emoji: '🎯', label: 'Focused', color: '#22C55E', bg: '#F0FFF4' },
  { id: 'romantic', emoji: '💕', label: 'Romantic', color: '#F43F5E', bg: '#FFF1F2' },
  { id: 'adventurous', emoji: '🚀', label: 'Adventurous', color: '#F97316', bg: '#FFF7ED' },
];

export default function Mood() {
  const user = auth.currentUser;
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [myMoodDocId, setMyMoodDocId] = useState<string | null>(null);
  const [matches, setMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [setting, setSetting] = useState(false);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(firestore, 'moods'), where('userId', '==', user.uid));
    const unsub = onSnapshot(q, (snap) => {
      if (!snap.empty) {
        const data = snap.docs[0].data();
        setMyMoodDocId(snap.docs[0].id);
        setSelectedMood(data.mood);
        loadMatches(data.mood);
      } else {
        setMyMoodDocId(null);
        setSelectedMood(null);
        setMatches([]);
      }
    });
    return () => unsub();
  }, [user]);

  const loadMatches = async (mood: string) => {
    if (!user) return;
    setLoading(true);
    try {
      const snap = await getDocs(query(collection(firestore, 'moods'), where('mood', '==', mood)));
      setMatches(snap.docs.map(d => ({ id: d.id, ...d.data() })).filter((m: any) => m.userId !== user.uid));
    } catch (e) { console.error('loadMatches:', e); }
    finally { setLoading(false); }
  };

  const setMood = async (mood: string) => {
    if (!user) { Alert.alert('Sign in required'); return; }
    setSetting(true);
    try {
      if (myMoodDocId) await deleteDoc(doc(firestore, 'moods', myMoodDocId));
      await addDoc(collection(firestore, 'moods'), {
        userId: user.uid,
        displayName: user.displayName || 'Anon',
        avatar: user.displayName?.[0]?.toUpperCase() || 'A',
        mood,
        timestamp: serverTimestamp(),
      });
    } catch (e) {
      console.error('setMood:', e);
      Alert.alert('Error', 'Could not set mood. Please try again.');
    } finally { setSetting(false); }
  };

  const clearMood = async () => {
    if (!myMoodDocId) return;
    try { await deleteDoc(doc(firestore, 'moods', myMoodDocId)); } catch {}
  };

  const connectWithMatch = async (match: any) => {
    if (!user) return;
    try {
      const convoId = [user.uid, match.userId].sort().join('_');
      const convoRef = doc(firestore, 'conversations', convoId);
      const moodData = MOODS.find(m => m.id === match.mood);
      const { getDoc } = await import('firebase/firestore');
      const snap = await getDoc(convoRef);
      if (!snap.exists()) {
        await setDoc(convoRef, {
          participants: [user.uid, match.userId],
          participantNames: { [user.uid]: user.displayName || 'You', [match.userId]: match.displayName },
          type: 'social',
          lastMessage: `You both matched on ${moodData?.emoji} ${moodData?.label} mood! Say hi 👋`,
          lastMessageTime: serverTimestamp(),
          unreadCount: { [user.uid]: 0, [match.userId]: 1 },
          createdAt: serverTimestamp(),
        });
      }
      Alert.alert('🎭 Mood Match!', `You and ${match.displayName} share the same vibe! A chat has been opened in Messages.`);
    } catch (e) {
      console.error('connectWithMatch:', e);
      Alert.alert('Error', 'Could not connect. Please try again.');
    }
  };

  const currentMoodData = MOODS.find(m => m.id === selectedMood);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>🎭 Mood Matching</Text>
        <Text style={styles.subtitle}>Set your current mood and find people who match your energy.</Text>
      </View>

      {selectedMood && currentMoodData && (
        <View style={[styles.currentMoodCard, { backgroundColor: currentMoodData.bg, borderColor: currentMoodData.color }]}>
          <Text style={styles.currentMoodEmoji}>{currentMoodData.emoji}</Text>
          <View style={styles.currentMoodInfo}>
            <Text style={styles.currentMoodLabel}>Your current mood</Text>
            <Text style={[styles.currentMoodName, { color: currentMoodData.color }]}>{currentMoodData.label}</Text>
          </View>
          <TouchableOpacity style={styles.clearMoodBtn} onPress={clearMood}>
            <Text style={styles.clearMoodText}>Clear</Text>
          </TouchableOpacity>
        </View>
      )}

      <Text style={styles.sectionTitle}>How are you feeling?</Text>
      <View style={styles.moodsGrid}>
        {MOODS.map(mood => (
          <TouchableOpacity
            key={mood.id}
            style={[styles.moodCard, { backgroundColor: mood.bg, borderColor: mood.color }, selectedMood === mood.id && styles.moodCardSelected, setting && { opacity: 0.6 }]}
            onPress={() => setMood(mood.id)}
            disabled={setting}>
            <Text style={styles.moodEmoji}>{mood.emoji}</Text>
            <Text style={[styles.moodLabel, { color: mood.color }]}>{mood.label}</Text>
            {selectedMood === mood.id && <View style={[styles.selectedDot, { backgroundColor: mood.color }]} />}
          </TouchableOpacity>
        ))}
      </View>

      {selectedMood && (
        <>
          <Text style={styles.sectionTitle}>
            People feeling {currentMoodData?.emoji} {currentMoodData?.label}
          </Text>
          {loading ? (
            <ActivityIndicator color="#F97316" size="large" style={{ marginTop: 20 }} />
          ) : matches.length === 0 ? (
            <View style={styles.emptyMatches}>
              <Text style={styles.emptyMatchesEmoji}>🎭</Text>
              <Text style={styles.emptyMatchesText}>No one else has this mood right now.</Text>
              <Text style={styles.emptyMatchesSub}>Check back soon — moods change fast!</Text>
            </View>
          ) : (
            matches.map(match => {
              const moodData = MOODS.find(m => m.id === match.mood);
              return (
                <View key={match.id} style={styles.matchCard}>
                  <View style={[styles.matchAvatar, { backgroundColor: moodData?.color || '#ccc' }]}>
                    <Text style={styles.matchAvatarText}>{match.avatar}</Text>
                  </View>
                  <View style={styles.matchInfo}>
                    <Text style={styles.matchName}>{match.displayName}</Text>
                    <Text style={styles.matchMood}>{moodData?.emoji} {moodData?.label} mood</Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.connectBtn, { backgroundColor: moodData?.color || '#FF4458' }]}
                    onPress={() => connectWithMatch(match)}>
                    <Text style={styles.connectBtnText}>Connect</Text>
                  </TouchableOpacity>
                </View>
              );
            })
          )}
        </>
      )}
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { backgroundColor: '#fff', padding: 20, paddingTop: 56, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  title: { fontSize: 24, fontWeight: '800', color: '#111', marginBottom: 6 },
  subtitle: { fontSize: 14, color: '#666', lineHeight: 22 },
  currentMoodCard: { margin: 16, borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 2 },
  currentMoodEmoji: { fontSize: 36 },
  currentMoodInfo: { flex: 1 },
  currentMoodLabel: { fontSize: 12, color: '#888', fontWeight: '600' },
  currentMoodName: { fontSize: 20, fontWeight: '800' },
  clearMoodBtn: { backgroundColor: '#f5f5f5', borderRadius: 12, paddingVertical: 8, paddingHorizontal: 14 },
  clearMoodText: { fontSize: 13, color: '#666', fontWeight: '600' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#333', paddingHorizontal: 16, marginTop: 16, marginBottom: 12 },
  moodsGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, gap: 8 },
  moodCard: { width: '47%', borderRadius: 16, padding: 16, alignItems: 'center', borderWidth: 1.5, position: 'relative' },
  moodCardSelected: { borderWidth: 2.5 },
  moodEmoji: { fontSize: 32, marginBottom: 8 },
  moodLabel: { fontSize: 14, fontWeight: '700' },
  selectedDot: { position: 'absolute', top: 8, right: 8, width: 10, height: 10, borderRadius: 5 },
  emptyMatches: { alignItems: 'center', padding: 40 },
  emptyMatchesEmoji: { fontSize: 48, marginBottom: 12 },
  emptyMatchesText: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 6 },
  emptyMatchesSub: { fontSize: 14, color: '#888', textAlign: 'center' },
  matchCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, padding: 16, marginHorizontal: 16, marginBottom: 10, gap: 12, borderWidth: 1, borderColor: '#f0f0f0' },
  matchAvatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  matchAvatarText: { color: '#fff', fontWeight: '700', fontSize: 20 },
  matchInfo: { flex: 1 },
  matchName: { fontSize: 15, fontWeight: '700', color: '#333', marginBottom: 4 },
  matchMood: { fontSize: 13, color: '#888' },
  connectBtn: { borderRadius: 12, paddingVertical: 8, paddingHorizontal: 16 },
  connectBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
});
