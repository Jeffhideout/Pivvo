import { useRouter } from 'expo-router';
import { signOut } from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where
} from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, firestore } from '../firebaseConfig';
import { syncPublicProfile } from '../publicProfiles';

export default function Home() {
  const [mode, setMode] = useState<'dating' | 'social'>('dating');
  const [coins, setCoins] = useState(0);
  const [matches, setMatches] = useState(0);
  const [friends, setFriends] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [loading, setLoading] = useState(true);
  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const router = useRouter();
  const user = auth.currentUser;

  // ── This ref ensures daily bonus only runs ONCE per session ───────────────
  const loginBonusChecked = useRef(false);

  useEffect(() => {
    if (!user) return;

    syncPublicProfile(user.uid, {
      displayName: user.displayName || '',
      avatarUrl: user.photoURL || '',
    }).catch((error) => console.error('syncPublicProfile:', error));

    const userRef = doc(firestore, 'users', user.uid);

    const unsubUser = onSnapshot(userRef, async (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        // Just read coins — do NOT modify here
        setCoins(data.coins || 0);
      }
      setLoading(false);
    });

    // Daily login bonus — runs ONCE per session using the ref guard
    const checkDailyBonus = async () => {
      if (loginBonusChecked.current) return;
      loginBonusChecked.current = true;

      try {
        const snap = await getDocs(
          query(
            collection(firestore, 'earnedCoins'),
            where('userId', '==', user.uid),
            where('taskId', '==', 'daily_login'),
            where('date', '==', new Date().toDateString())
          )
        );

        if (!snap.empty) return; // Already claimed today

        // Check if user doc exists
        const { getDoc } = await import('firebase/firestore');
        const userSnap = await getDoc(userRef);

        if (!userSnap.exists()) {
          // First time user — create profile with welcome bonus
          await setDoc(userRef, {
            uid: user.uid,
            displayName: user.displayName || '',
            displayNameLower: (user.displayName || '').toLowerCase(),
            email: user.email || '',
            coins: 20,
            createdAt: serverTimestamp(),
          });
          // Record welcome bonus
          const { addDoc } = await import('firebase/firestore');
          await addDoc(collection(firestore, 'earnedCoins'), {
            userId: user.uid,
            taskId: 'welcome_bonus',
            date: new Date().toDateString(),
            coins: 20,
            timestamp: serverTimestamp(),
          });
          setTimeout(() => {
            Alert.alert('🎁 Welcome Bonus!', 'You received 20 free coins to get started! 🪙', [{ text: 'Awesome!', style: 'default' }]);
          }, 1000);
        } else {
          // Existing user — award daily login bonus
          await updateDoc(userRef, { coins: increment(5) });
          const { addDoc } = await import('firebase/firestore');
          await addDoc(collection(firestore, 'earnedCoins'), {
            userId: user.uid,
            taskId: 'daily_login',
            date: new Date().toDateString(),
            coins: 5,
            timestamp: serverTimestamp(),
          });
          setTimeout(() => {
            Alert.alert('🎁 Daily Bonus!', 'You earned 5 free coins for logging in today! Keep it up! 💪', [{ text: 'Claim! 🪙', style: 'default' }]);
          }, 1000);
        }
      } catch (e) {
        console.error('checkDailyBonus:', e);
      }
    };

    checkDailyBonus();

    // Listen to matches count (dating)
    const matchesQuery = query(
      collection(firestore, 'matches'),
      where('users', 'array-contains', user.uid),
      where('status', '==', 'matched')
    );
    const unsubMatches = onSnapshot(matchesQuery, (snap) => { setMatches(snap.size); });

    // Listen to orbit/follow count (social friends)
    const orbitsQuery = query(collection(firestore, 'orbits'), where('followerId', '==', user.uid));
    const unsubOrbits = onSnapshot(orbitsQuery, (snap) => { setFriends(snap.size); });

    // Listen to unread messages
    const msgsQuery = query(collection(firestore, 'messages'), where('recipientId', '==', user.uid), where('read', '==', false));
    const unsubMsgs = onSnapshot(msgsQuery, (snap) => { setUnreadMessages(snap.size); });

    return () => {
      unsubUser();
      unsubMatches();
      unsubOrbits();
      unsubMsgs();
    };
  }, [user]);

  const switchMode = (newMode: 'dating' | 'social') => {
    if (newMode === mode) return;
    Animated.sequence([
      Animated.timing(fadeAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
    ]).start();
    Animated.spring(slideAnim, { toValue: newMode === 'dating' ? 0 : 1, useNativeDriver: true }).start();
    setMode(newMode);
  };

  const handleSignOut = async () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of Pivvo?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: async () => { await signOut(auth); router.replace('/' as any); } },
    ]);
  };

  const isDating = mode === 'dating';

  return (
    <Animated.View style={[styles.container, { backgroundColor: isDating ? '#FFF0F0' : '#F0F8FF' }, { opacity: fadeAnim }]}>

      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.logo, { color: isDating ? '#FF4458' : '#1877F2' }]}>Pivvo</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity style={[styles.coinBadge, { borderColor: isDating ? '#FFD0D0' : '#C0D8FF' }]} onPress={() => router.push('/coins' as any)}>
            <Text style={styles.coinBadgeText}>🪙 {coins}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleSignOut}>
            <Text style={styles.signOut}>🚪</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Welcome */}
      <Text style={styles.welcome}>Hey, {user?.displayName?.split(' ')[0] || 'there'} 👋</Text>

      {/* Mode Toggle */}
      <View style={[styles.toggleContainer, { backgroundColor: isDating ? '#FFE0E0' : '#E0EEFF' }]}>
        <TouchableOpacity style={[styles.toggleBtn, isDating && styles.toggleBtnActiveDating]} onPress={() => switchMode('dating')}>
          <Text style={[styles.toggleBtnText, isDating && styles.toggleBtnTextActive]}>💘 Dating</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.toggleBtn, !isDating && styles.toggleBtnActiveSocial]} onPress={() => switchMode('social')}>
          <Text style={[styles.toggleBtnText, !isDating && styles.toggleBtnTextActive]}>👥 Social</Text>
        </TouchableOpacity>
      </View>

      {/* Mode Card */}
      <View style={[styles.modeCard, { borderColor: isDating ? '#FFD0D0' : '#C0D8FF' }]}>
        <Text style={styles.modeCardIcon}>{isDating ? '💘' : '👥'}</Text>
        <Text style={styles.modeCardTitle}>{isDating ? 'Dating Mode' : 'Social Mode'}</Text>
        <Text style={styles.modeCardDesc}>
          {isDating ? 'Swipe and match with people near you in Nairobi! 📍' : 'Share moments and connect with your world! 🌍'}
        </Text>
        <TouchableOpacity style={[styles.enterBtn, { backgroundColor: isDating ? '#FF4458' : '#1877F2' }]} onPress={() => router.push(isDating ? '/dating' : '/social' as any)}>
          <Text style={styles.enterBtnText}>{isDating ? '💘 Start Dating' : '👥 Enter Social'}</Text>
        </TouchableOpacity>
      </View>

      {/* Quick Actions Row 1 */}
      <View style={styles.quickActions}>
        <TouchableOpacity style={[styles.quickBtn, { borderColor: isDating ? '#FFD0D0' : '#C0D8FF' }]} onPress={() => router.push('/dating-profile' as any)}>
          <Text style={styles.quickIcon}>💘</Text>
          <Text style={styles.quickLabel}>Dating{'\n'}Profile</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.quickBtn, { borderColor: isDating ? '#FFD0D0' : '#C0D8FF' }]} onPress={() => router.push('/messages' as any)}>
          <Text style={styles.quickIcon}>💬</Text>
          <Text style={styles.quickLabel}>Messages</Text>
          {unreadMessages > 0 && (
            <View style={styles.quickBadge}><Text style={styles.quickBadgeText}>{unreadMessages > 9 ? '9+' : unreadMessages}</Text></View>
          )}
        </TouchableOpacity>
        <TouchableOpacity style={[styles.quickBtn, { borderColor: isDating ? '#FFD0D0' : '#C0D8FF' }]} onPress={() => router.push('/coins' as any)}>
          <Text style={styles.quickIcon}>🪙</Text>
          <Text style={styles.quickLabel}>Coins</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.quickBtn, { borderColor: isDating ? '#FFD0D0' : '#C0D8FF' }]} onPress={() => router.push('/profile' as any)}>
          <Text style={styles.quickIcon}>👤</Text>
          <Text style={styles.quickLabel}>Profile</Text>
        </TouchableOpacity>
      </View>

      {/* Quick Actions Row 2 */}
      <View style={styles.quickActions}>
        <TouchableOpacity style={[styles.quickBtn, styles.sparkBtn]} onPress={() => router.push('/spark' as any)}>
          <Text style={styles.quickIcon}>⚡</Text>
          <Text style={styles.quickLabel}>Spark</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.quickBtn, styles.momentsBtn]} onPress={() => router.push('/moments' as any)}>
          <Text style={styles.quickIcon}>🌟</Text>
          <Text style={styles.quickLabel}>Moments</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.quickBtn, { borderColor: isDating ? '#FFD0D0' : '#C0D8FF' }]} onPress={() => router.push('/social-profile' as any)}>
          <Text style={styles.quickIcon}>🌍</Text>
          <Text style={styles.quickLabel}>Social{'\n'}Profile</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.quickBtn, { borderColor: isDating ? '#FFD0D0' : '#C0D8FF' }]} onPress={() => router.push('/report' as any)}>
          <Text style={styles.quickIcon}>🚨</Text>
          <Text style={styles.quickLabel}>Report</Text>
        </TouchableOpacity>
      </View>

      {/* Stats */}
      <View style={[styles.statsRow, { borderColor: isDating ? '#FFD0D0' : '#C0D8FF' }]}>
        <View style={styles.stat}>
          <Text style={[styles.statNum, { color: isDating ? '#FF4458' : '#1877F2' }]}>{matches}</Text>
          <Text style={styles.statLabel}>Matches</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: isDating ? '#FFD0D0' : '#C0D8FF' }]} />
        <View style={styles.stat}>
          <Text style={[styles.statNum, { color: isDating ? '#FF4458' : '#1877F2' }]}>{friends}</Text>
          <Text style={styles.statLabel}>Orbiting</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: isDating ? '#FFD0D0' : '#C0D8FF' }]} />
        <View style={styles.stat}>
          <Text style={[styles.statNum, { color: isDating ? '#FF4458' : '#1877F2' }]}>{coins}</Text>
          <Text style={styles.statLabel}>Coins</Text>
        </View>
      </View>

    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 60 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  logo: { fontSize: 32, fontWeight: '900', letterSpacing: -1 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  coinBadge: { borderWidth: 1.5, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  coinBadgeText: { fontSize: 14, fontWeight: '700', color: '#333' },
  signOut: { fontSize: 22 },
  welcome: { fontSize: 20, fontWeight: '700', color: '#333', marginBottom: 20 },
  toggleContainer: { flexDirection: 'row', borderRadius: 16, padding: 4, marginBottom: 20 },
  toggleBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center' },
  toggleBtnActiveDating: { backgroundColor: '#FF4458', shadowColor: '#FF4458', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  toggleBtnActiveSocial: { backgroundColor: '#1877F2', shadowColor: '#1877F2', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  toggleBtnText: { fontSize: 15, fontWeight: '700', color: '#888' },
  toggleBtnTextActive: { color: '#fff' },
  modeCard: { backgroundColor: '#fff', borderRadius: 20, padding: 20, borderWidth: 1.5, marginBottom: 16, alignItems: 'center' },
  modeCardIcon: { fontSize: 40, marginBottom: 8 },
  modeCardTitle: { fontSize: 20, fontWeight: '800', color: '#333', marginBottom: 6 },
  modeCardDesc: { fontSize: 14, color: '#888', textAlign: 'center', lineHeight: 20, marginBottom: 16 },
  enterBtn: { paddingHorizontal: 32, paddingVertical: 12, borderRadius: 24 },
  enterBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  quickActions: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  quickBtn: { flex: 1, backgroundColor: '#fff', borderRadius: 16, paddingVertical: 12, alignItems: 'center', borderWidth: 1.5, position: 'relative' },
  sparkBtn: { borderColor: '#FFD700', backgroundColor: '#FFFBF0' },
  momentsBtn: { borderColor: '#FF8C00', backgroundColor: '#FFF7ED' },
  quickIcon: { fontSize: 24, marginBottom: 4 },
  quickLabel: { fontSize: 11, fontWeight: '600', color: '#555', textAlign: 'center' },
  quickBadge: { position: 'absolute', top: 4, right: 4, backgroundColor: '#FF4458', borderRadius: 8, minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  quickBadgeText: { color: '#fff', fontSize: 9, fontWeight: '700' },
  statsRow: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 16, padding: 16, borderWidth: 1.5, marginTop: 6 },
  stat: { flex: 1, alignItems: 'center' },
  statNum: { fontSize: 22, fontWeight: '800' },
  statLabel: { fontSize: 12, color: '#888', fontWeight: '600', marginTop: 2 },
  statDivider: { width: 1, marginHorizontal: 8 },
});