import { useRouter } from 'expo-router';
import {
    addDoc,
    collection,
    getDocs,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    where,
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { auth, firestore } from '../firebaseConfig';

const DEFAULT_CHAPTERS = [
  { id: 'values', title: 'What I Value', emoji: '🌱', description: 'Core beliefs and what matters most', order: 1 },
  { id: 'life', title: 'My Life', emoji: '🌍', description: 'Background, experiences, story so far', order: 2 },
  { id: 'humor', title: 'My Humor', emoji: '😂', description: 'What makes me laugh, my comedic style', order: 3 },
  { id: 'ambitions', title: 'Ambitions', emoji: '🚀', description: 'Goals, dreams and what drives me', order: 4 },
  { id: 'fears', title: 'Fears & Growth', emoji: '💙', description: 'Honest vulnerabilities and how I grow', order: 5 },
  { id: 'love', title: 'Love & Connection', emoji: '💕', description: 'What I need and give in relationships', order: 6 },
  { id: 'quirks', title: 'My Quirks', emoji: '✨', description: 'The weird and wonderful things about me', order: 7 },
  { id: 'opinions', title: 'Hot Takes', emoji: '🔥', description: 'Opinions and stances I actually hold', order: 8 },
];

const DEFAULT_PROMPTS: Record<string, string[]> = {
  values: [
    'What do you believe that most people around you don\'t?',
    'What would you never compromise on?',
    'What does a good life look like to you?',
    'What principle guides your decisions?',
  ],
  life: [
    'What\'s a chapter of your life that shaped who you are?',
    'What\'s something you had to unlearn?',
    'What are you most proud of so far?',
    'What does your typical day look like?',
  ],
  humor: [
    'What\'s something you find funny that you probably shouldn\'t?',
    'Describe your sense of humor in three words.',
    'What\'s a joke only your closest friends would understand?',
    'What always makes you laugh no matter what?',
  ],
  ambitions: [
    'What are you building right now?',
    'Where do you want to be in 5 years?',
    'What\'s the most ambitious thing you\'ve ever done?',
    'What would you do if you knew you couldn\'t fail?',
  ],
  fears: [
    'What\'s something you\'re working through right now?',
    'What used to scare you that no longer does?',
    'What are you still figuring out about yourself?',
    'What does growth look like for you this year?',
  ],
  love: [
    'What does someone need to do to earn your trust?',
    'What\'s your love language and how do you show it?',
    'What does your ideal relationship feel like day-to-day?',
    'What have past relationships taught you?',
  ],
  quirks: [
    'What\'s something about you that surprises people?',
    'What\'s a habit you can\'t explain but won\'t give up?',
    'What\'s your most niche interest?',
    'What would your friends say is your most endearing flaw?',
  ],
  opinions: [
    'What\'s a take you hold that most people disagree with?',
    'What\'s overrated that everyone loves?',
    'What\'s underrated that nobody talks about?',
    'What hill would you die on?',
  ],
};

export default function Convo() {
  const router = useRouter();
  const user = auth.currentUser;

  const [answers, setAnswers] = useState<any[]>([]);
  const [goDeeperQuestions, setGoDeeperQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  // ── Seed default chapters and prompts if not already seeded ───────────────
  useEffect(() => {
    seedDefaultData();
  }, []);

  const seedDefaultData = async () => {
    try {
      // Check if prompts already exist
      const existing = await getDocs(query(collection(firestore, 'convoPrompts')));
      if (!existing.empty) return; // Already seeded

      setSeeding(true);
      // Seed chapters
      for (const chapter of DEFAULT_CHAPTERS) {
        await addDoc(collection(firestore, 'convoChapters'), {
          ...chapter,
          isDefault: true,
          userId: null,
          createdAt: serverTimestamp(),
        });
      }
      // Seed prompts
      for (const [chapterId, prompts] of Object.entries(DEFAULT_PROMPTS)) {
        for (let i = 0; i < prompts.length; i++) {
          await addDoc(collection(firestore, 'convoPrompts'), {
            chapterId,
            text: prompts[i],
            order: i + 1,
            active: true,
            createdAt: serverTimestamp(),
          });
        }
      }
    } catch (e) {
      console.error('seedDefaultData:', e);
    } finally {
      setSeeding(false);
    }
  };

  // ── Listen to own answers ─────────────────────────────────────────────────
  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(firestore, 'convoAnswers'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    const unsub = onSnapshot(q, (snap) => {
      setAnswers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, [user?.uid]);

  // ── Listen to Go Deeper questions received ────────────────────────────────
  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(firestore, 'convoGoDeeper'),
      where('toUserId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    const unsub = onSnapshot(q, (snap) => {
      setGoDeeperQuestions(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, [user?.uid]);

  const getAnswerForChapter = (chapterId: string) =>
    answers.filter(a => a.chapterId === chapterId);

  const getProgress = () => {
    const answered = DEFAULT_CHAPTERS.filter(c =>
      answers.some(a => a.chapterId === c.id)
    ).length;
    return { answered, total: DEFAULT_CHAPTERS.length, pct: Math.round((answered / DEFAULT_CHAPTERS.length) * 100) };
  };

  const progress = getProgress();
  const unreadGoDeeper = goDeeperQuestions.filter(q => !q.reply).length;

  if (loading || seeding) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color="#FF4458" size="large" />
        <Text style={styles.loadingText}>{seeding ? 'Setting up your Convo...' : 'Loading...'}</Text>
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
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>My Convo</Text>
          <Text style={styles.headerSub}>Let them get to know you</Text>
        </View>
        <View style={styles.headerRight}>
          {unreadGoDeeper > 0 && (
            <View style={styles.notifBadge}>
              <Text style={styles.notifBadgeText}>{unreadGoDeeper}</Text>
            </View>
          )}
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Progress */}
        <View style={styles.progressCard}>
          <View style={styles.progressTop}>
            <Text style={styles.progressTitle}>Your Convo Progress</Text>
            <Text style={styles.progressPct}>{progress.pct}%</Text>
          </View>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progress.pct}%` as any }]} />
          </View>
          <Text style={styles.progressSub}>
            {progress.answered} of {progress.total} chapters answered
            {progress.answered === 0 ? ' — Start writing to attract better matches!' : ''}
            {progress.answered === progress.total ? ' — Your Convo is complete! 🎉' : ''}
          </Text>
          {progress.answered === 0 && (
            <View style={styles.coinsHint}>
              <Text style={styles.coinsHintText}>🪙 Earn up to 260 coins by completing your Convo!</Text>
            </View>
          )}
        </View>

        {/* Go Deeper Inbox */}
        {goDeeperQuestions.length > 0 && (
          <TouchableOpacity
            style={[styles.inboxCard, unreadGoDeeper > 0 && styles.inboxCardUnread]}
            onPress={() => router.push('/convo-deeper-inbox' as any)}>
            <Text style={styles.inboxEmoji}>💬</Text>
            <View style={styles.inboxInfo}>
              <Text style={styles.inboxTitle}>Go Deeper Inbox</Text>
              <Text style={styles.inboxSub}>
                {unreadGoDeeper > 0
                  ? `${unreadGoDeeper} unanswered question${unreadGoDeeper > 1 ? 's' : ''} waiting`
                  : `${goDeeperQuestions.length} question${goDeeperQuestions.length > 1 ? 's' : ''} received`}
              </Text>
            </View>
            {unreadGoDeeper > 0 && (
              <View style={styles.inboxBadge}>
                <Text style={styles.inboxBadgeText}>{unreadGoDeeper}</Text>
              </View>
            )}
            <Text style={styles.inboxArrow}>→</Text>
          </TouchableOpacity>
        )}

        {/* Chapters */}
        <Text style={styles.sectionTitle}>Chapters</Text>
        {DEFAULT_CHAPTERS.map(chapter => {
          const chapterAnswers = getAnswerForChapter(chapter.id);
          const promptCount = DEFAULT_PROMPTS[chapter.id]?.length || 0;
          const isStarted = chapterAnswers.length > 0;
          const isComplete = chapterAnswers.length >= promptCount;

          return (
            <TouchableOpacity
              key={chapter.id}
              style={[styles.chapterCard, isStarted && styles.chapterCardStarted, isComplete && styles.chapterCardComplete]}
              onPress={() => router.push({ pathname: '/convo-compose', params: { chapterId: chapter.id, chapterTitle: chapter.title, chapterEmoji: chapter.emoji } } as any)}
              activeOpacity={0.85}>
              <View style={styles.chapterLeft}>
                <View style={[styles.chapterEmoji, isComplete && styles.chapterEmojiComplete]}>
                  <Text style={styles.chapterEmojiText}>{chapter.emoji}</Text>
                </View>
                <View style={styles.chapterInfo}>
                  <Text style={styles.chapterTitle}>{chapter.title}</Text>
                  <Text style={styles.chapterDesc}>{chapter.description}</Text>
                  <Text style={styles.chapterCount}>
                    {chapterAnswers.length}/{promptCount} answered
                    {isComplete ? ' ✓' : ''}
                  </Text>
                </View>
              </View>
              <View style={styles.chapterRight}>
                {isComplete ? (
                  <View style={styles.completeBadge}>
                    <Text style={styles.completeBadgeText}>✓</Text>
                  </View>
                ) : isStarted ? (
                  <View style={styles.inProgressBadge}>
                    <Text style={styles.inProgressBadgeText}>→</Text>
                  </View>
                ) : (
                  <View style={styles.startBadge}>
                    <Text style={styles.startBadgeText}>Start</Text>
                  </View>
                )}
                {!isStarted && (
                  <Text style={styles.coinReward}>+10 🪙</Text>
                )}
              </View>
            </TouchableOpacity>
          );
        })}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f5f5f5' },
  loadingText: { marginTop: 16, fontSize: 15, color: '#888' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 56, paddingBottom: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  backBtn: { fontSize: 24, color: '#FF4458', fontWeight: '700', marginRight: 12 },
  headerCenter: { flex: 1 },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#111' },
  headerSub: { fontSize: 13, color: '#888', marginTop: 2 },
  headerRight: { width: 32, alignItems: 'flex-end' },
  notifBadge: { backgroundColor: '#FF4458', borderRadius: 10, minWidth: 20, height: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  notifBadgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  progressCard: { backgroundColor: '#fff', margin: 16, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#f0f0f0' },
  progressTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  progressTitle: { fontSize: 15, fontWeight: '700', color: '#111' },
  progressPct: { fontSize: 22, fontWeight: '800', color: '#FF4458' },
  progressBar: { height: 8, backgroundColor: '#f0f0f0', borderRadius: 4, overflow: 'hidden', marginBottom: 8 },
  progressFill: { height: 8, backgroundColor: '#FF4458', borderRadius: 4 },
  progressSub: { fontSize: 13, color: '#888', lineHeight: 20 },
  coinsHint: { marginTop: 12, backgroundColor: '#FFF0F0', borderRadius: 12, padding: 10 },
  coinsHintText: { fontSize: 13, color: '#FF4458', fontWeight: '600', textAlign: 'center' },
  inboxCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', marginHorizontal: 16, marginBottom: 16, borderRadius: 16, padding: 16, gap: 12, borderWidth: 1, borderColor: '#f0f0f0' },
  inboxCardUnread: { borderColor: '#FF4458', backgroundColor: '#FFF8F8' },
  inboxEmoji: { fontSize: 28 },
  inboxInfo: { flex: 1 },
  inboxTitle: { fontSize: 15, fontWeight: '700', color: '#111', marginBottom: 2 },
  inboxSub: { fontSize: 13, color: '#888' },
  inboxBadge: { backgroundColor: '#FF4458', borderRadius: 10, minWidth: 22, height: 22, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  inboxBadgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  inboxArrow: { fontSize: 18, color: '#FF4458', fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#333', paddingHorizontal: 16, marginBottom: 12 },
  chapterCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', marginHorizontal: 16, marginBottom: 10, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#f0f0f0' },
  chapterCardStarted: { borderColor: '#FFD0D0' },
  chapterCardComplete: { borderColor: '#FF4458', backgroundColor: '#FFF8F8' },
  chapterLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 },
  chapterEmoji: { width: 52, height: 52, borderRadius: 16, backgroundColor: '#f5f5f5', alignItems: 'center', justifyContent: 'center' },
  chapterEmojiComplete: { backgroundColor: '#FFF0F0' },
  chapterEmojiText: { fontSize: 26 },
  chapterInfo: { flex: 1 },
  chapterTitle: { fontSize: 15, fontWeight: '700', color: '#111', marginBottom: 3 },
  chapterDesc: { fontSize: 12, color: '#888', lineHeight: 18, marginBottom: 4 },
  chapterCount: { fontSize: 12, color: '#FF4458', fontWeight: '600' },
  chapterRight: { alignItems: 'center', gap: 6, marginLeft: 8 },
  completeBadge: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#FF4458', alignItems: 'center', justifyContent: 'center' },
  completeBadgeText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  inProgressBadge: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#FFF0F0', borderWidth: 1, borderColor: '#FF4458', alignItems: 'center', justifyContent: 'center' },
  inProgressBadgeText: { color: '#FF4458', fontWeight: '800', fontSize: 16 },
  startBadge: { borderRadius: 12, backgroundColor: '#FF4458', paddingVertical: 6, paddingHorizontal: 12 },
  startBadgeText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  coinReward: { fontSize: 11, color: '#FF8C00', fontWeight: '700' },
});