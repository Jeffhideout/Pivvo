import { useRouter } from 'expo-router';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, firestore } from '../firebaseConfig';

// ─── Constants ────────────────────────────────────────────────────────────────

const COIN_PACKAGES = [
  { id: '1', name: 'Starter Pack', coins: 50, price: '$0.99', ksh: 'KSH 130', popular: false, bonus: 0, color: '#FF8C00' },
  { id: '2', name: 'Bronze Pack', coins: 150, price: '$2.99', ksh: 'KSH 390', popular: false, bonus: 10, color: '#CD7F32' },
  { id: '3', name: 'Silver Pack', coins: 350, price: '$4.99', ksh: 'KSH 650', popular: true, bonus: 50, color: '#C0C0C0' },
  { id: '4', name: 'Gold Pack', coins: 800, price: '$9.99', ksh: 'KSH 1,300', popular: false, bonus: 100, color: '#FFD700' },
  { id: '5', name: 'Diamond Pack', coins: 2000, price: '$19.99', ksh: 'KSH 2,600', popular: false, bonus: 300, color: '#00BFFF' },
];

const COIN_FEATURES = [
  { icon: '⭐', name: 'Super Like', cost: 10, desc: 'Stand out from the crowd' },
  { icon: '💫', name: 'Mega Like', cost: 25, desc: 'Stay top of their stack 24hrs' },
  { icon: '↩️', name: 'Rewind', cost: 5, desc: 'Take back your last swipe' },
  { icon: '⚡', name: 'Swipe Surge', cost: 50, desc: 'Unlimited swipes for 24hrs' },
  { icon: '🚀', name: 'Profile Boost', cost: 30, desc: '10x more visibility 30mins' },
  { icon: '👑', name: 'Top Pick', cost: 50, desc: 'Featured with gold crown 24hrs' },
  { icon: '💡', name: 'Spotlight', cost: 100, desc: '#1 in your area for 1 hour' },
  { icon: '👁️', name: 'See Who Liked', cost: 20, desc: 'Reveal your secret admirers' },
  { icon: '📊', name: 'Compatibility', cost: 15, desc: 'See exact match percentage' },
  { icon: '⏳', name: 'Match Extension', cost: 10, desc: 'Extend expiring match 7 days' },
  { icon: '💬', name: 'Icebreaker', cost: 15, desc: 'Message before matching' },
  { icon: '🎤', name: 'Voice Note', cost: 5, desc: 'Send voice message in chat' },
  { icon: '🌹', name: 'Rose', cost: 10, desc: 'Send a virtual rose' },
  { icon: '💎', name: 'Diamond Gift', cost: 50, desc: 'Send a premium gift' },
  { icon: '👑', name: 'Crown Gift', cost: 100, desc: 'Most exclusive virtual gift' },
  { icon: '🕵️', name: 'Incognito', cost: 40, desc: 'Browse without being seen' },
  { icon: '🔒', name: 'Profile Lock', cost: 25, desc: 'Only matches see your profile' },
];

const EARN_TASKS = [
  { id: 'daily_login', icon: '📅', label: 'Daily Login', coins: 5, desc: 'Every day you open Pivvo' },
  { id: 'complete_profile', icon: '✅', label: 'Complete Profile', coins: 20, desc: 'Fill in your dating profile' },
  { id: 'verify_photo', icon: '📸', label: 'Verify Photo', coins: 30, desc: 'Verify your identity' },
  { id: 'invite_friend', icon: '👥', label: 'Invite Friend', coins: 25, desc: 'Per friend who joins Pivvo' },
  { id: 'first_match', icon: '💘', label: 'First Match', coins: 10, desc: 'Celebrate your first match' },
  { id: 'weekly_active', icon: '🗓️', label: 'Weekly Active', coins: 15, desc: 'Be active 5 days in a row' },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function Coins() {
  const router = useRouter();
  const user = auth.currentUser;

  const [coins, setCoins] = useState(0);
  const [activeTab, setActiveTab] = useState<'buy' | 'spend' | 'earn'>('buy');
  const [transactions, setTransactions] = useState<any[]>([]);
  const [claimedTasks, setClaimedTasks] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);

  // ── Load real data ─────────────────────────────────────────────────────────

  useEffect(() => {
    if (!user) return;

    // Live coin balance
    const unsubCoins = onSnapshot(doc(firestore, 'users', user.uid), (snap) => {
      if (snap.exists()) {
        setCoins(snap.data().coins || 0);
      }
      setLoading(false);
    });

    // Load recent transactions
    loadTransactions();

    // Load claimed earn tasks
    loadClaimedTasks();

    return unsubCoins;
  }, [user?.uid]);

  const loadTransactions = async () => {
    if (!user) return;
    try {
      const snap = await getDocs(
        query(
          collection(firestore, 'coinTransactions'),
          where('userId', '==', user.uid),
          orderBy('timestamp', 'desc'),
          limit(20)
        )
      );
      setTransactions(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) { console.error('loadTransactions:', e); }
  };

  const loadClaimedTasks = async () => {
    if (!user) return;
    try {
      const snap = await getDocs(
        query(
          collection(firestore, 'earnedCoins'),
          where('userId', '==', user.uid)
        )
      );
      setClaimedTasks(snap.docs.map(d => d.data().taskId));
    } catch (e) { console.error('loadClaimedTasks:', e); }
  };

  // ── Add coins to Firebase ──────────────────────────────────────────────────

  const addCoins = async (amount: number, reason: string, packageId?: string) => {
    if (!user) return;
    try {
      await updateDoc(doc(firestore, 'users', user.uid), {
        coins: increment(amount),
      });
      await addDoc(collection(firestore, 'coinTransactions'), {
        userId: user.uid,
        amount: +amount,
        reason,
        packageId: packageId || null,
        timestamp: serverTimestamp(),
      });
      await loadTransactions();
    } catch (e) {
      console.error('addCoins:', e);
      throw e;
    }
  };

  // ── Deduct coins from Firebase ─────────────────────────────────────────────

  const deductCoins = async (amount: number, reason: string): Promise<boolean> => {
    if (!user) return false;
    if (coins < amount) {
      Alert.alert(
        '🪙 Not Enough Coins',
        `${reason} costs ${amount} coins! You have ${coins} coins.\n\nBuy more coins to continue!`,
        [
          { text: 'Buy Coins', onPress: () => setActiveTab('buy') },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
      return false;
    }
    try {
      await updateDoc(doc(firestore, 'users', user.uid), {
        coins: increment(-amount),
      });
      await addDoc(collection(firestore, 'coinTransactions'), {
        userId: user.uid,
        amount: -amount,
        reason,
        timestamp: serverTimestamp(),
      });
      await loadTransactions();
      return true;
    } catch (e) {
      console.error('deductCoins:', e);
      return false;
    }
  };

  // ── Handle Buy ─────────────────────────────────────────────────────────────

  const handleBuy = (pkg: any) => {
    const total = pkg.coins + pkg.bonus;
    Alert.alert(
      `Buy ${pkg.name}?`,
      `Get ${pkg.coins} coins${pkg.bonus ? ` + ${pkg.bonus} bonus` : ''} for ${pkg.price} (${pkg.ksh})\n\nPay via M-PESA or Card?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: '📱 Pay via M-PESA',
          onPress: () => {
            Alert.alert(
              '📱 M-PESA Payment',
              `An STK Push will be sent to your phone!\n\nAmount: ${pkg.ksh}\n\nEnter your M-PESA PIN to complete!`,
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Confirm!',
                  onPress: async () => {
                    setPurchasing(true);
                    try {
                      await addCoins(
                        total,
                        `Purchased ${pkg.name} (${pkg.coins} + ${pkg.bonus} bonus)`,
                        pkg.id
                      );
                      // Log purchase
                      await addDoc(collection(firestore, 'purchases'), {
                        userId: user!.uid,
                        packageId: pkg.id,
                        packageName: pkg.name,
                        coins: total,
                        price: pkg.price,
                        ksh: pkg.ksh,
                        method: 'mpesa',
                        status: 'completed',
                        timestamp: serverTimestamp(),
                      });
                      Alert.alert(
                        '🎉 Coins Added!',
                        `${total} Pivvo Coins have been added to your account! Happy swiping! 💘`
                      );
                    } catch (e) {
                      Alert.alert('Error', 'Could not complete purchase. Please try again.');
                    } finally {
                      setPurchasing(false);
                    }
                  },
                },
              ]
            );
          },
        },
        {
          text: '💳 Pay via Card',
          onPress: () => Alert.alert('Card Payment', 'Card payment coming soon! Use M-PESA for now! 📱'),
        },
      ]
    );
  };

  // ── Handle Feature Use ─────────────────────────────────────────────────────

  const handleUseFeature = (feature: any) => {
    Alert.alert(
      `Use ${feature.name}?`,
      `This will cost ${feature.cost} coins. You have ${coins} coins.\n\n${feature.desc}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: `Use — ${feature.cost} 🪙`,
          onPress: async () => {
            const ok = await deductCoins(feature.cost, `Used ${feature.name}`);
            if (ok) {
              // Save feature activation to Firebase
              await addDoc(collection(firestore, 'featureActivations'), {
                userId: user!.uid,
                feature: feature.name,
                cost: feature.cost,
                timestamp: serverTimestamp(),
                expiresAt: feature.name === 'Profile Boost'
                  ? new Date(Date.now() + 30 * 60 * 1000)
                  : feature.name === 'Swipe Surge'
                    ? new Date(Date.now() + 24 * 60 * 60 * 1000)
                    : null,
              });
              Alert.alert('✅ Activated!', `${feature.icon} ${feature.name} is now active! ${feature.desc}`);
            }
          },
        },
      ]
    );
  };

  // ── Handle Earn Task ───────────────────────────────────────────────────────

  const handleEarnTask = async (task: any) => {
    if (!user) return;

    // Check if already claimed (for one-time tasks)
    const oneTimeTasks = ['complete_profile', 'verify_photo', 'first_match'];
    if (oneTimeTasks.includes(task.id) && claimedTasks.includes(task.id)) {
      Alert.alert('Already Claimed', `You already earned coins for "${task.label}"!`);
      return;
    }

    // Daily login — check if claimed today
    if (task.id === 'daily_login') {
      const today = new Date().toDateString();
      const snap = await getDocs(
        query(
          collection(firestore, 'earnedCoins'),
          where('userId', '==', user.uid),
          where('taskId', '==', 'daily_login'),
          where('date', '==', today)
        )
      );
      if (!snap.empty) {
        Alert.alert('Already Claimed', 'Come back tomorrow for your daily bonus! 📅');
        return;
      }
    }

    // Verify profile complete for that task
    if (task.id === 'complete_profile') {
      const snap = await getDoc(doc(firestore, 'datingProfiles', user.uid));
      if (!snap.exists()) {
        Alert.alert(
          'Complete Your Profile First',
          'Fill in your dating profile to earn this reward!',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Go to Profile', onPress: () => router.push('/dating-profile' as any) },
          ]
        );
        return;
      }
    }

    Alert.alert(
      `${task.icon} ${task.label}`,
      `Earn ${task.coins} free coins!\n\n${task.desc}`,
      [
        { text: 'Later', style: 'cancel' },
        {
          text: 'Claim! 🪙',
          onPress: async () => {
            try {
              await addCoins(task.coins, `Earned: ${task.label}`);
              // Record claimed task
              await addDoc(collection(firestore, 'earnedCoins'), {
                userId: user.uid,
                taskId: task.id,
                coins: task.coins,
                date: new Date().toDateString(),
                timestamp: serverTimestamp(),
              });
              setClaimedTasks(prev => [...prev, task.id]);
              Alert.alert('🎉 Coins Earned!', `You earned ${task.coins} free Pivvo Coins! Keep going! 💪`);
            } catch (e) {
              Alert.alert('Error', 'Could not claim coins. Please try again.');
            }
          },
        },
      ]
    );
  };

  // ─── Render ────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color="#FF4458" size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/home' as any)}>
          <Text style={styles.backText}>← Home</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>🪙 Pivvo Coins</Text>
        <View style={styles.coinDisplay}>
          <Text style={styles.coinDisplayText}>🪙 {coins}</Text>
        </View>
      </View>

      {/* Balance Card */}
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Your Balance</Text>
        <Text style={styles.balanceAmount}>🪙 {coins}</Text>
        <Text style={styles.balanceName}>{user?.displayName || 'Pivvo User'}</Text>
        <Text style={styles.balanceSubtext}>
          Use coins to unlock premium dating features!
        </Text>
        <TouchableOpacity style={styles.buyMoreBtn} onPress={() => setActiveTab('buy')}>
          <Text style={styles.buyMoreBtnText}>+ Buy More Coins</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {[
          { key: 'buy', label: '💳 Buy' },
          { key: 'spend', label: '✨ Spend' },
          { key: 'earn', label: '🎁 Earn Free' },
        ].map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key as any)}>
            <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>

        {/* ── BUY TAB ── */}
        {activeTab === 'buy' && (
          <View style={styles.tabContent}>
            <Text style={styles.sectionTitle}>Choose a Package</Text>
            <Text style={styles.sectionSubtitle}>
              Pay with M-PESA — fast, safe and trusted! 📱
            </Text>

            {purchasing && (
              <View style={styles.purchasingBanner}>
                <ActivityIndicator color="#fff" size="small" />
                <Text style={styles.purchasingText}>Processing payment...</Text>
              </View>
            )}

            {COIN_PACKAGES.map(pkg => (
              <TouchableOpacity
                key={pkg.id}
                style={[styles.packageCard, pkg.popular && styles.popularCard]}
                onPress={() => handleBuy(pkg)}
                disabled={purchasing}>
                {pkg.popular && (
                  <View style={styles.popularBadge}>
                    <Text style={styles.popularText}>⭐ MOST POPULAR</Text>
                  </View>
                )}
                <View style={styles.packageLeft}>
                  <View style={[styles.packageIconContainer, { backgroundColor: pkg.color + '22' }]}>
                    <Text style={styles.packageIcon}>🪙</Text>
                  </View>
                  <View>
                    <Text style={styles.packageCoins}>{pkg.coins + pkg.bonus} coins</Text>
                    <Text style={styles.packageName}>{pkg.name}</Text>
                    {pkg.bonus > 0 && (
                      <Text style={styles.packageBonus}>+{pkg.bonus} bonus! 🎁</Text>
                    )}
                  </View>
                </View>
                <View style={styles.packageRight}>
                  <Text style={[styles.packagePrice, pkg.popular && { color: '#FF4458' }]}>
                    {pkg.price}
                  </Text>
                  <Text style={styles.packageKsh}>{pkg.ksh}</Text>
                  <View style={[styles.buyBtn, { backgroundColor: pkg.popular ? '#FF4458' : '#FFF0F0' }]}>
                    <Text style={[styles.buyBtnText, { color: pkg.popular ? '#fff' : '#FF4458' }]}>
                      Buy →
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}

            {/* Transaction History */}
            {transactions.length > 0 && (
              <>
                <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Recent Transactions</Text>
                {transactions.slice(0, 5).map(tx => (
                  <View key={tx.id} style={styles.txCard}>
                    <Text style={styles.txIcon}>{tx.amount > 0 ? '➕' : '➖'}</Text>
                    <View style={styles.txInfo}>
                      <Text style={styles.txReason}>{tx.reason}</Text>
                      <Text style={styles.txDate}>
                        {tx.timestamp?.toDate?.()?.toLocaleDateString() || 'Recently'}
                      </Text>
                    </View>
                    <Text style={[styles.txAmount,
                      { color: tx.amount > 0 ? '#00cc44' : '#FF4458' }]}>
                      {tx.amount > 0 ? '+' : ''}{tx.amount} 🪙
                    </Text>
                  </View>
                ))}
              </>
            )}

            <View style={styles.paymentNote}>
              <Text style={styles.paymentNoteTitle}>💳 Payment Methods</Text>
              <Text style={styles.paymentNoteText}>📱 M-PESA — Instant and free</Text>
              <Text style={styles.paymentNoteText}>💳 Card — Coming soon</Text>
              <Text style={styles.paymentNoteText}>🏦 Bank Transfer — Coming soon</Text>
            </View>
          </View>
        )}

        {/* ── SPEND TAB ── */}
        {activeTab === 'spend' && (
          <View style={styles.tabContent}>
            <Text style={styles.sectionTitle}>Unlock Features</Text>
            <Text style={styles.sectionSubtitle}>
              You have {coins} coins — tap any feature to use it!
            </Text>
            <View style={styles.featuresGrid}>
              {COIN_FEATURES.map(feature => (
                <TouchableOpacity
                  key={feature.name}
                  style={[styles.featureCard,
                    coins < feature.cost && styles.featureCardDisabled]}
                  onPress={() => handleUseFeature(feature)}>
                  <Text style={styles.featureIcon}>{feature.icon}</Text>
                  <Text style={styles.featureName}>{feature.name}</Text>
                  <Text style={[styles.featureCost,
                    coins < feature.cost && styles.featureCostDisabled]}>
                    🪙 {feature.cost}
                  </Text>
                  <Text style={styles.featureDesc}>{feature.desc}</Text>
                  {coins < feature.cost && (
                    <View style={styles.featureLocked}>
                      <Text style={styles.featureLockedText}>🔒</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* ── EARN TAB ── */}
        {activeTab === 'earn' && (
          <View style={styles.tabContent}>
            <Text style={styles.sectionTitle}>Earn Free Coins! 🎁</Text>
            <Text style={styles.sectionSubtitle}>
              Complete these activities to earn free Pivvo Coins!
            </Text>
            {EARN_TASKS.map((task) => {
              const oneTime = ['complete_profile', 'verify_photo', 'first_match'].includes(task.id);
              const claimed = claimedTasks.includes(task.id);
              return (
                <TouchableOpacity
                  key={task.id}
                  style={[styles.earnCard, claimed && styles.earnCardClaimed]}
                  onPress={() => handleEarnTask(task)}
                  disabled={oneTime && claimed}>
                  <View style={styles.earnIconContainer}>
                    <Text style={styles.earnIcon}>{task.icon}</Text>
                  </View>
                  <View style={styles.earnInfo}>
                    <Text style={styles.earnLabel}>{task.label}</Text>
                    <Text style={styles.earnDesc}>{task.desc}</Text>
                    {oneTime && claimed && (
                      <Text style={styles.claimedText}>✅ Already claimed</Text>
                    )}
                  </View>
                  <View style={styles.earnCoins}>
                    <Text style={[styles.earnCoinsText,
                      claimed && oneTime && { color: '#ccc' }]}>
                      +{task.coins}
                    </Text>
                    <Text style={styles.earnCoinsLabel}>🪙</Text>
                  </View>
                </TouchableOpacity>
              );
            })}

            <View style={styles.coinPsychCard}>
              <Text style={styles.coinPsychTitle}>💡 Did You Know?</Text>
              <Text style={styles.coinPsychText}>
                You can earn up to 105 free coins just by completing your profile, verifying your photo and inviting 3 friends! That's enough for a Profile Boost AND a Super Like!
              </Text>
            </View>
          </View>
        )}

      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF0F0' },
  loadingContainer: { flex: 1, backgroundColor: '#FFF0F0', alignItems: 'center', justifyContent: 'center' },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 50, paddingBottom: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#FFE0E0' },
  backText: { fontSize: 16, color: '#FF4458', fontWeight: '600' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  coinDisplay: { backgroundColor: '#FFF0F0', borderRadius: 20, paddingVertical: 6, paddingHorizontal: 12, borderWidth: 1, borderColor: '#FFD0D0' },
  coinDisplayText: { fontSize: 14, fontWeight: '700', color: '#FF4458' },

  balanceCard: { backgroundColor: '#FF4458', padding: 24, alignItems: 'center' },
  balanceLabel: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginBottom: 8 },
  balanceAmount: { fontSize: 48, fontWeight: 'bold', color: '#fff', marginBottom: 4 },
  balanceName: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginBottom: 8 },
  balanceSubtext: { fontSize: 13, color: 'rgba(255,255,255,0.7)', textAlign: 'center', marginBottom: 16 },
  buyMoreBtn: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 20, paddingVertical: 8, paddingHorizontal: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  buyMoreBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },

  tabs: { flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#FFE0E0' },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabActive: { borderBottomWidth: 3, borderBottomColor: '#FF4458' },
  tabText: { fontSize: 13, color: '#888', fontWeight: '600' },
  tabTextActive: { color: '#FF4458' },

  tabContent: { padding: 16, paddingBottom: 40 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', color: '#333', marginBottom: 6 },
  sectionSubtitle: { fontSize: 14, color: '#888', marginBottom: 20, lineHeight: 22 },

  purchasingBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FF4458', borderRadius: 12, padding: 12, marginBottom: 16 },
  purchasingText: { color: '#fff', fontSize: 14, fontWeight: '600' },

  packageCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#FFE0E0', position: 'relative', overflow: 'hidden' },
  popularCard: { borderColor: '#FF4458', borderWidth: 2, backgroundColor: '#FFF8F8' },
  popularBadge: { position: 'absolute', top: 0, right: 0, backgroundColor: '#FF4458', paddingVertical: 4, paddingHorizontal: 12, borderBottomLeftRadius: 12 },
  popularText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  packageLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  packageIconContainer: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  packageIcon: { fontSize: 24 },
  packageCoins: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  packageName: { fontSize: 13, color: '#888' },
  packageBonus: { fontSize: 12, color: '#00cc44', fontWeight: '700' },
  packageRight: { alignItems: 'flex-end', gap: 4 },
  packagePrice: { fontSize: 18, fontWeight: '700', color: '#333' },
  packageKsh: { fontSize: 12, color: '#888', marginBottom: 4 },
  buyBtn: { borderRadius: 8, paddingVertical: 6, paddingHorizontal: 14 },
  buyBtnText: { fontSize: 13, fontWeight: '700' },

  txCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 8, gap: 12, borderWidth: 1, borderColor: '#FFE0E0' },
  txIcon: { fontSize: 20 },
  txInfo: { flex: 1 },
  txReason: { fontSize: 14, color: '#333', fontWeight: '500' },
  txDate: { fontSize: 12, color: '#999', marginTop: 2 },
  txAmount: { fontSize: 15, fontWeight: '700' },

  paymentNote: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginTop: 8, borderWidth: 1, borderColor: '#FFE0E0' },
  paymentNoteTitle: { fontSize: 15, fontWeight: '700', color: '#333', marginBottom: 8 },
  paymentNoteText: { fontSize: 14, color: '#666', lineHeight: 24 },

  featuresGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  featureCard: { backgroundColor: '#fff', borderRadius: 16, padding: 14, width: '47%', alignItems: 'center', borderWidth: 1, borderColor: '#FFE0E0', position: 'relative', overflow: 'hidden' },
  featureCardDisabled: { opacity: 0.6 },
  featureIcon: { fontSize: 30, marginBottom: 6 },
  featureName: { fontSize: 13, fontWeight: '700', color: '#333', marginBottom: 4, textAlign: 'center' },
  featureCost: { fontSize: 13, color: '#FF4458', fontWeight: '700', marginBottom: 4 },
  featureCostDisabled: { color: '#ccc' },
  featureDesc: { fontSize: 11, color: '#888', textAlign: 'center', lineHeight: 16 },
  featureLocked: { position: 'absolute', top: 6, right: 6 },
  featureLockedText: { fontSize: 14 },

  earnCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 10, gap: 12, borderWidth: 1, borderColor: '#FFE0E0' },
  earnCardClaimed: { opacity: 0.6, backgroundColor: '#f9f9f9' },
  earnIconContainer: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#FFF0F0', alignItems: 'center', justifyContent: 'center' },
  earnIcon: { fontSize: 26 },
  earnInfo: { flex: 1 },
  earnLabel: { fontSize: 15, fontWeight: '700', color: '#333', marginBottom: 4 },
  earnDesc: { fontSize: 13, color: '#888' },
  claimedText: { fontSize: 12, color: '#00cc44', fontWeight: '600', marginTop: 4 },
  earnCoins: { alignItems: 'center' },
  earnCoinsText: { fontSize: 20, fontWeight: 'bold', color: '#FF4458' },
  earnCoinsLabel: { fontSize: 16 },

  coinPsychCard: { backgroundColor: '#FFF0F0', borderRadius: 16, padding: 20, marginTop: 8, borderWidth: 1, borderColor: '#FFD0D0' },
  coinPsychTitle: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 8 },
  coinPsychText: { fontSize: 14, color: '#555', lineHeight: 22 },
});