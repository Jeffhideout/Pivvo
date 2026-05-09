import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const COIN_PACKAGES = [
  { id: '1', name: 'Starter Pack', coins: 50, price: '$0.99', subPrice: 'KSH 130', popular: false },
  { id: '2', name: 'Bronze Pack', coins: 150, price: '$2.99', subPrice: 'KSH 390', popular: false },
  { id: '3', name: 'Silver Pack', coins: 350, price: '$4.99', subPrice: 'KSH 650', popular: true },
  { id: '4', name: 'Gold Pack', coins: 800, price: '$9.99', subPrice: 'KSH 1,300', popular: false },
  { id: '5', name: 'Diamond Pack', coins: 2000, price: '$19.99', subPrice: 'KSH 2,600', popular: false },
];

const COIN_FEATURES = [
  { icon: '⭐', name: 'Super Like', cost: 10, desc: 'Stand out from the crowd' },
  { icon: '🚀', name: 'Profile Boost', cost: 30, desc: 'Be seen by 10x more people' },
  { icon: '👁️', name: 'See Who Liked You', cost: 20, desc: 'Reveal your secret admirers' },
  { icon: '↩️', name: 'Rewind', cost: 5, desc: 'Take back your last swipe' },
  { icon: '💎', name: 'Spotlight', cost: 100, desc: 'Be #1 in your area for 1 hour' },
  { icon: '🌹', name: 'Send Rose', cost: 10, desc: 'Show someone you care' },
  { icon: '🎁', name: 'Send Gift', cost: 50, desc: 'Send a special virtual gift' },
  { icon: '🕵️', name: 'Incognito', cost: 40, desc: 'Browse without being seen' },
];

export default function Coins() {
  const [coins, setCoins] = useState(0);
  const router = useRouter();

  const handleBuy = (pkg: any) => {
    Alert.alert(
      'Buy Coins',
      `Buy ${pkg.coins} coins for ${pkg.price} (${pkg.subPrice})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Pay via MPESA',
          onPress: () => {
            setCoins(prev => prev + pkg.coins);
            Alert.alert('Success!! 🎉', `${pkg.coins} Pivvo Coins added to your account!!`);
          }
        }
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/home' as any)}>
          <Text style={styles.backText}>← Home</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>🪙 Pivvo Coins</Text>
        <View style={styles.coinBadge}>
          <Text style={styles.coinBadgeText}>🪙 {coins}</Text>
        </View>
      </View>

      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Your Balance</Text>
        <Text style={styles.balanceAmount}>🪙 {coins} Coins</Text>
        <Text style={styles.balanceSubtext}>
          Use coins to unlock premium dating features!!
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Buy Coins</Text>

      {COIN_PACKAGES.map(pkg => (
        <TouchableOpacity
          key={pkg.id}
          style={[styles.packageCard, pkg.popular && styles.popularCard]}
          onPress={() => handleBuy(pkg)}>

          {pkg.popular && (
            <View style={styles.popularBadge}>
              <Text style={styles.popularText}>MOST POPULAR</Text>
            </View>
          )}

          <View style={styles.packageLeft}>
            <Text style={styles.packageCoins}>🪙 {pkg.coins}</Text>
            <Text style={styles.packageName}>{pkg.name}</Text>
          </View>

          <View style={styles.packageRight}>
            <Text style={[styles.packagePrice,
              pkg.popular && styles.popularPrice]}>
              {pkg.price}
            </Text>
            <Text style={styles.subPrice}>{pkg.subPrice}</Text>
            <Text style={styles.buyText}>Buy →</Text>
          </View>

        </TouchableOpacity>
      ))}

      <Text style={styles.sectionTitle}>What Coins Unlock</Text>

      <View style={styles.featuresGrid}>
        {COIN_FEATURES.map(feature => (
          <View key={feature.name} style={styles.featureCard}>
            <Text style={styles.featureIcon}>{feature.icon}</Text>
            <Text style={styles.featureName}>{feature.name}</Text>
            <Text style={styles.featureCost}>🪙 {feature.cost}</Text>
            <Text style={styles.featureDesc}>{feature.desc}</Text>
          </View>
        ))}
      </View>

      <View style={styles.earnSection}>
        <Text style={styles.earnTitle}>Earn Free Coins!! 🎁</Text>
        <View style={styles.earnCard}>
          <Text style={styles.earnItem}>📅 Daily login bonus — 🪙 5 coins</Text>
          <Text style={styles.earnItem}>✅ Complete profile — 🪙 20 coins</Text>
          <Text style={styles.earnItem}>📸 Verify photo — 🪙 30 coins</Text>
          <Text style={styles.earnItem}>👥 Invite a friend — 🪙 25 coins</Text>
          <Text style={styles.earnItem}>💘 First match — 🪙 10 coins</Text>
        </View>
      </View>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
    paddingTop: 60,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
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
  coinBadge: {
    backgroundColor: '#FFF0F0',
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#FF4458',
  },
  coinBadgeText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FF4458',
  },
  balanceCard: {
    backgroundColor: '#FF4458',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginBottom: 32,
  },
  balanceLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 8,
  },
  balanceAmount: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  balanceSubtext: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
    marginBottom: 16,
  },
  packageCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f9f9f9',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#eee',
  },
  popularCard: {
    backgroundColor: '#FFF0F0',
    borderColor: '#FF4458',
    borderWidth: 2,
  },
  popularBadge: {
    position: 'absolute',
    top: -10,
    right: 16,
    backgroundColor: '#FF4458',
    borderRadius: 10,
    paddingVertical: 2,
    paddingHorizontal: 10,
  },
  popularText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  packageLeft: {
    gap: 4,
  },
  packageCoins: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
  },
  packageName: {
    fontSize: 14,
    color: '#666',
  },
  packageRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  packagePrice: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
  },
  popularPrice: {
    color: '#FF4458',
  },
  subPrice: {
    fontSize: 11,
    color: '#999',
  },
  buyText: {
    fontSize: 13,
    color: '#FF4458',
    fontWeight: '600',
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 32,
  },
  featureCard: {
    backgroundColor: '#f9f9f9',
    borderRadius: 16,
    padding: 16,
    width: '47%',
    alignItems: 'center',
  },
  featureIcon: {
    fontSize: 28,
    marginBottom: 8,
  },
  featureName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
    textAlign: 'center',
  },
  featureCost: {
    fontSize: 13,
    color: '#FF4458',
    fontWeight: '600',
    marginBottom: 4,
  },
  featureDesc: {
    fontSize: 11,
    color: '#666',
    textAlign: 'center',
  },
  earnSection: {
    marginBottom: 40,
  },
  earnTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
    marginBottom: 16,
  },
  earnCard: {
    backgroundColor: '#f9f9f9',
    borderRadius: 16,
    padding: 20,
    gap: 12,
  },
  earnItem: {
    fontSize: 15,
    color: '#333',
    fontWeight: '500',
  },
});