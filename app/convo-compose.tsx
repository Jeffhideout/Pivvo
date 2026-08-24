import { useLocalSearchParams, useRouter } from 'expo-router';
import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    getDocs,
    increment,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    updateDoc,
    where,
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

const VISIBILITY_OPTIONS = [
  { key: 'public', label: 'Public', emoji: '🌍', desc: 'Everyone can see this' },
  { key: 'matched', label: 'Matched Only', emoji: '💘', desc: 'Only people you match with' },
  { key: 'private', label: 'Private', emoji: '🔒', desc: 'Only you can see this' },
];

export default function ConvoCompose() {
  const router = useRouter();
  const { chapterId, chapterTitle, chapterEmoji } = useLocalSearchParams<{
    chapterId: string;
    chapterTitle: string;
    chapterEmoji: string;
  }>();
  const user = auth.currentUser;

  const [prompts, setPrompts] = useState<any[]>([]);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [activePromptId, setActivePromptId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'matched' | 'private'>('public');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  // ── Load prompts for this chapter ─────────────────────────────────────────
  useEffect(() => {
    if (!chapterId) return;
    const q = query(
      collection(firestore, 'convoPrompts'),
      where('chapterId', '==', chapterId),
      where('active', '==', true),
      orderBy('order', 'asc')
    );
    const unsub = onSnapshot(q, (snap) => {
      setPrompts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, [chapterId]);

  // ── Load existing answers ─────────────────────────────────────────────────
  useEffect(() => {
    if (!user || !chapterId) return;
    const q = query(
      collection(firestore, 'convoAnswers'),
      where('userId', '==', user.uid),
      where('chapterId', '==', chapterId)
    );
    const unsub = onSnapshot(q, (snap) => {
      const map: Record<string, any> = {};
      snap.docs.forEach(d => {
        const data = d.data();
        map[data.promptId] = { id: d.id, ...data };
      });
      setAnswers(map);
    });
    return () => unsub();
  }, [user?.uid, chapterId]);

  const openPrompt = (prompt: any) => {
    setActivePromptId(prompt.id);
    const existing = answers[prompt.id];
    setDraftText(existing?.answerText || '');
    setVisibility(existing?.visibility || 'public');
  };

  const closePrompt = () => {
    setActivePromptId(null);
    setDraftText('');
    setVisibility('public');
  };

  const saveAnswer = async () => {
    if (!draftText.trim()) {
      Alert.alert('Empty Answer', 'Write something before saving!');
      return;
    }
    if (!user || !activePromptId) return;

    setSaving(true);
    const activePrompt = prompts.find(p => p.id === activePromptId);
    const existing = answers[activePromptId];

    try {
      if (existing) {
        // Update existing answer
        await updateDoc(doc(firestore, 'convoAnswers', existing.id), {
          answerText: draftText.trim(),
          visibility,
          updatedAt: serverTimestamp(),
        });
      } else {
        // New answer
        await addDoc(collection(firestore, 'convoAnswers'), {
          userId: user.uid,
          chapterId,
          promptId: activePromptId,
          promptText: activePrompt?.text || '',
          answerText: draftText.trim(),
          visibility,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          reactionCount: 0,
        });

        // Award coins for first answer in this chapter
        await awardCoinsForChapter();
      }

      closePrompt();
      Alert.alert('✅ Saved!', 'Your answer has been saved.');
    } catch (e) {
      console.error('saveAnswer:', e);
      Alert.alert('Error', 'Could not save answer. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const awardCoinsForChapter = async () => {
    if (!user) return;
    const taskId = `convo_chapter_${chapterId}`;
    try {
      const existing = await getDocs(
        query(
          collection(firestore, 'earnedCoins'),
          where('userId', '==', user.uid),
          where('taskId', '==', taskId)
        )
      );
      if (!existing.empty) return; // Already awarded

      await updateDoc(doc(firestore, 'users', user.uid), {
        coins: increment(10),
      });
      await addDoc(collection(firestore, 'earnedCoins'), {
        userId: user.uid,
        taskId,
        date: new Date().toDateString(),
        coins: 10,
        timestamp: serverTimestamp(),
      });

      // Notify user
      setTimeout(() => {
        Alert.alert('🪙 +10 Coins!', `You earned 10 coins for starting the ${chapterTitle} chapter!`);
      }, 500);
    } catch (e) {
      console.error('awardCoinsForChapter:', e);
    }
  };

  const deleteAnswer = (promptId: string) => {
    const existing = answers[promptId];
    if (!existing) return;
    Alert.alert('Delete Answer', 'Are you sure you want to delete this answer?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await deleteDoc(doc(firestore, 'convoAnswers', existing.id));
          } catch (e) {
            Alert.alert('Error', 'Could not delete answer.');
          }
        }
      }
    ]);
  };

  const activePrompt = prompts.find(p => p.id === activePromptId);
  const answeredCount = Object.keys(answers).length;

  // ── Answer composer modal ─────────────────────────────────────────────────
  if (activePromptId && activePrompt) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={closePrompt}>
            <Text style={styles.backBtn}>✕</Text>
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerEmoji}>{chapterEmoji}</Text>
            <Text style={styles.headerTitle}>{chapterTitle}</Text>
          </View>
          <TouchableOpacity
            style={[styles.saveBtn, saving && { opacity: 0.6 }]}
            onPress={saveAnswer}
            disabled={saving}>
            {saving
              ? <ActivityIndicator color="#fff" size="small" />
              : <Text style={styles.saveBtnText}>Save</Text>}
          </TouchableOpacity>
        </View>

        <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
          {/* Prompt */}
          <View style={styles.promptCard}>
            <Text style={styles.promptLabel}>PROMPT</Text>
            <Text style={styles.promptText}>{activePrompt.text}</Text>
          </View>

          {/* Answer input */}
          <View style={styles.answerCard}>
            <TextInput
              style={styles.answerInput}
              placeholder="Write your honest answer here..."
              placeholderTextColor="#999"
              value={draftText}
              onChangeText={setDraftText}
              multiline
              maxLength={500}
              autoFocus
            />
            <Text style={[styles.charCount, draftText.length > 450 && { color: '#FF4458' }]}>
              {draftText.length}/500
            </Text>
          </View>

          {/* Visibility */}
          <Text style={styles.sectionLabel}>Who can see this?</Text>
          <View style={styles.visibilityRow}>
            {VISIBILITY_OPTIONS.map(opt => (
              <TouchableOpacity
                key={opt.key}
                style={[styles.visibilityBtn, visibility === opt.key && styles.visibilityBtnActive]}
                onPress={() => setVisibility(opt.key as any)}>
                <Text style={styles.visibilityEmoji}>{opt.emoji}</Text>
                <Text style={[styles.visibilityLabel, visibility === opt.key && styles.visibilityLabelActive]}>
                  {opt.label}
                </Text>
                <Text style={styles.visibilityDesc}>{opt.desc}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Tips */}
          <View style={styles.tipCard}>
            <Text style={styles.tipTitle}>✨ Tips for great answers</Text>
            <Text style={styles.tipText}>• Be specific — vague answers get ignored</Text>
            <Text style={styles.tipText}>• Be honest — authenticity attracts the right people</Text>
            <Text style={styles.tipText}>• Be you — don't write what you think they want to hear</Text>
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>
      </View>
    );
  }

  // ── Prompt list for chapter ───────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backBtn}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerEmoji}>{chapterEmoji}</Text>
          <Text style={styles.headerTitle}>{chapterTitle}</Text>
        </View>
        <Text style={styles.progressLabel}>{answeredCount}/{prompts.length}</Text>
      </View>

      {loading ? (
        <ActivityIndicator color="#FF4458" size="large" style={{ marginTop: 40 }} />
      ) : (
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.chapterIntro}>
            <Text style={styles.chapterIntroText}>
              Answer the prompts below to build your {chapterTitle} chapter.
              {answeredCount === 0 ? '\n\n🪙 You\'ll earn 10 coins for your first answer!' : ''}
            </Text>
          </View>

          {prompts.map((prompt, index) => {
            const existing = answers[prompt.id];
            return (
              <View key={prompt.id} style={styles.promptItem}>
                <View style={styles.promptItemHeader}>
                  <View style={[styles.promptNum, existing && styles.promptNumAnswered]}>
                    <Text style={[styles.promptNumText, existing && styles.promptNumTextAnswered]}>
                      {existing ? '✓' : index + 1}
                    </Text>
                  </View>
                  <Text style={styles.promptItemText}>{prompt.text}</Text>
                </View>

                {existing && (
                  <View style={styles.existingAnswer}>
                    <View style={styles.existingAnswerTop}>
                      <Text style={styles.existingAnswerText} numberOfLines={3}>
                        {existing.answerText}
                      </Text>
                      <View style={[styles.visibilityTag,
                        existing.visibility === 'public' && { backgroundColor: '#E8F5E9' },
                        existing.visibility === 'matched' && { backgroundColor: '#FFF0F0' },
                        existing.visibility === 'private' && { backgroundColor: '#F5F5F5' },
                      ]}>
                        <Text style={[styles.visibilityTagText,
                          existing.visibility === 'public' && { color: '#22C55E' },
                          existing.visibility === 'matched' && { color: '#FF4458' },
                          existing.visibility === 'private' && { color: '#888' },
                        ]}>
                          {existing.visibility === 'public' ? '🌍 Public' :
                           existing.visibility === 'matched' ? '💘 Matched' : '🔒 Private'}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.existingAnswerActions}>
                      <TouchableOpacity
                        style={styles.editBtn}
                        onPress={() => openPrompt(prompt)}>
                        <Text style={styles.editBtnText}>✏️ Edit</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.deleteBtn}
                        onPress={() => deleteAnswer(prompt.id)}>
                        <Text style={styles.deleteBtnText}>🗑️ Delete</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {!existing && (
                  <TouchableOpacity
                    style={styles.answerNowBtn}
                    onPress={() => openPrompt(prompt)}>
                    <Text style={styles.answerNowBtnText}>Answer this →</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })}

          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 56, paddingBottom: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0', gap: 12 },
  backBtn: { fontSize: 22, color: '#FF4458', fontWeight: '700' },
  headerCenter: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerEmoji: { fontSize: 24 },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#111' },
  progressLabel: { fontSize: 14, fontWeight: '700', color: '#FF4458' },
  saveBtn: { backgroundColor: '#FF4458', borderRadius: 16, paddingVertical: 8, paddingHorizontal: 18 },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  chapterIntro: { margin: 16, backgroundColor: '#fff', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#f0f0f0' },
  chapterIntroText: { fontSize: 14, color: '#555', lineHeight: 22 },
  promptItem: { backgroundColor: '#fff', marginHorizontal: 16, marginBottom: 10, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#f0f0f0' },
  promptItemHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 12 },
  promptNum: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#f0f0f0', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 },
  promptNumAnswered: { backgroundColor: '#FF4458' },
  promptNumText: { fontSize: 12, fontWeight: '700', color: '#888' },
  promptNumTextAnswered: { color: '#fff' },
  promptItemText: { flex: 1, fontSize: 15, color: '#111', lineHeight: 22, fontWeight: '500' },
  existingAnswer: { backgroundColor: '#FFF8F8', borderRadius: 12, padding: 12 },
  existingAnswerTop: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  existingAnswerText: { flex: 1, fontSize: 14, color: '#333', lineHeight: 20 },
  visibilityTag: { borderRadius: 8, paddingVertical: 4, paddingHorizontal: 8, alignSelf: 'flex-start' },
  visibilityTagText: { fontSize: 11, fontWeight: '700' },
  existingAnswerActions: { flexDirection: 'row', gap: 8 },
  editBtn: { flex: 1, backgroundColor: '#fff', borderRadius: 10, paddingVertical: 8, alignItems: 'center', borderWidth: 1, borderColor: '#FFD0D0' },
  editBtnText: { fontSize: 13, color: '#FF4458', fontWeight: '600' },
  deleteBtn: { flex: 1, backgroundColor: '#fff', borderRadius: 10, paddingVertical: 8, alignItems: 'center', borderWidth: 1, borderColor: '#eee' },
  deleteBtnText: { fontSize: 13, color: '#888', fontWeight: '600' },
  answerNowBtn: { backgroundColor: '#FFF0F0', borderRadius: 12, paddingVertical: 12, alignItems: 'center', borderWidth: 1, borderColor: '#FFD0D0' },
  answerNowBtnText: { fontSize: 14, color: '#FF4458', fontWeight: '700' },
  promptCard: { margin: 16, backgroundColor: '#fff', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#f0f0f0' },
  promptLabel: { fontSize: 11, fontWeight: '700', color: '#FF4458', letterSpacing: 1, marginBottom: 8 },
  promptText: { fontSize: 18, fontWeight: '700', color: '#111', lineHeight: 26 },
  answerCard: { marginHorizontal: 16, marginBottom: 16, backgroundColor: '#fff', borderRadius: 20, padding: 16, borderWidth: 1.5, borderColor: '#FFD0D0' },
  answerInput: { fontSize: 16, color: '#333', lineHeight: 26, minHeight: 140, textAlignVertical: 'top' },
  charCount: { fontSize: 12, color: '#aaa', textAlign: 'right', marginTop: 8, fontWeight: '600' },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: '#333', paddingHorizontal: 16, marginBottom: 10 },
  visibilityRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 8, marginBottom: 20 },
  visibilityBtn: { flex: 1, backgroundColor: '#fff', borderRadius: 14, padding: 12, alignItems: 'center', borderWidth: 1.5, borderColor: '#f0f0f0' },
  visibilityBtnActive: { borderColor: '#FF4458', backgroundColor: '#FFF0F0' },
  visibilityEmoji: { fontSize: 22, marginBottom: 6 },
  visibilityLabel: { fontSize: 11, fontWeight: '700', color: '#888', marginBottom: 3, textAlign: 'center' },
  visibilityLabelActive: { color: '#FF4458' },
  visibilityDesc: { fontSize: 10, color: '#aaa', textAlign: 'center', lineHeight: 14 },
  tipCard: { marginHorizontal: 16, backgroundColor: '#FFF8F8', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#FFE0E0' },
  tipTitle: { fontSize: 13, fontWeight: '700', color: '#FF4458', marginBottom: 8 },
  tipText: { fontSize: 12, color: '#666', lineHeight: 20 },
});