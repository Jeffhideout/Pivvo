import { useRouter } from 'expo-router';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, firestore } from '../firebaseConfig';

// ─── Constants ────────────────────────────────────────────────────────────────

const MPESA_NUMBER = '0119141081';
const WHATSAPP_NUMBER = '254769058707';

const COIN_PACKAGES = [
  { id: '1', name: 'Starter Pack', coins: 50, bonus: 0, ksh: 'KSH 130', popular: false, color: '#FF8C00' },
  { id: '2', name: 'Bronze Pack', coins: 150, bonus: 10, ksh: 'KSH 390', popular: false, color: '#CD7F32' },
  { id: '3', name: 'Silver Pack', coins: 350, bonus: 50, ksh: 'KSH 650', popular: true, color: '#C0C0C0' },
  { id: '4', name: 'Gold Pack', coins: 800, bonus: 100, ksh: 'KSH 1,300', popular: false, color: '#FFD700' },
  { id: '5', name: 'Diamond Pack', coins: 2000, bonus: 300, ksh: 'KSH 2,600', popular: false, color: '#00BFFF' },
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
  { id: 'daily_login', icon: '📅', label: 'Daily Login', coins: 5, desc: 'Open the app every day', oneTime: false },
  { id: 'complete_profile', icon: '✅', label: 'Complete Profile', coins: 20, desc: 'Fill in your dating profile completely', oneTime: true },
  { id: 'first_match', icon: '💘', label: 'First Match', coins: 10, desc: 'Get your first dating match', oneTime: true },
  { id: 'weekly_active', icon: '🗓️', label: 'Weekly Active', coins: 15, desc: 'Be active 5 days in a row', oneTime: false },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function Coins() {
  const router = useRouter();
  const user = auth.currentUser;

  // Core state
  const [coins, setCoins] = useState(0);
  const [activeTab, setActiveTab] = useState<'buy' | 'spend' | 'earn'>('buy');
  const [loading, setLoading] = useState(true);
  const [claimedTasks, setClaimedTasks] = useState<string[]>([]);

  // Payment flow
  const [paymentStep, setPaymentStep] = useState(0);
  const [selectedPackage, setSelectedPackage] = useState<any>(null);
  const [mpesaCode, setMpesaCode] = useState('');
  const [paymentLoading, setPaymentLoading] = useState(false);

  // ── Load real coin balance from Firebase ───────────────────────────────────

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    const unsub = onSnapshot(
      doc(firestore, 'users', user.uid),
      (snap) => {
        setCoins(snap.exists() ? snap.data().coins || 0 : 0);
        setLoading(false);
      },
      () => setLoading(false)
    );
    loadClaimedTasks();
    return unsub;
  }, [user?.uid]);

  const loadClaimedTasks = async () => {
    if (!user) return;
    try {
      const snap = await getDocs(
        query(collection(firestore, 'earnedCoins'), where('userId', '==', user.uid))
      );
      setClaimedTasks(snap.docs.map(d => d.data().taskId));
    } catch (e) {
      setClaimedTasks([]);
    }
  };

  // ── Deduct coins — used for spending features ──────────────────────────────

  const deductCoins = async (amount: number, reason: string): Promise<boolean> => {
    if (!user) return false;
    if (coins < amount) {
      window.alert(`Not enough coins!\n\n${reason} costs ${amount} coins.\nYou have ${coins} coins.\n\nBuy more coins to continue.`);
      setActiveTab('buy');
      return false;
    }
    try {
      await updateDoc(doc(firestore, 'users', user.uid), { coins: increment(-amount) });
      await addDoc(collection(firestore, 'coinTransactions'), {
        userId: user.uid,
        amount: -amount,
        reason,
        timestamp: serverTimestamp(),
      });
      return true;
    } catch (e) {
      window.alert('Error spending coins. Please try again.');
      return false;
    }
  };

  // ── Add coins — ONLY called for earn tasks, NOT for purchases ─────────────

  const addEarnedCoins = async (amount: number, reason: string) => {
    if (!user) return;
    await updateDoc(doc(firestore, 'users', user.uid), { coins: increment(amount) });
    await addDoc(collection(firestore, 'coinTransactions'), {
      userId: user.uid,
      amount,
      reason,
      timestamp: serverTimestamp(),
    });
  };

  // ── BUY: Step 1 — Show payment instructions ────────────────────────────────

  const handleBuy = (pkg: any) => {
    setSelectedPackage({ ...pkg, total: pkg.coins + pkg.bonus });
    setPaymentStep(1);
  };

  // ── BUY: Step 2 — User submits M-PESA code (NO coins added here) ──────────

  const handleConfirmPayment = async () => {
    if (!mpesaCode.trim() || mpesaCode.length < 6) {
      window.alert('Please enter a valid M-PESA transaction code!\n\nExample: QGH7X12345');
      return;
    }
    if (!user || !selectedPackage) return;
    setPaymentLoading(true);
    try {
      // Save payment REQUEST only — coins are NOT added here
      // You manually verify in Firebase and add coins yourself
      await addDoc(collection(firestore, 'paymentRequests'), {
        userId: user.uid,
        userName: user.displayName || 'User',
        userEmail: user.email || '',
        packageId: selectedPackage.id,
        packageName: selectedPackage.name,
        coinsToAdd: selectedPackage.total,
        amount: selectedPackage.ksh,
        mpesaCode: mpesaCode.trim().toUpperCase(),
        status: 'pending', // You change this to 'completed' after verifying
        timestamp: serverTimestamp(),
      });

      setPaymentStep(0);
      setMpesaCode('');
      setSelectedPackage(null);

      window.alert(
        `✅ Payment Request Submitted!\n\n` +
        `Transaction Code: ${mpesaCode.toUpperCase()}\n` +
        `Package: ${selectedPackage.name}\n` +
        `Coins: ${selectedPackage.total} 🪙\n\n` +
        `Your coins will be added within 1-2 hours after we verify your payment.\n\n` +
        `For faster processing, WhatsApp us at:\n+${WHATSAPP_NUMBER}`
      );
    } catch (e) {
      console.error('handleConfirmPayment:', e);
      window.alert('Error submitting payment request. Please try again or WhatsApp us.');
    } finally {
      setPaymentLoading(false);
    }
  };

  // ── SPEND: Use a feature with real coin deduction ─────────────────────────

  const handleUseFeature = async (feature: any) => {
    if (coins < feature.cost) {
      window.alert(
        `Not enough coins!\n\n` +
        `${feature.name} costs ${feature.cost} coins.\n` +
        `You have ${coins} coins.\n\n` +
        `Buy more coins to unlock this feature.`
      );
      setActiveTab('buy');
      return;
    }
    const confirm = window.confirm(
      `Use ${feature.name}?\n\n` +
      `Cost: ${feature.cost} coins\n` +
      `Your balance: ${coins} coins\n\n` +
      `${feature.desc}\n\n` +
      `Click OK to confirm.`
    );
    if (!confirm) return;

    const ok = await deductCoins(feature.cost, `Used: ${feature.name}`);
    if (ok) {
      await addDoc(collection(firestore, 'featureActivations'), {
        userId: user!.uid,
        feature: feature.name,
        cost: feature.cost,
        timestamp: serverTimestamp(),
      });
      window.alert(`✅ ${feature.icon} ${feature.name} Activated!\n\n${feature.desc}`);
    }
  };

  // ── EARN: Claim coins only after verifying task completion ────────────────

  const handleEarnTask = async (task: any) => {
    if (!user) return;

    // Check one-time tasks already claimed
    if (task.oneTime && claimedTasks.includes(task.id)) {
      window.alert(`You already claimed "${task.label}"!\n\nThis is a one-time reward.`);
      return;
    }

    // Daily login — check if already claimed today
    if (task.id === 'daily_login') {
      const today = new Date().toDateString();
      const snap = await getDocs(query(
        collection(firestore, 'earnedCoins'),
        where('userId', '==', user.uid),
        where('taskId', '==', 'daily_login'),
        where('date', '==', today)
      ));
      if (!snap.empty) {
        window.alert('Daily bonus already claimed today!\n\nCome back tomorrow 📅');
        return;
      }
    }

    // Complete profile — must actually have a dating profile saved
    if (task.id === 'complete_profile') {
      const snap = await getDoc(doc(firestore, 'datingProfiles', user.uid));
      if (!snap.exists()) {
        window.alert(
          'You need to complete your Dating Profile first!\n\n' +
          'Go to Dating Profile, fill in all fields and save it.\n' +
          'Then come back to claim your coins.'
        );
        return;
      }
      const data = snap.data();
      if (!data.bio || !data.age || !data.gender || !data.interests?.length) {
        window.alert(
          'Your Dating Profile is not complete yet!\n\n' +
          'Make sure you have filled in:\n' +
          '• Bio\n• Age\n• Gender\n• At least 3 interests\n\n' +
          'Then come back to claim your coins.'
        );
        return;
      }
    }

    // First match — must actually have a real match
    if (task.id === 'first_match') {
      const snap = await getDocs(query(
        collection(firestore, 'matches'),
        where('users', 'array-contains', user.uid),
        where('status', '==', 'matched')
      ));
      if (snap.empty) {
        window.alert(
          'You need your first match before claiming this!\n\n' +
          'Go to Dating mode and start swiping to get a match.\n' +
          'Then come back to claim your coins.'
        );
        return;
      }
    }

    // Weekly active — check if active 5 days this week
    if (task.id === 'weekly_active') {
      const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const snap = await getDocs(query(
        collection(firestore, 'earnedCoins'),
        where('userId', '==', user.uid),
        where('taskId', '==', 'daily_login')
      ));
      const recentLogins = snap.docs.filter(d => {
        const date = d.data().timestamp?.toDate?.();
        return date && date > oneWeekAgo;
      });
      if (recentLogins.length < 5) {
        window.alert(
          `You need to be active 5 days this week!\n\n` +
          `You have been active ${recentLogins.length} day(s) this week.\n\n` +
          `Keep claiming your daily login bonus every day!`
        );
        return;
      }
    }

    // All checks passed — confirm and award coins
    const confirm = window.confirm(
      `Claim ${task.coins} free coins!\n\n` +
      `Task: ${task.label}\n` +
      `Reward: +${task.coins} 🪙\n\n` +
      `Click OK to claim your coins!`
    );
    if (!confirm) return;

    try {
      await addEarnedCoins(task.coins, `Earned: ${task.label}`);
      await addDoc(collection(firestore, 'earnedCoins'), {
        userId: user.uid,
        taskId: task.id,
        coins: task.coins,
        date: new Date().toDateString(),
        timestamp: serverTimestamp(),
      });
      if (task.oneTime) {
        setClaimedTasks(prev => [...prev, task.id]);
      }
      window.alert(`🎉 You earned ${task.coins} free Pivvo Coins!\n\nNew balance: ${coins + task.coins} 🪙`);
    } catch (e) {
      console.error('handleEarnTask:', e);
      window.alert('Error claiming coins. Please try again.');
    }
  };

  // ─── Render ────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color="#FF4458" size="large" />
        <Text style={{ color: '#888', marginTop: 16 }}>Loading your coins...</Text>
      </View>
    );
  }

  // ── Payment Screen ─────────────────────────────────────────────────────────

  if (paymentStep === 1 && selectedPackage) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => { setPaymentStep(0); setSelectedPackage(null); setMpesaCode(''); }}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>📱 M-PESA Payment</Text>
          <View style={{ width: 60 }} />
        </View>
        <ScrollView>
          <View style={styles.paymentCard}>
            <Text style={styles.paymentTitle}>{selectedPackage.name}</Text>
            <Text style={styles.paymentCoins}>🪙 {selectedPackage.total} Coins</Text>
            <Text style={styles.paymentAmount}>{selectedPackage.ksh}</Text>

            <View style={styles.paymentSteps}>
              <Text style={styles.paymentStepsTitle}>📱 How to Pay:</Text>

              <View style={styles.paymentStep}>
                <View style={styles.stepNum}><Text style={styles.stepNumText}>1</Text></View>
                <View style={styles.stepInfo}>
                  <Text style={styles.stepTitle}>Open M-PESA on your phone</Text>
                  <Text style={styles.stepDesc}>Go to M-PESA → Send Money</Text>
                </View>
              </View>

              <View style={styles.paymentStep}>
                <View style={styles.stepNum}><Text style={styles.stepNumText}>2</Text></View>
                <View style={styles.stepInfo}>
                  <Text style={styles.stepTitle}>Send money to:</Text>
                  <View style={styles.mpesaNumberBox}>
                    <Text style={styles.mpesaNumber}>{MPESA_NUMBER}</Text>
                    <Text style={styles.mpesaName}>Jeff (Pivvo)</Text>
                  </View>
                </View>
              </View>

              <View style={styles.paymentStep}>
                <View style={styles.stepNum}><Text style={styles.stepNumText}>3</Text></View>
                <View style={styles.stepInfo}>
                  <Text style={styles.stepTitle}>Amount to send:</Text>
                  <Text style={styles.paymentAmountBig}>{selectedPackage.ksh}</Text>
                </View>
              </View>

              <View style={styles.paymentStep}>
                <View style={styles.stepNum}><Text style={styles.stepNumText}>4</Text></View>
                <View style={styles.stepInfo}>
                  <Text style={styles.stepTitle}>Enter M-PESA code below</Text>
                  <Text style={styles.stepDesc}>After paying copy the transaction code from your M-PESA SMS (e.g. QGH7X12345) and paste it below</Text>
                </View>
              </View>
            </View>

            <TextInput
              style={styles.mpesaCodeInput}
              placeholder="M-PESA code (e.g. QGH7X12345)"
              placeholderTextColor="#999"
              value={mpesaCode}
              onChangeText={text => setMpesaCode(text.toUpperCase())}
              autoCapitalize="characters"
              maxLength={15}
            />

            <TouchableOpacity
              style={[styles.confirmBtn, paymentLoading && { opacity: 0.7 }]}
              onPress={handleConfirmPayment}
              disabled={paymentLoading}>
              {paymentLoading
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={styles.confirmBtnText}>✅ Submit Payment Request</Text>}
            </TouchableOpacity>

            <View style={styles.importantNote}>
              <Text style={styles.importantNoteTitle}>⚠️ Important</Text>
              <Text style={styles.importantNoteText}>
                Coins are added ONLY after we verify your M-PESA payment. This usually takes 1-2 hours.{'\n\n'}
                For instant verification send your M-PESA screenshot to:{'\n'}
                <Text style={{ fontWeight: '700', color: '#25D366' }}>WhatsApp: +{WHATSAPP_NUMBER}</Text>
              </Text>
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  // ── Main Screen ────────────────────────────────────────────────────────────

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
        <Text style={styles.balanceSubtext}>Use coins to unlock premium dating features!</Text>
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
          <TouchableOpacity key={tab.key}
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
              Pay via M-PESA to {MPESA_NUMBER} · Coins added after verification
            </Text>

            {COIN_PACKAGES.map(pkg => (
              <TouchableOpacity key={pkg.id}
                style={[styles.packageCard, pkg.popular && styles.popularCard]}
                onPress={() => handleBuy(pkg)}>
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
                    {pkg.bonus > 0 && <Text style={styles.packageBonus}>+{pkg.bonus} bonus! 🎁</Text>}
                  </View>
                </View>
                <View style={styles.packageRight}>
                  <Text style={[styles.packageKsh, pkg.popular && { color: '#FF4458', fontWeight: '700' }]}>
                    {pkg.ksh}
                  </Text>
                  <View style={[styles.buyBtn, { backgroundColor: pkg.popular ? '#FF4458' : '#FFF0F0' }]}>
                    <Text style={[styles.buyBtnText, { color: pkg.popular ? '#fff' : '#FF4458' }]}>Buy →</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}

            <View style={styles.paymentInfoCard}>
              <Text style={styles.paymentInfoTitle}>📱 How Payments Work</Text>
              <Text style={styles.paymentInfoText}>
                {'1. Choose a package and tap Buy\n'}
                {'2. Send the amount via M-PESA to '}
                <Text style={{ fontWeight: '700' }}>{MPESA_NUMBER}</Text>
                {'\n3. Enter your M-PESA transaction code\n'}
                {'4. Coins added within 1-2 hours after verification\n\n'}
                {'💬 For instant help WhatsApp: +'}
                <Text style={{ fontWeight: '700', color: '#25D366' }}>{WHATSAPP_NUMBER}</Text>
              </Text>
            </View>
          </View>
        )}

        {/* ── SPEND TAB ── */}
        {activeTab === 'spend' && (
          <View style={styles.tabContent}>
            <Text style={styles.sectionTitle}>Unlock Features</Text>
            <Text style={styles.sectionSubtitle}>
              You have {coins} coins — tap a feature to use it!
            </Text>
            <View style={styles.featuresGrid}>
              {COIN_FEATURES.map(feature => (
                <TouchableOpacity key={feature.name}
                  style={[styles.featureCard, coins < feature.cost && styles.featureCardDisabled]}
                  onPress={() => handleUseFeature(feature)}>
                  <Text style={styles.featureIcon}>{feature.icon}</Text>
                  <Text style={styles.featureName}>{feature.name}</Text>
                  <Text style={[styles.featureCost, coins < feature.cost && styles.featureCostDisabled]}>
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
              Complete real tasks to earn free Pivvo Coins!
            </Text>
            {EARN_TASKS.map(task => {
              const claimed = task.oneTime && claimedTasks.includes(task.id);
              return (
                <TouchableOpacity key={task.id}
                  style={[styles.earnCard, claimed && styles.earnCardClaimed]}
                  onPress={() => handleEarnTask(task)}
                  disabled={claimed}>
                  <View style={styles.earnIconContainer}>
                    <Text style={styles.earnIcon}>{task.icon}</Text>
                  </View>
                  <View style={styles.earnInfo}>
                    <Text style={styles.earnLabel}>{task.label}</Text>
                    <Text style={styles.earnDesc}>{task.desc}</Text>
                    {claimed && <Text style={styles.claimedText}>✅ Already claimed</Text>}
                  </View>
                  <View style={styles.earnCoins}>
                    <Text style={[styles.earnCoinsText, claimed && { color: '#ccc' }]}>+{task.coins}</Text>
                    <Text style={styles.earnCoinsLabel}>🪙</Text>
                  </View>
                </TouchableOpacity>
              );
            })}

            <View style={styles.earnInfoCard}>
              <Text style={styles.earnInfoTitle}>💡 How Earning Works</Text>
              <Text style={styles.earnInfoText}>
                {'• Daily Login: Claim every day you open Pivvo\n'}
                {'• Complete Profile: Fill in your full dating profile\n'}
                {'• First Match: Get your first dating match\n'}
                {'• Weekly Active: Log in 5 days in a row\n\n'}
                {'All tasks are verified automatically before coins are awarded!'}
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
  packageRight: { alignItems: 'flex-end', gap: 6 },
  packageKsh: { fontSize: 16, color: '#333', fontWeight: '600' },
  buyBtn: { borderRadius: 8, paddingVertical: 6, paddingHorizontal: 14 },
  buyBtnText: { fontSize: 13, fontWeight: '700' },

  paymentInfoCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginTop: 8, borderWidth: 1, borderColor: '#FFE0E0' },
  paymentInfoTitle: { fontSize: 15, fontWeight: '700', color: '#333', marginBottom: 10 },
  paymentInfoText: { fontSize: 14, color: '#555', lineHeight: 24 },

  paymentCard: { margin: 16, backgroundColor: '#fff', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#FFE0E0' },
  paymentTitle: { fontSize: 22, fontWeight: 'bold', color: '#333', textAlign: 'center', marginBottom: 4 },
  paymentCoins: { fontSize: 32, fontWeight: 'bold', color: '#FF4458', textAlign: 'center', marginBottom: 4 },
  paymentAmount: { fontSize: 18, color: '#666', textAlign: 'center', marginBottom: 24 },
  paymentSteps: { marginBottom: 20 },
  paymentStepsTitle: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 16 },
  paymentStep: { flexDirection: 'row', gap: 12, marginBottom: 16, alignItems: 'flex-start' },
  stepNum: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#FF4458', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  stepNumText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  stepInfo: { flex: 1 },
  stepTitle: { fontSize: 14, fontWeight: '700', color: '#333', marginBottom: 4 },
  stepDesc: { fontSize: 13, color: '#888', lineHeight: 20 },
  mpesaNumberBox: { backgroundColor: '#FFF0F0', borderRadius: 12, padding: 12, marginTop: 6, borderWidth: 1, borderColor: '#FFD0D0' },
  mpesaNumber: { fontSize: 24, fontWeight: 'bold', color: '#FF4458', textAlign: 'center' },
  mpesaName: { fontSize: 13, color: '#888', textAlign: 'center', marginTop: 2 },
  paymentAmountBig: { fontSize: 28, fontWeight: 'bold', color: '#00cc44', marginTop: 4 },
  mpesaCodeInput: { borderWidth: 2, borderColor: '#FF4458', borderRadius: 12, padding: 14, fontSize: 18, color: '#333', textAlign: 'center', marginBottom: 16, backgroundColor: '#FFF8F8', letterSpacing: 2 },
  confirmBtn: { backgroundColor: '#FF4458', borderRadius: 14, height: 56, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  confirmBtnText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  importantNote: { backgroundColor: '#FFF8F0', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#FFD0A0' },
  importantNoteTitle: { fontSize: 14, fontWeight: '700', color: '#FF8C00', marginBottom: 8 },
  importantNoteText: { fontSize: 13, color: '#555', lineHeight: 22 },

  featuresGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  featureCard: { backgroundColor: '#fff', borderRadius: 16, padding: 14, width: '47%', alignItems: 'center', borderWidth: 1, borderColor: '#FFE0E0', position: 'relative', overflow: 'hidden' },
  featureCardDisabled: { opacity: 0.5 },
  featureIcon: { fontSize: 30, marginBottom: 6 },
  featureName: { fontSize: 13, fontWeight: '700', color: '#333', marginBottom: 4, textAlign: 'center' },
  featureCost: { fontSize: 13, color: '#FF4458', fontWeight: '700', marginBottom: 4 },
  featureCostDisabled: { color: '#ccc' },
  featureDesc: { fontSize: 11, color: '#888', textAlign: 'center', lineHeight: 16 },
  featureLocked: { position: 'absolute', top: 6, right: 6 },
  featureLockedText: { fontSize: 14 },

  earnCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 10, gap: 12, borderWidth: 1, borderColor: '#FFE0E0' },
  earnCardClaimed: { opacity: 0.5, backgroundColor: '#f9f9f9' },
  earnIconContainer: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#FFF0F0', alignItems: 'center', justifyContent: 'center' },
  earnIcon: { fontSize: 26 },
  earnInfo: { flex: 1 },
  earnLabel: { fontSize: 15, fontWeight: '700', color: '#333', marginBottom: 4 },
  earnDesc: { fontSize: 13, color: '#888' },
  claimedText: { fontSize: 12, color: '#00cc44', fontWeight: '600', marginTop: 4 },
  earnCoins: { alignItems: 'center' },
  earnCoinsText: { fontSize: 20, fontWeight: 'bold', color: '#FF4458' },
  earnCoinsLabel: { fontSize: 16 },
  earnInfoCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginTop: 16, borderWidth: 1, borderColor: '#FFE0E0' },
  earnInfoTitle: { fontSize: 15, fontWeight: '700', color: '#333', marginBottom: 10 },
  earnInfoText: { fontSize: 14, color: '#555', lineHeight: 24 },
});