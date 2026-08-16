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
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Alert,
} from 'react-native';
import { auth, firestore } from '../firebaseConfig';

const QUESTIONS = [
  { id: 'q1', question: 'What energizes you most?', options: ['Deep conversations', 'Adventures & new places', 'Creating things', 'Relaxing at home'] },
  { id: 'q2', question: 'Your ideal Friday night?', options: ['Cozy night in', 'Party with friends', 'Date night out', 'Exploring somewhere new'] },
  { id: 'q3', question: 'How do you handle conflict?', options: ['Talk it out immediately', 'Need time to think', 'Avoid it', 'Direct and honest'] },
  { id: 'q4', question: 'What matters most in a connection?', options: ['Emotional depth', 'Shared humor', 'Physical attraction', 'Common values'] },
  { id: 'q5', question: 'Your communication style?', options: ['Lots of texting', 'Calls & voice', 'In person only', 'Quality over quantity'] },
];

export default function Chemistry() {
  const user = auth.currentUser;
  const [step, setStep] = useState<'intro' | 'quiz' | 'waiting' | 'matches'>('intro');
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [matches, setMatches] = useState<any[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [myProfileId, setMyProfileId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    // Check if user already has a chemistry profile
    const q = query(collection(firestore, 'chemistryProfiles'), where('userId', '==', user.uid));
    const unsub = onSnapshot(q, (snap) => {
      if (!snap.empty) {
        setMyProfileId(snap.docs[0].id);
        setStep('waiting');
        findMatches(snap.docs[0].data().answers);
      }
    });
    return () => unsub();
  }, [user]);

  const findMatches = async (myAnswers: Record<string, string>) => {
    if (!user) return;
    setLoadingMatches(true);
    try {
      const snap = await getDocs(collection(firestore, 'chemistryProfiles'));
      const allProfiles = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter((p: any) => p.userId !== user.uid);

      // Score compatibility
      const scored = allProfiles.map((p: any) => {
        let score = 0;
        QUESTIONS.forEach(q => {
          if (myAnswers[q.id] === p.answers[q.id]) score++;
        });
        return { ...p, score, compatibility: Math.round((score / QUESTIONS.length) * 100) };
      });

      // Sort by compatibility
      scored.sort((a, b) => b.score - a.score);
      setMatches(scored.slice(0, 10));
      if (scored.length > 0) setStep('matches');
    } catch (e) {
      console.error('findMatches:', e);
    } finally {
      setLoadingMatches(false);
    }
  };

  const handleAnswer = (answer: string) => {
    const q = QUESTIONS[currentQ];
    const newAnswers = { ...answers, [q.id]: answer };
    setAnswers(newAnswers);
    if (currentQ < QUESTIONS.length - 1) {
      setCurrentQ(currentQ + 1);
    } else {
      submitProfile(newAnswers);
    }
  };

  const submitProfile = async (finalAnswers: Record<string, string>) => {
    if (!user) return;
    setSubmitting(true);
    try {
      await addDoc(collection(firestore, 'chemistryProfiles'), {
        userId: user.uid,
        displayName: user.displayName || 'Anon',
        avatar: user.displayName?.[0]?.toUpperCase() || 'A',
        answers: finalAnswers,
        timestamp: serverTimestamp(),
      });
      setStep('waiting');
    } catch (e) {
      console.error('submitProfile:', e);
      Alert.alert('Error', 'Could not submit. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetProfile = async () => {
    if (!myProfileId) return;
    try {
      await deleteDoc(doc(firestore, 'chemistryProfiles', myProfileId));
      setMyProfileId(null);
      setAnswers({});
      setCurrentQ(0);
      setMatches([]);
      setStep('intro');
    } catch (e) {
      Alert.alert('Error', 'Could not reset. Please try again.');
    }
  };

  const connectWithMatch = async (match: any) => {
    if (!user) return;
    try {
      const convoId = [user.uid, match.userId].sort().join('_');
      const convoRef = doc(firestore, 'conversations', convoId);
      const { getDoc } = await import('firebase/firestore');
      const snap = await getDoc(convoRef);
      if (!snap.exists()) {
        await setDoc(convoRef, {
          participants: [user.uid, match.userId],
          participantNames: { [user.uid]: user.displayName || 'You', [match.userId]: match.displayName },
          type: 'social',
          lastMessage: `🧪 You have ${match.compatibility}% chemistry! Say hello 👋`,
          lastMessageTime: serverTimestamp(),
          unreadCount: { [user.uid]: 0, [match.userId]: 1 },
          createdAt: serverTimestamp(),
        });
      }
      Alert.alert('🧪 Connected!', `You have ${match.compatibility}% chemistry with ${match.displayName}! A chat has been opened.`);
    } catch (e) {
      Alert.alert('Error', 'Could not connect. Please try again.');
    }
  };

  // Intro screen
  if (step === 'intro') {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>🧪 Chemistry Pulse</Text>
          <Text style={styles.subtitle}>Match on soul and style — answer 5 quick questions and we'll find your most compatible people.</Text>
        </View>
        <View style={styles.introCard}>
          <Text style={styles.introEmoji}>🧪</Text>
          <Text style={styles.introHeading}>How it works</Text>
          {['Answer 5 questions about yourself', 'We match you with compatible people', 'See your compatibility score', 'Connect and start a conversation'].map((step, i) => (
            <View key={i} style={styles.introStep}>
              <View style={styles.introStepNum}><Text style={styles.introStepNumText}>{i + 1}</Text></View>
              <Text style={styles.introStepText}>{step}</Text>
            </View>
          ))}
          <TouchableOpacity style={styles.startBtn} onPress={() => setStep('quiz')}>
            <Text style={styles.startBtnText}>🚀 Start Chemistry Quiz</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Quiz screen
  if (step === 'quiz') {
    const q = QUESTIONS[currentQ];
    const progress = ((currentQ) / QUESTIONS.length) * 100;
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>🧪 Chemistry Pulse</Text>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progress}%` as any }]} />
          </View>
          <Text style={styles.progressText}>Question {currentQ + 1} of {QUESTIONS.length}</Text>
        </View>
        <ScrollView contentContainerStyle={{ padding: 20 }}>
          <Text style={styles.questionText}>{q.question}</Text>
          {q.options.map(option => (
            <TouchableOpacity
              key={option}
              style={styles.optionBtn}
              onPress={() => handleAnswer(option)}
              disabled={submitting}>
              <Text style={styles.optionBtnText}>{option}</Text>
            </TouchableOpacity>
          ))}
          {submitting && <ActivityIndicator color="#EC4899" size="large" style={{ marginTop: 20 }} />}
        </ScrollView>
      </View>
    );
  }

  // Waiting / matches screen
  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>🧪 Chemistry Pulse</Text>
        <Text style={styles.subtitle}>Your chemistry matches based on personality.</Text>
      </View>

      {loadingMatches ? (
        <View style={styles.loadingState}>
          <ActivityIndicator color="#EC4899" size="large" />
          <Text style={styles.loadingText}>Finding your matches...</Text>
        </View>
      ) : matches.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>🧪</Text>
          <Text style={styles.emptyText}>No matches yet — check back soon as more people join!</Text>
          <TouchableOpacity style={styles.resetBtn} onPress={resetProfile}>
            <Text style={styles.resetBtnText}>Retake Quiz</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <Text style={styles.matchesLabel}>Your Chemistry Matches</Text>
          {matches.map(match => (
            <View key={match.id} style={styles.matchCard}>
              <View style={[styles.matchAvatar, { backgroundColor: match.compatibility >= 80 ? '#EC4899' : match.compatibility >= 60 ? '#F97316' : '#8B5CF6' }]}>
                <Text style={styles.matchAvatarText}>{match.avatar}</Text>
              </View>
              <View style={styles.matchInfo}>
                <Text style={styles.matchName}>{match.displayName}</Text>
                <View style={styles.compatBar}>
                  <View style={[styles.compatFill, { width: `${match.compatibility}%` as any, backgroundColor: match.compatibility >= 80 ? '#EC4899' : match.compatibility >= 60 ? '#F97316' : '#8B5CF6' }]} />
                </View>
                <Text style={styles.compatText}>{match.compatibility}% chemistry</Text>
              </View>
              <TouchableOpacity
                style={[styles.connectBtn, { backgroundColor: match.compatibility >= 80 ? '#EC4899' : match.compatibility >= 60 ? '#F97316' : '#8B5CF6' }]}
                onPress={() => connectWithMatch(match)}>
                <Text style={styles.connectBtnText}>Connect</Text>
              </TouchableOpacity>
            </View>
          ))}
          <TouchableOpacity style={styles.resetBtn} onPress={resetProfile}>
            <Text style={styles.resetBtnText}>🔄 Retake Quiz</Text>
          </TouchableOpacity>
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
  introCard: { margin: 16, backgroundColor: '#fff', borderRadius: 20, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: '#f0f0f0' },
  introEmoji: { fontSize: 56, marginBottom: 16 },
  introHeading: { fontSize: 20, fontWeight: '800', color: '#111', marginBottom: 20 },
  introStep: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14, alignSelf: 'flex-start' },
  introStepNum: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#EC4899', alignItems: 'center', justifyContent: 'center' },
  introStepNumText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  introStepText: { fontSize: 15, color: '#333', fontWeight: '500' },
  startBtn: { backgroundColor: '#EC4899', borderRadius: 16, paddingVertical: 16, paddingHorizontal: 32, marginTop: 20 },
  startBtnText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  progressBar: { height: 6, backgroundColor: '#f0f0f0', borderRadius: 3, marginTop: 12, marginBottom: 6, overflow: 'hidden' },
  progressFill: { height: 6, backgroundColor: '#EC4899', borderRadius: 3 },
  progressText: { fontSize: 12, color: '#888', fontWeight: '600' },
  questionText: { fontSize: 22, fontWeight: '800', color: '#111', marginBottom: 24, lineHeight: 30 },
  optionBtn: { backgroundColor: '#fff', borderRadius: 16, padding: 18, marginBottom: 12, borderWidth: 1.5, borderColor: '#f0f0f0' },
  optionBtnText: { fontSize: 16, color: '#333', fontWeight: '600' },
  loadingState: { alignItems: 'center', paddingTop: 80 },
  loadingText: { fontSize: 15, color: '#888', marginTop: 16 },
  emptyState: { alignItems: 'center', padding: 40 },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 15, color: '#666', textAlign: 'center', marginBottom: 20, lineHeight: 22 },
  matchesLabel: { fontSize: 16, fontWeight: '700', color: '#333', paddingHorizontal: 16, marginTop: 16, marginBottom: 12 },
  matchCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, padding: 16, marginHorizontal: 16, marginBottom: 10, gap: 12, borderWidth: 1, borderColor: '#f0f0f0' },
  matchAvatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  matchAvatarText: { color: '#fff', fontWeight: '700', fontSize: 20 },
  matchInfo: { flex: 1 },
  matchName: { fontSize: 15, fontWeight: '700', color: '#333', marginBottom: 6 },
  compatBar: { height: 4, backgroundColor: '#f0f0f0', borderRadius: 2, marginBottom: 4, overflow: 'hidden' },
  compatFill: { height: 4, borderRadius: 2 },
  compatText: { fontSize: 12, color: '#888', fontWeight: '600' },
  connectBtn: { borderRadius: 12, paddingVertical: 8, paddingHorizontal: 14 },
  connectBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  resetBtn: { margin: 16, backgroundColor: '#f5f5f5', borderRadius: 12, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: '#eee' },
  resetBtnText: { fontSize: 15, color: '#555', fontWeight: '700' },
});
