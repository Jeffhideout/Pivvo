import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const SPARK_MATCH = {
  name: 'Amara',
  age: 24,
  bio: 'Love dancing, travel and good food!! Looking for someone genuine 💫',
  compatibility: 94,
  interests: ['Dancing', 'Travel', 'Food', 'Music', 'Fashion'],
};

export default function Spark() {
  const router = useRouter();
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      tension: 50,
      friction: 6,
      useNativeDriver: true,
    }).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const glowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.4, 1],
  });

  return (
    <View style={styles.container}>

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/home' as any)}>
          <Text style={styles.backText}>← Home</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>⚡ Pivvo Spark</Text>
        <View style={{ width: 60 }} />
      </View>

      <Text style={styles.subtitle}>
        Your one perfect match today — chosen just for you!!
      </Text>

      <Animated.View style={[styles.sparkCard, { transform: [{ scale: scaleAnim }] }]}>

        <Animated.View style={[styles.sparkGlow, { opacity: glowOpacity }]} />

        <View style={styles.sparkBadge}>
          <Text style={styles.sparkBadgeText}>⚡ TODAY'S SPARK</Text>
        </View>

        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{SPARK_MATCH.name[0]}</Text>
        </View>

        <Text style={styles.name}>{SPARK_MATCH.name}, {SPARK_MATCH.age}</Text>

        <View style={styles.compatibilityRow}>
          <Text style={styles.compatibilityLabel}>Compatibility</Text>
          <Text style={styles.compatibilityScore}>{SPARK_MATCH.compatibility}% 🔥</Text>
        </View>

        <View style={styles.compatibilityBar}>
          <View style={[styles.compatibilityFill,
            { width: `${SPARK_MATCH.compatibility}%` as any }]} />
        </View>

        {revealed ? (
          <View style={styles.revealedContent}>
            <Text style={styles.bio}>{SPARK_MATCH.bio}</Text>
            <View style={styles.interestRow}>
              {SPARK_MATCH.interests.map(i => (
                <View key={i} style={styles.interestTag}>
                  <Text style={styles.interestText}>{i}</Text>
                </View>
              ))}
            </View>
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.passBtn}>
                <Text style={styles.passBtnText}>✕ Pass</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.connectBtn}>
                <Text style={styles.connectBtnText}>⚡ Connect</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.revealBtn}
            onPress={() => setRevealed(true)}>
            <Text style={styles.revealBtnText}>✨ Reveal Your Spark</Text>
          </TouchableOpacity>
        )}

      </Animated.View>

      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>⚡ What is Pivvo Spark?</Text>
        <Text style={styles.infoText}>
          Every day Pivvo's algorithm finds your ONE most compatible match based on your interests, location and behavior. This is your best chance at a real connection!!
        </Text>
      </View>

      <Text style={styles.nextSpark}>
        🕐 Next Spark in: 23:45:00
      </Text>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF0F0',
    padding: 20,
    paddingTop: 60,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  backText: {
    fontSize: 16,
    color: '#FF4458',
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  subtitle: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  sparkCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#FF4458',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
    overflow: 'hidden',
  },
  sparkGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 68, 88, 0.05)',
    borderRadius: 24,
  },
  sparkBadge: {
    backgroundColor: '#FF4458',
    borderRadius: 20,
    paddingVertical: 4,
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  sparkBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#FF4458',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 4,
    borderColor: '#FFD700',
  },
  avatarText: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#fff',
  },
  name: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  compatibilityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 8,
  },
  compatibilityLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  compatibilityScore: {
    fontSize: 14,
    color: '#FF4458',
    fontWeight: '700',
  },
  compatibilityBar: {
    width: '100%',
    height: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 4,
    marginBottom: 24,
    overflow: 'hidden',
  },
  compatibilityFill: {
    height: '100%',
    backgroundColor: '#FF4458',
    borderRadius: 4,
  },
  revealBtn: {
    backgroundColor: '#FF4458',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
    width: '100%',
    alignItems: 'center',
  },
  revealBtnText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  revealedContent: {
    width: '100%',
    alignItems: 'center',
  },
  bio: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 22,
  },
  interestRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
  },
  interestTag: {
    backgroundColor: '#FFF0F0',
    borderRadius: 20,
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#FF4458',
  },
  interestText: {
    fontSize: 13,
    color: '#FF4458',
    fontWeight: '500',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 16,
    width: '100%',
  },
  passBtn: {
    flex: 1,
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#ddd',
  },
  passBtnText: {
    fontSize: 16,
    color: '#999',
    fontWeight: '600',
  },
  connectBtn: {
    flex: 1,
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF4458',
  },
  connectBtnText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '700',
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 22,
  },
  nextSpark: {
    textAlign: 'center',
    fontSize: 14,
    color: '#999',
    fontWeight: '500',
  },
});