import { useRouter } from 'expo-router';
import { signOut } from 'firebase/auth';
import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { auth } from '../firebaseConfig';

export default function Home() {
  const [mode, setMode] = useState<'dating' | 'social'>('dating');
  const router = useRouter();
  const user = auth.currentUser;

  const handleSignOut = async () => {
    await signOut(auth);
    router.push('/' as any);
  };

  return (
    <View style={[styles.container,
      { backgroundColor: mode === 'dating' ? '#FFF0F0' : '#F0F4FF' }]}>

      <View style={styles.header}>
        <Text style={styles.logo}>Pivvo</Text>
        <TouchableOpacity onPress={handleSignOut}>
          <Text style={styles.signOut}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.welcome}>
        Hey, {user?.displayName || 'Pivvo User'} 👋
      </Text>

      <View style={styles.toggle}>
        <TouchableOpacity
          style={[styles.btn, mode === 'dating' && styles.activeDating]}
          onPress={() => setMode('dating')}>
          <Text style={styles.btnText}>💘 Dating</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.btn, mode === 'social' && styles.activeSocial]}
          onPress={() => setMode('social')}>
          <Text style={styles.btnText}>👥 Social</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.modeCard}>
        <Text style={styles.modeTitle}>
          {mode === 'dating' ? '💘 Dating Mode' : '👥 Social Mode'}
        </Text>
        <Text style={styles.modeDesc}>
          {mode === 'dating'
            ? 'Swipe and match with people near you'
            : 'Share moments and connect with friends'}
        </Text>
        <TouchableOpacity
          style={[styles.enterBtn,
            { backgroundColor: mode === 'dating' ? '#FF4458' : '#1877F2' }]}
          onPress={() => router.push(mode === 'dating' ? '/dating' : '/social' as any)}>
          <Text style={styles.enterBtnText}>
            {mode === 'dating' ? 'Enter Dating Mode' : 'Enter Social Mode'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.quickActions}>
        <TouchableOpacity
          style={styles.quickBtn}
          onPress={() => router.push('/dating-profile' as any)}>
          <Text style={styles.quickIcon}>💘</Text>
          <Text style={styles.quickLabel}>Dating Profile</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quickBtn}
          onPress={() => router.push('/messages' as any)}>
          <Text style={styles.quickIcon}>💬</Text>
          <Text style={styles.quickLabel}>Messages</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quickBtn}
          onPress={() => router.push('/coins' as any)}>
          <Text style={styles.quickIcon}>🪙</Text>
          <Text style={styles.quickLabel}>Coins</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quickBtn}
          onPress={() => router.push('/profile' as any)}>
          <Text style={styles.quickIcon}>👤</Text>
          <Text style={styles.quickLabel}>Profile</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.quickActions}>
        <TouchableOpacity
          style={[styles.quickBtn, styles.sparkBtn]}
          onPress={() => router.push('/spark' as any)}>
          <Text style={styles.quickIcon}>⚡</Text>
          <Text style={styles.quickLabel}>Spark</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quickBtn}
          onPress={() => router.push('/moments' as any)}>
          <Text style={styles.quickIcon}>✨</Text>
          <Text style={styles.quickLabel}>Moments</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quickBtn}
          onPress={() => router.push('/report' as any)}>
          <Text style={styles.quickIcon}>🛡️</Text>
          <Text style={styles.quickLabel}>Safety</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quickBtn}
          onPress={() => router.push('/dating' as any)}>
          <Text style={styles.quickIcon}>🔥</Text>
          <Text style={styles.quickLabel}>Discover</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.stats}>
        <View style={styles.statBox}>
          <Text style={styles.statNumber}>0</Text>
          <Text style={styles.statLabel}>Matches</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statNumber}>0</Text>
          <Text style={styles.statLabel}>Friends</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statNumber}>0</Text>
          <Text style={styles.statLabel}>Messages</Text>
        </View>
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    paddingTop: 60,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  logo: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333',
  },
  signOut: {
    fontSize: 14,
    color: '#FF4458',
    fontWeight: '600',
  },
  welcome: {
    fontSize: 22,
    fontWeight: '700',
    color: '#333',
    marginBottom: 24,
  },
  toggle: {
    flexDirection: 'row',
    backgroundColor: '#e0e0e0',
    borderRadius: 25,
    padding: 4,
    marginBottom: 24,
    alignSelf: 'center',
  },
  btn: {
    paddingVertical: 10,
    paddingHorizontal: 30,
    borderRadius: 22,
  },
  activeDating: {
    backgroundColor: '#FF4458',
  },
  activeSocial: {
    backgroundColor: '#1877F2',
  },
  btnText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  modeCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  modeTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  modeDesc: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
  },
  enterBtn: {
    width: '100%',
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  enterBtnText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  quickBtn: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    width: '23%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  sparkBtn: {
    borderWidth: 2,
    borderColor: '#FF4458',
  },
  quickIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  quickLabel: {
    fontSize: 11,
    color: '#666',
    textAlign: 'center',
    fontWeight: '500',
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  statBox: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
  },
  statLabel: {
    fontSize: 13,
    color: '#666',
    marginTop: 4,
  },
});