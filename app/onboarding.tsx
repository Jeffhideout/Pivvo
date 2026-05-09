import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const SLIDES = [
  {
    id: '1',
    icon: '💘',
    title: 'Find Your Match',
    subtitle: 'Swipe through profiles and match with people who share your interests!!',
    bg: '#FFF0F0',
    btnColor: '#FF4458',
  },
  {
    id: '2',
    icon: '👥',
    title: 'Connect & Socialize',
    subtitle: 'Share your moments, make friends and build real connections!!',
    bg: '#F0F4FF',
    btnColor: '#1877F2',
  },
  {
    id: '3',
    icon: '⚡',
    title: 'One App Two Worlds',
    subtitle: 'Switch between Dating and Social mode seamlessly — only on Pivvo!!',
    bg: '#FFF8F0',
    btnColor: '#FF8C00',
  },
  {
    id: '4',
    icon: '🇰🇪',
    title: 'Made For You',
    subtitle: 'Built in Kenya for Kenyans and the world!! Pay with MPESA!! Join Pivvo today!!',
    bg: '#F0FFF4',
    btnColor: '#00cc44',
  },
];

export default function Onboarding() {
  const [current, setCurrent] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const router = useRouter();

  const goNext = () => {
    if (current < SLIDES.length - 1) {
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
      setCurrent(prev => prev + 1);
    } else {
      router.push('/signup' as any);
    }
  };

  const slide = SLIDES[current];

  return (
    <View style={[styles.container, { backgroundColor: slide.bg }]}>

      <TouchableOpacity
        style={styles.skipBtn}
        onPress={() => router.push('/signup' as any)}>
        <Text style={styles.skipText}>Skip</Text>
      </TouchableOpacity>

      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>

        <Text style={styles.icon}>{slide.icon}</Text>
        <Text style={styles.title}>{slide.title}</Text>
        <Text style={styles.subtitle}>{slide.subtitle}</Text>

      </Animated.View>

      <View style={styles.dots}>
        {SLIDES.map((_, i) => (
          <View key={i} style={[
            styles.dot,
            i === current && { backgroundColor: slide.btnColor, width: 24 }
          ]} />
        ))}
      </View>

      <TouchableOpacity
        style={[styles.nextBtn, { backgroundColor: slide.btnColor }]}
        onPress={goNext}>
        <Text style={styles.nextBtnText}>
          {current === SLIDES.length - 1 ? 'Get Started!! 🚀' : 'Next →'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.loginLink}
        onPress={() => router.push('/login' as any)}>
        <Text style={styles.loginLinkText}>
          Already have an account? Login
        </Text>
      </TouchableOpacity>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    paddingTop: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipBtn: {
    position: 'absolute',
    top: 60,
    right: 24,
  },
  skipText: {
    fontSize: 16,
    color: '#999',
    fontWeight: '600',
  },
  content: {
    alignItems: 'center',
    marginBottom: 48,
  },
  icon: {
    fontSize: 100,
    marginBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 26,
    paddingHorizontal: 16,
  },
  dots: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 32,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ddd',
  },
  nextBtn: {
    width: '100%',
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  nextBtnText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  loginLink: {
    padding: 8,
  },
  loginLinkText: {
    fontSize: 15,
    color: '#666',
    fontWeight: '500',
  },
});