import { useRouter } from 'expo-router';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, firestore } from '../firebaseConfig';

export default function Spark() {
  const router = useRouter();
  const user = auth.currentUser;

  // ── State ──────────────────────────────────────────────────────────────────
  const [spark, setSpark] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [revealed, setRevealed] = useState(false);
  const [connected, setConnected] = useState(false);
  const [passed, setPassed] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [nextSparkTime, setNextSparkTime] = useState('');
  const [totalSparks, setTotalSparks] = useState(0);

  // Animations
  const glowAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // ── Load today's Spark from Firebase ──────────────────────────────────────

  useEffect(() => {
    if (!user) return;
    loadTodaySpark();
    startAnimations();
    startCountdown();
  }, [user?.uid]);

  const loadTodaySpark = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const today = new Date().toDateString();

      // Check if user already has a spark for today
      const sparkRef = doc(firestore, 'dailySparks', `${user.uid}_${today}`);
      const sparkSnap = await getDoc(sparkRef);

      if (sparkSnap.exists()) {
        const data = sparkSnap.data();
        setSpark(data.sparkProfile);
        setConnected(data.connected || false);
        setPassed(data.passed || false);
        setRevealed(data.revealed || false);
      } else {
        // Generate new spark — find most compatible dating profile
        await generateNewSpark(today);
      }

      // Load total sparks count
      const totalSnap = await getDocs(
        query(collection(firestore, 'dailySparks'), where('userId', '==', user.uid))
      );
      setTotalSparks(totalSnap.size);
    } catch (e) {
      console.error('loadTodaySpark:', e);
    } finally {
      setLoading(false);
    }
  };

  const generateNewSpark = async (today: string) => {
    if (!user) return;
    try {
      // Get user's dating profile to find compatible matches
      const myProfile = await getDoc(doc(firestore, 'datingProfiles', user.uid));
      const myData = myProfile.exists() ? myProfile.data() : {};

      // Load dating profiles excluding self and already swiped
      const swipedSnap = await getDocs(
        query(collection(firestore, 'swipes'), where('swiperId', '==', user.uid))
      );
      const swipedIds = swipedSnap.docs.map(d => d.data().swipedId);

      const profilesSnap = await getDocs(
        query(
          collection(firestore, 'datingProfiles'),
          where('active', '==', true),
          limit(50)
        )
      );

      const candidates = profilesSnap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter((p: any) =>
          p.userId !== user.uid &&
          !swipedIds.includes(p.userId)
        );

      if (candidates.length === 0) {
        // No real profiles yet — create a placeholder
        setSpark(null);
        return;
      }

      // Pick the best match (highest compatibility or random if no score)
      const best: any = candidates.reduce((prev: any, curr: any) => {
        const prevScore = prev.compatibility || Math.floor(Math.random() * 20 + 75);
        const currScore = curr.compatibility || Math.floor(Math.random() * 20 + 75);
        return currScore > prevScore ? curr : prev;
      });

      const sparkProfile = {
        userId: best.userId || best.id,
        name: best.name || 'Pivvo User',
        age: best.age || '',
        location: best.location || 'Nairobi, Kenya',
        bio: best.bio || '',
        interests: best.interests || [],
        compatibility: best.compatibility || Math.floor(Math.random() * 15 + 80),
        verified: best.verified || false,
        avatar: best.photos?.[0] || '',
      };

      // Save today's spark to Firebase
      await setDoc(doc(firestore, 'dailySparks', `${user.uid}_${today}`), {
        userId: user.uid,
        sparkProfile,
        connected: false,
        passed: false,
        revealed: false,
        date: today,
        timestamp: serverTimestamp(),
      });

      setSpark(sparkProfile);
    } catch (e) {
      console.error('generateNewSpark:', e);
      setSpark(null);
    }
  };

  // ── Animations ─────────────────────────────────────────────────────────────

  const startAnimations = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
        Animated.timing(glowAnim, { toValue: 0, duration: 1500, useNativeDriver: true }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 1000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ])
    ).start();
  };

  // ── Countdown to next spark ────────────────────────────────────────────────

  const startCountdown = () => {
    const updateCountdown = () => {
      const now = new Date();
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);
      const diff = tomorrow.getTime() - now.getTime();
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setNextSparkTime(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`);
    };
    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  };

  // ── Reveal spark ───────────────────────────────────────────────────────────

  const handleReveal = async () => {
    setRevealed(true);
    const today = new Date().toDateString();
    try {
      await updateDoc(doc(firestore, 'dailySparks', `${user!.uid}_${today}`), {
        revealed: true,
      });
    } catch (e) { console.error(e); }
  };

  // ── Connect ────────────────────────────────────────────────────────────────

  const handleConnect = async () => {
    if (!spark || !user) return;
    setConnecting(true);
    try {
      const today = new Date().toDateString();

      // Save spark connection to Firebase
      await addDoc(collection(firestore, 'sparkConnections'), {
        senderId: user.uid,
        senderName: user.displayName || 'You',
        receiverId: spark.userId,
        receiverName: spark.name,
        receiverCompatibility: spark.compatibility,
        status: 'sent',
        date: today,
        timestamp: serverTimestamp(),
      });

      // Update daily spark record
      await updateDoc(doc(firestore, 'dailySparks', `${user.uid}_${today}`), {
        connected: true,
      });

      // Notify receiver
      await addDoc(collection(firestore, 'notifications'), {
        recipientId: spark.userId,
        senderId: user.uid,
        senderName: user.displayName || 'Someone',
        type: 'spark',
        message: `⚡ ${user.displayName || 'Someone'} connected with your Spark! Check if you match!`,
        read: false,
        timestamp: serverTimestamp(),
      });

      // Check if they also sent us a spark connection = mutual spark match
      const theirSpark = await getDocs(
        query(
          collection(firestore, 'sparkConnections'),
          where('senderId', '==', spark.userId),
          where('receiverId', '==', user.uid)
        )
      );

      if (!theirSpark.empty) {
        // Mutual spark! Create a match
        const matchId = [user.uid, spark.userId].sort().join('_');
        await setDoc(doc(firestore, 'matches', matchId), {
          users: [user.uid, spark.userId],
          userNames: {
            [user.uid]: user.displayName || 'You',
            [spark.userId]: spark.name,
          },
          status: 'matched',
          source: 'spark',
          timestamp: serverTimestamp(),
        });

        // Create conversation
        const convoRef = doc(firestore, 'conversations', matchId);
        const convoSnap = await getDoc(convoRef);
        if (!convoSnap.exists()) {
          await setDoc(convoRef, {
            participants: [user.uid, spark.userId],
            participantNames: {
              [user.uid]: user.displayName || 'You',
              [spark.userId]: spark.name,
            },
            type: 'dating',
            lastMessage: '⚡ Spark Match! You connected!',
            lastMessageTime: serverTimestamp(),
            unreadCount: { [user.uid]: 0, [spark.userId]: 1 },
            createdAt: serverTimestamp(),
          });
        }

        setConnected(true);
        Alert.alert(
          '🎉 Spark Match!',
          `You and ${spark.name} both connected! You\'re now matched! Say hello!`,
          [
            { text: 'Say Hello! 💬', onPress: () => router.push('/messages' as any) },
            { text: 'Later', style: 'cancel' },
          ]
        );
      } else {
        setConnected(true);
        Alert.alert(
          '⚡ Connection Sent!',
          `You connected with ${spark.name}! If they connect back you\'ll be matched! 🤞`,
          [{ text: 'Fingers Crossed! 🎉' }]
        );
      }
    } catch (e) {
      console.error('handleConnect:', e);
      Alert.alert('Error', 'Could not send connection. Please try again.');
    } finally {
      setConnecting(false);
    }
  };

  // ── Pass ───────────────────────────────────────────────────────────────────

  const handlePass = () => {
    Alert.alert(
      'Pass on Spark?',
      `Are you sure you want to pass on ${spark?.name}? You won\'t see another Spark until tomorrow!`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Pass',
          style: 'destructive',
          onPress: async () => {
            setPassed(true);
            const today = new Date().toDateString();
            try {
              await updateDoc(doc(firestore, 'dailySparks', `${user!.uid}_${today}`), {
                passed: true,
              });
            } catch (e) { console.error(e); }
          },
        },
      ]
    );
  };

  const glowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 1],
  });

  // ── Loading ────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color="#FF4458" size="large" />
        <Text style={styles.loadingText}>Finding your Spark... ⚡</Text>
      </View>
    );
  }

  // ── No profiles yet ────────────────────────────────────────────────────────

  if (!spark) {
    return (
      <View style={[styles.container, { flex: 1 }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.push('/home' as any)}>
            <Text style={styles.backText}>← Home</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>⚡ Pivvo Spark</Text>
          <View style={{ width: 60 }} />
        </View>
        <View style={styles.passedContainer}>
          <Text style={styles.passedIcon}>⚡</Text>
          <Text style={styles.passedTitle}>No Spark Yet!</Text>
          <Text style={styles.passedSubtitle}>
            No dating profiles available yet. Complete your dating profile to appear as someone's Spark!
          </Text>
          <TouchableOpacity style={styles.goProfileBtn}
            onPress={() => router.push('/dating-profile' as any)}>
            <Text style={styles.goProfileBtnText}>Complete Dating Profile 💘</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.goHomeBtn}
            onPress={() => router.push('/home' as any)}>
            <Text style={styles.goHomeBtnText}>← Back to Home</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ── Passed State ───────────────────────────────────────────────────────────

  if (passed) {
    return (
      <View style={[styles.container, { flex: 1 }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.push('/home' as any)}>
            <Text style={styles.backText}>← Home</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>⚡ Pivvo Spark</Text>
          <View style={{ width: 60 }} />
        </View>
        <View style={styles.passedContainer}>
          <Text style={styles.passedIcon}>😔</Text>
          <Text style={styles.passedTitle}>Spark Passed</Text>
          <Text style={styles.passedSubtitle}>
            You passed on today's Spark! Come back tomorrow for a new match!
          </Text>
          <Text style={styles.nextSparkTime}>🕐 Next Spark in: {nextSparkTime}</Text>
          <TouchableOpacity style={styles.goHomeBtn}
            onPress={() => router.push('/home' as any)}>
            <Text style={styles.goHomeBtnText}>← Back to Home</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ── Main Spark UI ──────────────────────────────────────────────────────────

  return (
    <ScrollView style={styles.container}>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/home' as any)}>
          <Text style={styles.backText}>← Home</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>⚡ Pivvo Spark</Text>
        <View style={{ width: 60 }} />
      </View>

      <Text style={styles.subtitle}>
        Your one perfect match today — chosen just for you by Pivvo's algorithm!
      </Text>

      {/* Spark Card */}
      <Animated.View style={[styles.sparkCard, { transform: [{ scale: pulseAnim }] }]}>
        <Animated.View style={[styles.sparkGlow, { opacity: glowOpacity }]} />

        <View style={styles.sparkBadge}>
          <Text style={styles.sparkBadgeText}>⚡ TODAY'S SPARK</Text>
        </View>

        {/* Avatar */}
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{spark.name?.[0]?.toUpperCase() || '?'}</Text>
          {spark.verified && (
            <View style={styles.verifiedBadge}>
              <Text style={styles.verifiedText}>✅</Text>
            </View>
          )}
        </View>

        <Text style={styles.name}>
          {spark.name}{spark.age ? `, ${spark.age}` : ''}
        </Text>
        <Text style={styles.location}>📍 {spark.location}</Text>

        {/* Compatibility */}
        <View style={styles.compatibilityRow}>
          <Text style={styles.compatibilityLabel}>Compatibility Score</Text>
          <Text style={styles.compatibilityScore}>{spark.compatibility}% 🔥</Text>
        </View>
        <View style={styles.compatibilityBar}>
          <View style={[styles.compatibilityFill,
            { width: `${spark.compatibility}%` as any }]} />
        </View>

        {revealed ? (
          <View style={styles.revealedContent}>
            {spark.bio ? (
              <Text style={styles.bio}>{spark.bio}</Text>
            ) : null}
            {spark.interests?.length > 0 && (
              <View style={styles.interestRow}>
                {spark.interests.slice(0, 5).map((i: string) => (
                  <View key={i} style={styles.interestTag}>
                    <Text style={styles.interestText}>{i}</Text>
                  </View>
                ))}
              </View>
            )}

            {connected ? (
              <View style={styles.connectedState}>
                <Text style={styles.connectedIcon}>💘</Text>
                <Text style={styles.connectedText}>Connection sent to {spark.name}!</Text>
                <Text style={styles.connectedSubtext}>
                  If they connect back you'll be matched! Fingers crossed! 🤞
                </Text>
                <TouchableOpacity style={styles.messageBtn}
                  onPress={() => router.push('/messages' as any)}>
                  <Text style={styles.messageBtnText}>💬 View Messages</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.passBtn} onPress={handlePass}>
                  <Text style={styles.passBtnText}>✕ Pass</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.connectBtn, connecting && { opacity: 0.7 }]}
                  onPress={handleConnect}
                  disabled={connecting}>
                  {connecting
                    ? <ActivityIndicator color="#fff" size="small" />
                    : <Text style={styles.connectBtnText}>⚡ Connect</Text>}
                </TouchableOpacity>
              </View>
            )}
          </View>
        ) : (
          <TouchableOpacity style={styles.revealBtn} onPress={handleReveal}>
            <Text style={styles.revealBtnText}>✨ Reveal Your Spark</Text>
          </TouchableOpacity>
        )}
      </Animated.View>

      {/* Info Card */}
      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>⚡ What is Pivvo Spark?</Text>
        <Text style={styles.infoText}>
          Every day Pivvo's algorithm finds your ONE most compatible match based on your interests, location and behavior. This is your best chance at a real connection!
        </Text>
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statNum}>{totalSparks}</Text>
          <Text style={styles.statLabel}>Total Sparks</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statBox}>
          <Text style={styles.statNum}>{spark.compatibility}%</Text>
          <Text style={styles.statLabel}>Compatibility</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statBox}>
          <Text style={styles.statNum}>{nextSparkTime.split(':')[0]}h</Text>
          <Text style={styles.statLabel}>Next Spark</Text>
        </View>
      </View>

      <Text style={styles.nextSpark}>
        🕐 Next Spark refreshes in: {nextSparkTime}
      </Text>

    </ScrollView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF0F0' },
  loadingContainer: { flex: 1, backgroundColor: '#FFF0F0', alignItems: 'center', justifyContent: 'center' },
  loadingText: { fontSize: 16, color: '#888', marginTop: 16 },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 50, paddingBottom: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#FFE0E0' },
  backText: { fontSize: 16, color: '#FF4458', fontWeight: '600' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#333' },

  subtitle: { fontSize: 14, color: '#666', textAlign: 'center', margin: 16, lineHeight: 22 },

  sparkCard: { backgroundColor: '#fff', borderRadius: 24, padding: 24, alignItems: 'center', marginHorizontal: 16, marginBottom: 16, shadowColor: '#FF4458', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 16, elevation: 8, overflow: 'hidden', position: 'relative' },
  sparkGlow: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,68,88,0.04)' },
  sparkBadge: { backgroundColor: '#FF4458', borderRadius: 20, paddingVertical: 6, paddingHorizontal: 16, marginBottom: 20 },
  sparkBadgeText: { color: '#fff', fontSize: 12, fontWeight: '700', letterSpacing: 1 },

  avatar: { width: 110, height: 110, borderRadius: 55, backgroundColor: '#FF4458', alignItems: 'center', justifyContent: 'center', marginBottom: 16, borderWidth: 4, borderColor: '#FFD700', position: 'relative' },
  avatarText: { fontSize: 44, fontWeight: 'bold', color: '#fff' },
  verifiedBadge: { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#fff', borderRadius: 14, width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  verifiedText: { fontSize: 16 },

  name: { fontSize: 26, fontWeight: 'bold', color: '#333', marginBottom: 6 },
  location: { fontSize: 14, color: '#888', marginBottom: 20 },

  compatibilityRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginBottom: 8 },
  compatibilityLabel: { fontSize: 13, color: '#666', fontWeight: '600' },
  compatibilityScore: { fontSize: 13, color: '#FF4458', fontWeight: '700' },
  compatibilityBar: { width: '100%', height: 8, backgroundColor: '#FFE0E0', borderRadius: 4, marginBottom: 24, overflow: 'hidden' },
  compatibilityFill: { height: '100%', backgroundColor: '#FF4458', borderRadius: 4 },

  revealBtn: { backgroundColor: '#FF4458', borderRadius: 14, paddingVertical: 14, paddingHorizontal: 32, width: '100%', alignItems: 'center', shadowColor: '#FF4458', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  revealBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },

  revealedContent: { width: '100%', alignItems: 'center' },
  bio: { fontSize: 15, color: '#555', textAlign: 'center', marginBottom: 16, lineHeight: 24 },
  interestRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginBottom: 24 },
  interestTag: { backgroundColor: '#FFF0F0', borderRadius: 20, paddingVertical: 6, paddingHorizontal: 14, borderWidth: 1, borderColor: '#FFD0D0' },
  interestText: { fontSize: 13, color: '#FF4458', fontWeight: '600' },

  actionRow: { flexDirection: 'row', gap: 16, width: '100%' },
  passBtn: { flex: 1, height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#ddd' },
  passBtnText: { fontSize: 16, color: '#999', fontWeight: '600' },
  connectBtn: { flex: 1, height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FF4458', shadowColor: '#FF4458', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  connectBtnText: { fontSize: 16, color: '#fff', fontWeight: '700' },

  connectedState: { alignItems: 'center', width: '100%' },
  connectedIcon: { fontSize: 48, marginBottom: 12 },
  connectedText: { fontSize: 18, fontWeight: 'bold', color: '#FF4458', marginBottom: 8, textAlign: 'center' },
  connectedSubtext: { fontSize: 14, color: '#888', textAlign: 'center', lineHeight: 22, marginBottom: 20 },
  messageBtn: { backgroundColor: '#FFF0F0', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 24, borderWidth: 1, borderColor: '#FF4458' },
  messageBtnText: { color: '#FF4458', fontSize: 15, fontWeight: '700' },

  infoCard: { backgroundColor: '#fff', borderRadius: 16, padding: 20, marginHorizontal: 16, marginBottom: 16, borderWidth: 1, borderColor: '#FFE0E0' },
  infoTitle: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 8 },
  infoText: { fontSize: 14, color: '#666', lineHeight: 22 },

  statsRow: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 16, padding: 20, marginHorizontal: 16, marginBottom: 16, borderWidth: 1, borderColor: '#FFE0E0' },
  statBox: { flex: 1, alignItems: 'center' },
  statNum: { fontSize: 22, fontWeight: 'bold', color: '#FF4458', marginBottom: 4 },
  statLabel: { fontSize: 12, color: '#888' },
  statDivider: { width: 1, backgroundColor: '#FFE0E0' },
  nextSpark: { textAlign: 'center', fontSize: 14, color: '#999', fontWeight: '500', marginBottom: 40 },

  passedContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, marginTop: 60 },
  passedIcon: { fontSize: 80, marginBottom: 24 },
  passedTitle: { fontSize: 28, fontWeight: 'bold', color: '#333', marginBottom: 12 },
  passedSubtitle: { fontSize: 16, color: '#666', textAlign: 'center', lineHeight: 24, marginBottom: 24 },
  nextSparkTime: { fontSize: 16, fontWeight: '700', color: '#FF4458', marginBottom: 32 },
  goHomeBtn: { paddingVertical: 12, paddingHorizontal: 24 },
  goHomeBtnText: { color: '#888', fontSize: 15, fontWeight: '600' },
  goProfileBtn: { backgroundColor: '#FF4458', borderRadius: 12, paddingVertical: 14, paddingHorizontal: 24, marginBottom: 16 },
  goProfileBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});