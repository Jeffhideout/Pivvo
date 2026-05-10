import { useRouter } from 'expo-router';
import { signOut } from 'firebase/auth';
import { useEffect, useRef, useState } from 'react';
import { Alert, Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { auth } from '../firebaseConfig';

export default function Home() {
  const [mode, setMode] = useState<'dating' | 'social'>('dating');
  const [coins, setCoins] = useState(50);
  const [dailyBonusClaimed, setDailyBonusClaimed] = useState(false);
  const [matches, setMatches] = useState(0);
  const [friends, setFriends] = useState(0);
  const [messages, setMessages] = useState(3);
  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const router = useRouter();
  const user = auth.currentUser;

  useEffect(() => {
    // Show daily bonus after 1 second
    const timer = setTimeout(() => {
      if (!dailyBonusClaimed) {
        Alert.alert(
          '🎁 Daily Bonus!!',
          'You earned 5 free coins for logging in today!! Keep it up!! 💪',
          [{
            text: 'Claim!! 🪙',
            onPress: () => {
              setCoins(prev => prev + 5);
              setDailyBonusClaimed(true);
            }
          }]
        );
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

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

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out of Pivvo??',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await signOut(auth);
            router.push('/' as any);
          }
        }
      ]
    );
  };

  const isDating = mode === 'dating';

  return (
    <Animated.View
      style={[styles.container,
        { backgroundColor: isDating ? '#FFF0F0' : '#F0F8FF' },
        { opacity: fadeAnim }]}>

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
          style={[styles.toggleBtn,
            isDating && styles.toggleBtnActiveDating]}
          onPress={() => switchMode('dating')}>
          <Text style={[styles.toggleBtnText,
            isDating && styles.toggleBtnTextActive]}>
            💘 Dating
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn,
            !isDating && styles.toggleBtnActiveSocial]}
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
        <Text style={styles.modeCardIcon}>
          {isDating ? '💘' : '👥'}
        </Text>
        <Text style={styles.modeCardTitle}>
          {isDating ? 'Dating Mode' : 'Social Mode'}
        </Text>
        <Text style={styles.modeCardDesc}>
          {isDating
            ? 'Swipe and match with people near you in Nairobi!! 📍'
            : 'Share moments and connect with your world!! 🌍'}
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
          {messages > 0 && (
            <View style={styles.quickBadge}>
              <Text style={styles.quickBadgeText}>{messages}</Text>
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

      {/* Stats */}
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
          <Text style={styles.statLabel}>Friends</Text>
        </TouchableOpacity>
        <View style={styles.statDivider} />
        <TouchableOpacity
          style={styles.statBox}
          onPress={() => router.push('/messages' as any)}>
          <Text style={[styles.statNumber,
            { color: isDating ? '#FF4458' : '#1877F2' }]}>
            {messages}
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