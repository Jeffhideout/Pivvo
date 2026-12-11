import { useLocalSearchParams, useRouter } from 'expo-router';
import {
    addDoc,
    collection,
    doc,
    getDocs,
    increment,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    updateDoc,
    where
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { auth, firestore } from '../firebaseConfig';

const CHAPTERS = [
  { id: 'values', title: 'What I Value', emoji: '🌱' },
  { id: 'life', title: 'My Life', emoji: '🌍' },
  { id: 'humor', title: 'My Humor', emoji: '😂' },
  { id: 'ambitions', title: 'Ambitions', emoji: '🚀' },
  { id: 'fears', title: 'Fears & Growth', emoji: '💙' },
  { id: 'love', title: 'Love & Connection', emoji: '💕' },
  { id: 'quirks', title: 'My Quirks', emoji: '✨' },
  { id: 'opinions', title: 'Hot Takes', emoji: '🔥' },
];

export default function ConvoView() {
  const router = useRouter();
  const { userId, displayName } = useLocalSearchParams<{ userId: string; displayName: string }>();
  const user = auth.currentUser;

  const [answers, setAnswers] = useState<any[]>([]);
  const [myAnswers, setMyAnswers] = useState<any[]>([]);
  const [isMatched, setIsMatched] = useState(false);
  const [activeChapter, setActiveChapter] = useState('values');
  const [loading, setLoading] = useState(true);
  const [goDeeperActive, setGoDeeperActive] = useState<string | null>(null);
  const [goDeeperText, setGoDeeperText] = useState('');
  const [sendingGoDeeper, setSendingGoDeeper] = useState(false);
  const [myCoins, setMyCoins] = useState(0);
  const [sentGoDeepers, setSentGoDeepers] = useState<string[]>([]);

  // ── Check if matched ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!user || !userId) return;
    const checkMatch = async () => {
      try {
        const snap = await getDocs(
          query(
            collection(firestore, 'matches'),
            where('users', 'array-contains', user.uid)
          )
        );
        const matched = snap.docs.some(d => {
          const users = d.data().users || [];
          return users.includes(userId) && d.data().status === 'matched';
        });
        setIsMatched(matched);
      } catch (e) { console.error('checkMatch:', e); }
    };
    checkMatch();
  }, [user?.uid, userId]);

  // ── Load target user's public + matched answers ───────────────────────────
  useEffect(() => {
    if (!userId) return;
    const isOwnProfile = user?.uid === userId;
    const visibilities = isMatched ? ['public', 'matched'] : ['public'];
    const answersRef = collection(firestore, 'convoAnswers');
    const q = isOwnProfile
      ? query(answersRef, where('userId', '==', userId), orderBy('createdAt', 'asc'))
      : query(
          answersRef,
          where('userId', '==', userId),
          where('visibility', 'in', visibilities),
          orderBy('createdAt', 'asc')
        );
    const unsub = onSnapshot(q, (snap) => {
      const all = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setAnswers(isOwnProfile ? all : all.filter((a: any) => visibilities.includes(a.visibility)));
      setLoading(false);
    });
    return () => unsub();
  }, [user?.uid, userId, isMatched]);

  // ── Load my own answers for reciprocity check ─────────────────────────────
  useEffect(() => {
    if (!user) return;
    const q = query(collection(firestore, 'convoAnswers'), where('userId', '==', user.uid));
    const unsub = onSnapshot(q, (snap) => {
      setMyAnswers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, [user?.uid]);

  // ── Load my coins ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!user) return;
    const unsub = onSnapshot(doc(firestore, 'users', user.uid), (snap) => {
      setMyCoins(snap.data()?.coins || 0);
    });
    return () => unsub();
  }, [user?.uid]);

  // ── Load Go Deepers I already sent ───────────────────────────────────────
  useEffect(() => {
    if (!user || !userId) return;
    const q = query(
      collection(firestore, 'convoGoDeeper'),
      where('fromUserId', '==', user.uid),
      where('toUserId', '==', userId)
    );
    const unsub = onSnapshot(q, (snap) => {
      setSentGoDeepers(snap.docs.map(d => d.data().answerId));
    });
    return () => unsub();
  }, [user?.uid, userId]);

  const getChapterAnswers = (chapterId: string) =>
    answers.filter((a: any) => a.chapterId === chapterId);

  const hasIAnsweredChapter = (chapterId: string) =>
    myAnswers.some((a: any) => a.chapterId === chapterId);

  const handleGoDeeper = async (answer: any) => {
    if (!goDeeperText.trim()) {
      Alert.alert('Empty Question', 'Write your follow-up question first!');
      return;
    }
    if (!user) return;

    if (myCoins < 1) {
      Alert.alert(
        '🪙 Not Enough Coins',
        'You need 1 coin to Go Deeper. Earn more coins in the Coins section!',
        [
          { text: 'Get Coins', onPress: () => router.push('/coins' as any) },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
      return;
    }

    setSendingGoDeeper(true);
    try {
      // Deduct 1 coin
      await updateDoc(doc(firestore, 'users', user.uid), { coins: increment(-1) });

      // Create Go Deeper doc
      await addDoc(collection(firestore, 'convoGoDeeper'), {
        fromUserId: user.uid,
        fromDisplayName: user.displayName || 'Someone',
        toUserId: userId,
        answerId: answer.id,
        promptText: answer.promptText,
        answerText: answer.answerText,
        question: goDeeperText.trim(),
        coinsCost: 1,
        reply: null,
        createdAt: serverTimestamp(),
        repliedAt: null,
      });

      // Notify answer owner
      await addDoc(collection(firestore, 'notifications'), {
        recipientId: userId,
        senderId: user.uid,
        senderName: user.displayName || 'Someone',
        type: 'go_deeper',
        message: `${user.displayName || 'Someone'} went deeper on your answer! 💬`,
        read: false,
        timestamp: serverTimestamp(),
      });

      // Award 2 coins to answer owner for receiving a Go Deeper
      const ownerRef = doc(firestore, 'users', userId);
      await updateDoc(ownerRef, { coins: increment(2) });

      setGoDeeperActive(null);
      setGoDeeperText('');
      Alert.alert('💬 Sent!', `Your question has been sent to ${displayName}! They'll earn 2 coins for replying.`);
    } catch (e) {
      console.error('handleGoDeeper:', e);
      Alert.alert('Error', 'Could not send question. Please try again.');
    } finally {
      setSendingGoDeeper(false);
    }
  };

  const handleLike = () => {
    Alert.alert('💘 Like Sent!', `You liked ${displayName}'s profile! If they like you back, it's a match.`);
    router.back();
  };

  const handlePass = () => {
    router.back();
  };

  const chaptersWithAnswers = CHAPTERS.filter(c => getChapterAnswers(c.id).length > 0);
  const activeChapterData = CHAPTERS.find(c => c.id === activeChapter);
  const activeAnswers = getChapterAnswers(activeChapter);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color="#FF4458" size="large" />
        <Text style={styles.loadingText}>Loading Convo...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backBtn}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <View style={styles.headerAvatar}>
            <Text style={styles.headerAvatarText}>
              {(displayName || '?')[0].toUpperCase()}
            </Text>
          </View>
          <View>
            <Text style={styles.headerName}>{displayName}'s Convo</Text>
            <Text style={styles.headerSub}>
              {isMatched ? '💘 Matched · Deep answers unlocked' : `${answers.length} answers · Match to unlock more`}
            </Text>
          </View>
        </View>
        <View style={styles.coinsBadge}>
          <Text style={styles.coinsBadgeText}>🪙 {myCoins}</Text>
        </View>
      </View>

      {/* Empty state */}
      {answers.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>📝</Text>
          <Text style={styles.emptyTitle}>{displayName} hasn't written their Convo yet</Text>
          <Text style={styles.emptySub}>Check back later or connect via chat!</Text>
          <TouchableOpacity style={styles.likeBtn} onPress={handleLike}>
            <Text style={styles.likeBtnText}>💘 Like Profile</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          {/* Chapter tabs */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chapterTabs}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
            {chaptersWithAnswers.map(chapter => (
              <TouchableOpacity
                key={chapter.id}
                style={[styles.chapterTab, activeChapter === chapter.id && styles.chapterTabActive]}
                onPress={() => setActiveChapter(chapter.id)}>
                <Text style={styles.chapterTabEmoji}>{chapter.emoji}</Text>
                <Text style={[styles.chapterTabText, activeChapter === chapter.id && styles.chapterTabTextActive]}>
                  {chapter.title}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Answers */}
          <ScrollView style={styles.answersScroll} showsVerticalScrollIndicator={false}>
            <View style={styles.chapterHeader}>
              <Text style={styles.chapterHeaderEmoji}>{activeChapterData?.emoji}</Text>
              <Text style={styles.chapterHeaderTitle}>{activeChapterData?.title}</Text>
            </View>

            {activeAnswers.length === 0 ? (
              <View style={styles.noAnswers}>
                <Text style={styles.noAnswersText}>No answers in this chapter yet.</Text>
              </View>
            ) : (
              activeAnswers.map((answer: any) => {
                const alreadySent = sentGoDeepers.includes(answer.id);
                const isGoDeeperOpen = goDeeperActive === answer.id;
                const iHaveAnsweredThis = hasIAnsweredChapter(answer.chapterId);

                return (
                  <View key={answer.id} style={styles.answerCard}>
                    {/* Prompt */}
                    <Text style={styles.answerPrompt}>{answer.promptText}</Text>

                    {/* Answer */}
                    <Text style={styles.answerText}>{answer.answerText}</Text>

                    {/* Visibility badge */}
                    <View style={styles.answerFooter}>
                      <View style={[styles.visBadge,
                        answer.visibility === 'public' && { backgroundColor: '#E8F5E9' },
                        answer.visibility === 'matched' && { backgroundColor: '#FFF0F0' },
                      ]}>
                        <Text style={[styles.visBadgeText,
                          answer.visibility === 'public' && { color: '#22C55E' },
                          answer.visibility === 'matched' && { color: '#FF4458' },
                        ]}>
                          {answer.visibility === 'public' ? '🌍 Public' : '💘 Matched'}
                        </Text>
                      </View>

                      {/* Go Deeper button */}
                      {!alreadySent && (
                        <TouchableOpacity
                          style={styles.goDeeperBtn}
                          onPress={() => {
                            if (isGoDeeperOpen) {
                              setGoDeeperActive(null);
                              setGoDeeperText('');
                            } else {
                              setGoDeeperActive(answer.id);
                              setGoDeeperText('');
                            }
                          }}>
                          <Text style={styles.goDeeperBtnText}>
                            {isGoDeeperOpen ? '✕ Cancel' : '💬 Go Deeper · 1🪙'}
                          </Text>
                        </TouchableOpacity>
                      )}

                      {alreadySent && (
                        <View style={styles.sentBadge}>
                          <Text style={styles.sentBadgeText}>✓ Question sent</Text>
                        </View>
                      )}
                    </View>

                    {/* Reciprocity hint */}
                    {!iHaveAnsweredThis && !isGoDeeperOpen && (
                      <TouchableOpacity
                        style={styles.reciprocityHint}
                        onPress={() => router.push({
                          pathname: '/convo-compose',
                          params: { chapterId: answer.chapterId, chapterTitle: activeChapterData?.title, chapterEmoji: activeChapterData?.emoji }
                        } as any)}>
                        <Text style={styles.reciprocityHintText}>
                          ✍️ Answer {activeChapterData?.title} yourself to show mutual interest
                        </Text>
                      </TouchableOpacity>
                    )}

                    {/* Go Deeper input */}
                    {isGoDeeperOpen && (
                      <View style={styles.goDeeperInput}>
                        <Text style={styles.goDeeperLabel}>
                          Ask a follow-up question about this answer (costs 1 🪙)
                        </Text>
                        <TextInput
                          style={styles.goDeeperTextInput}
                          placeholder="What do you want to know more about?"
                          placeholderTextColor="#999"
                          value={goDeeperText}
                          onChangeText={setGoDeeperText}
                          multiline
                          maxLength={200}
                          autoFocus
                        />
                        <View style={styles.goDeeperActions}>
                          <TouchableOpacity
                            style={styles.goDeeperCancel}
                            onPress={() => { setGoDeeperActive(null); setGoDeeperText(''); }}>
                            <Text style={styles.goDeeperCancelText}>Cancel</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[styles.goDeeperSend, sendingGoDeeper && { opacity: 0.6 }]}
                            onPress={() => handleGoDeeper(answer)}
                            disabled={sendingGoDeeper}>
                            {sendingGoDeeper
                              ? <ActivityIndicator color="#fff" size="small" />
                              : <Text style={styles.goDeeperSendText}>Send · 1🪙</Text>}
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}
                  </View>
                );
              })
            )}

            {/* Locked matched answers hint */}
            {!isMatched && (
              <View style={styles.lockedCard}>
                <Text style={styles.lockedEmoji}>💘</Text>
                <Text style={styles.lockedTitle}>More answers are waiting</Text>
                <Text style={styles.lockedSub}>
                  {displayName} has deeper answers that unlock when you match.
                </Text>
              </View>
            )}

            <View style={{ height: 120 }} />
          </ScrollView>
        </>
      )}

      {/* Like / Pass buttons */}
      <View style={styles.actionBar}>
        <TouchableOpacity style={styles.passBtn} onPress={handlePass}>
          <Text style={styles.passBtnText}>✕ Pass</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.likeBarBtn} onPress={handleLike}>
          <Text style={styles.likeBarBtnText}>💘 Like</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f5f5f5' },
  loadingText: { marginTop: 16, fontSize: 15, color: '#888' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 56, paddingBottom: 14, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0', gap: 12 },
  backBtn: { fontSize: 24, color: '#FF4458', fontWeight: '700' },
  headerInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FF4458', alignItems: 'center', justifyContent: 'center' },
  headerAvatarText: { color: '#fff', fontWeight: '700', fontSize: 18 },
  headerName: { fontSize: 15, fontWeight: '800', color: '#111' },
  headerSub: { fontSize: 12, color: '#888', marginTop: 2 },
  coinsBadge: { backgroundColor: '#FFF0F0', borderRadius: 12, paddingVertical: 6, paddingHorizontal: 10, borderWidth: 1, borderColor: '#FFD0D0' },
  coinsBadgeText: { fontSize: 13, fontWeight: '700', color: '#FF4458' },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyEmoji: { fontSize: 56, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#333', marginBottom: 8, textAlign: 'center' },
  emptySub: { fontSize: 14, color: '#888', textAlign: 'center', marginBottom: 24 },
  likeBtn: { backgroundColor: '#FF4458', borderRadius: 20, paddingVertical: 14, paddingHorizontal: 32 },
  likeBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  chapterTabs: { backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0', maxHeight: 56 },
  chapterTab: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 20, backgroundColor: '#f5f5f5' },
  chapterTabActive: { backgroundColor: '#FF4458' },
  chapterTabEmoji: { fontSize: 16 },
  chapterTabText: { fontSize: 13, fontWeight: '600', color: '#555' },
  chapterTabTextActive: { color: '#fff' },
  answersScroll: { flex: 1 },
  chapterHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16, paddingBottom: 8 },
  chapterHeaderEmoji: { fontSize: 26 },
  chapterHeaderTitle: { fontSize: 18, fontWeight: '800', color: '#111' },
  noAnswers: { padding: 40, alignItems: 'center' },
  noAnswersText: { fontSize: 15, color: '#888' },
  answerCard: { backgroundColor: '#fff', marginHorizontal: 16, marginBottom: 12, borderRadius: 20, padding: 18, borderWidth: 1, borderColor: '#f0f0f0' },
  answerPrompt: { fontSize: 13, fontWeight: '700', color: '#FF4458', marginBottom: 8, lineHeight: 18 },
  answerText: { fontSize: 15, color: '#111', lineHeight: 24, marginBottom: 12 },
  answerFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  visBadge: { borderRadius: 8, paddingVertical: 4, paddingHorizontal: 8 },
  visBadgeText: { fontSize: 11, fontWeight: '700' },
  goDeeperBtn: { backgroundColor: '#FFF0F0', borderRadius: 12, paddingVertical: 7, paddingHorizontal: 12, borderWidth: 1, borderColor: '#FFD0D0' },
  goDeeperBtnText: { fontSize: 12, color: '#FF4458', fontWeight: '700' },
  sentBadge: { backgroundColor: '#E8F5E9', borderRadius: 10, paddingVertical: 5, paddingHorizontal: 10 },
  sentBadgeText: { fontSize: 12, color: '#22C55E', fontWeight: '700' },
  reciprocityHint: { marginTop: 10, backgroundColor: '#FFF8F8', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#FFE0E0' },
  reciprocityHintText: { fontSize: 12, color: '#FF4458', lineHeight: 18 },
  goDeeperInput: { marginTop: 12, backgroundColor: '#FFF8F8', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#FFD0D0' },
  goDeeperLabel: { fontSize: 12, fontWeight: '600', color: '#FF4458', marginBottom: 8 },
  goDeeperTextInput: { fontSize: 14, color: '#333', lineHeight: 22, minHeight: 70, textAlignVertical: 'top', backgroundColor: '#fff', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: '#FFE0E0' },
  goDeeperActions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  goDeeperCancel: { flex: 1, backgroundColor: '#f5f5f5', borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  goDeeperCancelText: { fontSize: 13, color: '#666', fontWeight: '600' },
  goDeeperSend: { flex: 1, backgroundColor: '#FF4458', borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  goDeeperSendText: { fontSize: 13, color: '#fff', fontWeight: '700' },
  lockedCard: { margin: 16, backgroundColor: '#FFF0F0', borderRadius: 20, padding: 20, alignItems: 'center', borderWidth: 1, borderColor: '#FFD0D0' },
  lockedEmoji: { fontSize: 36, marginBottom: 10 },
  lockedTitle: { fontSize: 16, fontWeight: '700', color: '#FF4458', marginBottom: 6 },
  lockedSub: { fontSize: 13, color: '#888', textAlign: 'center', lineHeight: 20 },
  actionBar: { flexDirection: 'row', gap: 12, padding: 16, paddingBottom: 32, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#f0f0f0' },
  passBtn: { flex: 1, backgroundColor: '#f5f5f5', borderRadius: 20, paddingVertical: 16, alignItems: 'center', borderWidth: 1, borderColor: '#eee' },
  passBtnText: { fontSize: 16, fontWeight: '700', color: '#888' },
  likeBarBtn: { flex: 2, backgroundColor: '#FF4458', borderRadius: 20, paddingVertical: 16, alignItems: 'center' },
  likeBarBtnText: { fontSize: 16, fontWeight: '700', color: '#fff' },
});
