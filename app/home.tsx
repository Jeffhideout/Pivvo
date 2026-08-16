import { useRouter } from 'expo-router';
import { signOut } from 'firebase/auth';
import {
    collection,
    doc,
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

  // ── Load all real data on mount ───────────────────────────────────────────

  useEffect(() => {
    if (!user) return;

    // Listen to user profile in real time (coins, etc.)
    const userRef = doc(firestore, 'users', user.uid);
    const unsubUser = onSnapshot(userRef, async (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setCoins(data.coins || 0);

        // Check and award daily login bonus
        const today = new Date().toDateString();
        const lastLogin = data.lastLoginBonus?.toDate?.()?.toDateString?.() || '';
        if (lastLogin !== today) {
          // Award 5 coins daily bonus
          await updateDoc(userRef, {
            coins: increment(5),
            lastLoginBonus: serverTimestamp(),
          });
          setTimeout(() => {
            Alert.alert(
              '🎁 Daily Bonus!',
              'You earned 5 free coins for logging in today! Keep it up! 💪',
              [{ text: 'Claim! 🪙', style: 'default' }]
            );
          }, 1000);
        }
      } else {
        // First time — create user profile
        await setDoc(userRef, {
          uid: user.uid,
          displayName: user.displayName || '',
          displayNameLower: (user.displayName || '').toLowerCase(),
          email: user.email || '',
          coins: 20,
          lastLoginBonus: serverTimestamp(),
          createdAt: serverTimestamp(),
        });
        setTimeout(() => {
          Alert.alert(
            '🎁 Welcome Bonus!',
            'You received 20 free coins to get started! 🪙',
            [{ text: 'Awesome!', style: 'default' }]
          );
        }, 1000);
      }
      setLoading(false);
    });

    // Listen to matches count (dating)
    const matchesQuery = query(
      collection(firestore, 'matches'),
      where('users', 'array-contains', user.uid),
      where('status', '==', 'matched')
    );
    const unsubMatches = onSnapshot(matchesQuery, (snap) => {
      setMatches(snap.size);
    });

    // Listen to orbit/follow count (social friends)
    const orbitsQuery = query(
      collection(firestore, 'orbits'),
      where('followerId', '==', user.uid)
    );
    const unsubOrbits = onSnapshot(orbitsQuery, (snap) => {
      setFriends(snap.size);
    });

    // Listen to unread messages
    const msgsQuery = query(
      collection(firestore, 'messages'),
      where('recipientId', '==', user.uid),
      where('read', '==', false)
    );
    const unsubMsgs = onSnapshot(msgsQuery, (snap) => {
      setUnreadMessages(snap.size);
    });

    return () => {
      unsubUser();
      unsubMatches();
      unsubOrbits();
      unsubMsgs();
    };
  }, [user]);

  // ── Mode Switch Animation ─────────────────────────────────────────────────

  const switchMode = (newMode: 'dating' | 'social') => {
    if (newMode === mode) return;

    Animated.sequence([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();

    Animated.spring(slideAnim, {
      toValue: newMode === 'dating' ? 0 : 1,
      useNativeDriver: true,
    }).start();

    setMode(newMode);
  };

  // ── Sign Out ──────────────────────────────────────────────────────────────

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out of Pivvo?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await signOut(auth);
            router.replace('/' as any);
          },
        },
      ]
    );
  };

  const isDating = mode === 'dating';

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <Animated.View
      style={[
        styles.container,
        { backgroundColor: isDating ? '#FFF0F0' : '#F0F8FF' },
        { opacity: fadeAnim },
      ]}>

      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.logo, { color: isDating ? '#FF4458' : '#1877F2' }]}>
          Pivvo
        </Text>
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={[styles.coinBadge,
              { borderColor: isDating ? '#FFD0D0' : '#C0D8FF' }]}
            onPress={() => router.push('/coins' as any)}>
            <Text style={styles.coinBadgeText}>🪙 {coins}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleSignOut}>
            <Text style={styles.signOut}>🚪</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Welcome */}
      <Text style={styles.welcome}>
        Hey, {user?.displayName?.split(' ')[0] || 'there'} 👋
      </Text>

      {/* Mode Toggle */}
      <View style={[styles.toggleContainer,
        { backgroundColor: isDating ? '#FFE0E0' : '#E0EEFF' }]}>
        <TouchableOpacity
          style={[styles.toggleBtn, isDating && styles.toggleBtnActiveDating]}
          onPress={() => switchMode('dating')}>
          <Text style={[styles.toggleBtnText,
            isDating && styles.toggleBtnTextActive]}>
            💘 Dating
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, !isDating && styles.toggleBtnActiveSocial]}
          onPress={() => switchMode('social')}>
          <Text style={[styles.toggleBtnText,
            !isDating && styles.toggleBtnTextActive]}>
            👥 Social
          </Text>
        </TouchableOpacity>
      </View>

      {/* Mode Card */}
      <View style={[styles.modeCard,
        { borderColor: isDating ? '#FFD0D0' : '#C0D8FF' }]}>
        <Text style={styles.modeCardIcon}>{isDating ? '💘' : '👥'}</Text>
        <Text style={styles.modeCardTitle}>
          {isDating ? 'Dating Mode' : 'Social Mode'}
        </Text>
        <Text style={styles.modeCardDesc}>
          {isDating
            ? 'Swipe and match with people near you in Nairobi! 📍'
            : 'Share moments and connect with your world! 🌍'}
        </Text>
        <TouchableOpacity
          style={[styles.enterBtn,
            { backgroundColor: isDating ? '#FF4458' : '#1877F2' }]}
          onPress={() => router.push(isDating ? '/dating' : '/social' as any)}>
          <Text style={styles.enterBtnText}>
            {isDating ? '💘 Start Dating' : '👥 Enter Social'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Quick Actions Row 1 */}
      <View style={styles.quickActions}>
        <TouchableOpacity
          style={[styles.quickBtn,
            { borderColor: isDating ? '#FFD0D0' : '#C0D8FF' }]}
          onPress={() => router.push('/dating-profile' as any)}>
          <Text style={styles.quickIcon}>💘</Text>
          <Text style={styles.quickLabel}>Dating{'\n'}Profile</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.quickBtn,
            { borderColor: isDating ? '#FFD0D0' : '#C0D8FF' }]}
          onPress={() => router.push('/messages' as any)}>
          <Text style={styles.quickIcon}>💬</Text>
          <Text style={styles.quickLabel}>Messages</Text>
          {unreadMessages > 0 && (
            <View style={styles.quickBadge}>
              <Text style={styles.quickBadgeText}>
                {unreadMessages > 9 ? '9+' : unreadMessages}
              </Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.quickBtn,
            { borderColor: isDating ? '#FFD0D0' : '#C0D8FF' }]}
          onPress={() => router.push('/coins' as any)}>
          <Text style={styles.quickIcon}>🪙</Text>
          <Text style={styles.quickLabel}>Coins</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.quickBtn,
            { borderColor: isDating ? '#FFD0D0' : '#C0D8FF' }]}
          onPress={() => router.push('/profile' as any)}>
          <Text style={styles.quickIcon}>👤</Text>
          <Text style={styles.quickLabel}>Profile</Text>
        </TouchableOpacity>
      </View>

      {/* Quick Actions Row 2 */}
      <View style={styles.quickActions}>
        <TouchableOpacity
          style={[styles.quickBtn, styles.sparkBtn]}
          onPress={() => router.push('/spark' as any)}>
          <Text style={styles.quickIcon}>⚡</Text>
          <Text style={styles.quickLabel}>Spark</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.quickBtn,
            { borderColor: isDating ? '#FFD0D0' : '#C0D8FF' }]}
          onPress={() => router.push('/moments' as any)}>
          <Text style={styles.quickIcon}>✨</Text>
          <Text style={styles.quickLabel}>Moments</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.quickBtn,
            { borderColor: isDating ? '#FFD0D0' : '#C0D8FF' }]}
          onPress={() => router.push('/report' as any)}>
          <Text style={styles.quickIcon}>🛡️</Text>
          <Text style={styles.quickLabel}>Safety</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.quickBtn,
            { borderColor: isDating ? '#FFD0D0' : '#C0D8FF' }]}
          onPress={() => router.push('/social-profile' as any)}>
          <Text style={styles.quickIcon}>🌍</Text>
          <Text style={styles.quickLabel}>Social{'\n'}Profile</Text>
        </TouchableOpacity>
      </View>

      {/* Features Hub Shortcut */}
      <View style={{ marginTop: 12 }}>
        <TouchableOpacity
          style={[styles.enterBtn, { alignSelf: 'center', width: '60%', backgroundColor: '#6a5acd' }]}
          onPress={() => router.push('/features' as any)}>
          <Text style={[styles.enterBtnText]}>Explore New Features</Text>
        </TouchableOpacity>
      </View>

      {/* Real Stats from Firebase */}
      <View style={[styles.stats,
        { borderColor: isDating ? '#FFD0D0' : '#C0D8FF' }]}>
        <TouchableOpacity
          style={styles.statBox}
          onPress={() => router.push('/messages' as any)}>
          <Text style={[styles.statNumber,
            { color: isDating ? '#FF4458' : '#1877F2' }]}>
            {matches}
          </Text>
          <Text style={styles.statLabel}>Matches</Text>
        </TouchableOpacity>
        <View style={styles.statDivider} />
        <TouchableOpacity
          style={styles.statBox}
          onPress={() => router.push('/social-profile' as any)}>
          <Text style={[styles.statNumber,
            { color: isDating ? '#FF4458' : '#1877F2' }]}>
            {friends}
          </Text>
          <Text style={styles.statLabel}>Orbiting</Text>
        </TouchableOpacity>
        <View style={styles.statDivider} />
        <TouchableOpacity
          style={styles.statBox}
          onPress={() => router.push('/messages' as any)}>
          <Text style={[styles.statNumber,
            { color: isDating ? '#FF4458' : '#1877F2' }]}>
            {unreadMessages}
          </Text>
          <Text style={styles.statLabel}>Messages</Text>
        </TouchableOpacity>
      </View>

    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    paddingTop: 54,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  logo: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  coinBadge: {
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderWidth: 1,
  },
  coinBadgeText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FF4458',
  },
  signOut: {
    fontSize: 22,
  },
  welcome: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
    marginBottom: 16,
  },
  toggleContainer: {
    flexDirection: 'row',
    borderRadius: 25,
    padding: 4,
    marginBottom: 16,
    alignSelf: 'center',
  },
  toggleBtn: {
    paddingVertical: 10,
    paddingHorizontal: 28,
    borderRadius: 22,
  },
  toggleBtnActiveDating: {
    backgroundColor: '#FF4458',
    shadowColor: '#FF4458',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  toggleBtnActiveSocial: {
    backgroundColor: '#1877F2',
    shadowColor: '#1877F2',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  toggleBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#999',
  },
  toggleBtnTextActive: {
    color: '#fff',
  },
  modeCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  modeCardIcon: {
    fontSize: 40,
    marginBottom: 8,
  },
  modeCardTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  modeCardDesc: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 22,
  },
  enterBtn: {
    width: '100%',
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  enterBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  quickBtn: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    width: '23%',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    position: 'relative',
  },
  sparkBtn: {
    borderColor: '#FF4458',
    borderWidth: 2,
  },
  quickIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  quickLabel: {
    fontSize: 10,
    color: '#666',
    textAlign: 'center',
    fontWeight: '500',
  },
  quickBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: '#FF4458',
    borderRadius: 8,
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickBadgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '700',
  },
  stats: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#888',
  },
  statDivider: {
    width: 1,
    backgroundColor: '#eee',
    marginHorizontal: 8,
  },
});