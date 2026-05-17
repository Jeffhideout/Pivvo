import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const SLIDES = [
  {
    id: '1',
    icon: '💘',
    title: 'Find Your Match',
    subtitle: 'Swipe through real profiles and match with people who share your vibe!! No fake profiles — Pivvo verifies everyone!!',
    bg: '#FFF0F0',
    accent: '#FF4458',
  },
  {
    id: '2',
    icon: '👥',
    title: 'Connect & Vibe',
    subtitle: 'Share your moments, grow your circle and build real connections with people around you!! Social mode is all yours!!',
    bg: '#F0F8FF',
    accent: '#1877F2',
  },
  {
    id: '3',
    icon: '⚡',
    title: 'One App Two Worlds',
    subtitle: 'Switch between Dating and Social mode seamlessly!! Your dating life stays private from your social life — always!!',
    bg: '#FFF8F0',
    accent: '#FF8C00',
  },
  {
    id: '4',
    icon: '🇰🇪',
    title: 'Built For Kenya',
    subtitle: 'Pay with M-PESA!! Made in Nairobi for Kenyans and the world!! Join the movement — Pivvo is yours!!',
    bg: '#F0FFF4',
    accent: '#00cc44',
  },
];

export default function Onboarding() {
  const [current, setCurrent] = useState(0);
  const router = useRouter();
  const slide = SLIDES[current];

  const goNext = () => {
    if (current < SLIDES.length - 1) {
      setCurrent(prev => prev + 1);
    } else {
      router.push('/signup' as any);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: slide.bg }]}>

      {/* Skip */}
      <TouchableOpacity
        style={styles.skipBtn}
        onPress={() => router.push('/signup' as any)}>
        <Text style={[styles.skipText, { color: slide.accent }]}>Skip</Text>
      </TouchableOpacity>

      {/* Content */}
      <View style={styles.content}>

        <View style={[styles.iconContainer,
          { backgroundColor: slide.accent + '22' }]}>
          <Text style={styles.icon}>{slide.icon}</Text>
        </View>

        <Text style={[styles.logo, { color: slide.accent }]}>Pivvo</Text>
        <Text style={styles.title}>{slide.title}</Text>
        <Text style={styles.subtitle}>{slide.subtitle}</Text>

      </View>

      {/* Dots */}
      <View style={styles.dots}>
        {SLIDES.map((_, i) => (
          <TouchableOpacity
            key={i}
            onPress={() => setCurrent(i)}>
            <View style={[
              styles.dot,
              { backgroundColor: i === current ? slide.accent : slide.accent + '40' },
              i === current && styles.dotActive,
            ]} />
          </TouchableOpacity>
        ))}
      </View>

      {/* Next Button */}
      <TouchableOpacity
        style={[styles.nextBtn, { backgroundColor: slide.accent }]}
        onPress={goNext}>
        <Text style={styles.nextBtnText}>
          {current === SLIDES.length - 1 ? 'Get Started!! 🚀' : 'Next →'}
        </Text>
      </TouchableOpacity>

      {/* Login Link */}
      <TouchableOpacity
        style={styles.loginLink}
        onPress={() => router.push('/login' as any)}>
        <Text style={styles.loginLinkText}>
          Already have an account?{' '}
          <Text style={[styles.loginLinkBold, { color: slide.accent }]}>
            Login
          </Text>
        </Text>
      </TouchableOpacity>

      {/* Kenya Badge */}
      <View style={styles.kenyaBadge}>
        <Text style={styles.kenyaBadgeText}>🇰🇪 Made in Nairobi</Text>
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    paddingTop: 60,
  },
  skipBtn: {
    position: 'absolute',
    top: 56,
    right: 24,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  skipText: {
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    alignItems: 'center',
    marginBottom: 48,
    paddingHorizontal: 16,
  },
  iconContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  icon: {
    fontSize: 72,
  },
  logo: {
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 16,
    letterSpacing: 2,
  },
  title: {
    fontSize: 30,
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
  },
  dots: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 32,
  },
  dot: {
    height: 8,
    width: 8,
    borderRadius: 4,
  },
  dotActive: {
    width: 28,
  },
  nextBtn: {
    width: '100%',
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  nextBtnText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  loginLink: {
    paddingVertical: 12,
    marginBottom: 24,
  },
  loginLinkText: {
    fontSize: 15,
    color: '#666',
  },
  loginLinkBold: {
    fontWeight: '700',
  },
  kenyaBadge: {
    position: 'absolute',
    bottom: 32,
    backgroundColor: 'rgba(0,0,0,0.06)',
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 16,
  },
  kenyaBadgeText: {
    fontSize: 13,
    color: '#666',
    fontWeight: '500',
  },
});