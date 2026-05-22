import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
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
  Modal,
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

// ─── Custom Modal Component ───────────────────────────────────────────────────

interface AppModalProps {
  visible: boolean;
  icon?: string;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel?: () => void;
  confirmColor?: string;
  loading?: boolean;
  children?: React.ReactNode;
}

function AppModal({
  visible, icon, title, message, confirmText = 'OK',
  cancelText, onConfirm, onCancel, confirmColor = '#FF4458',
  loading = false, children,
}: AppModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={modalStyles.overlay}>
        <View style={modalStyles.box}>
          {icon && <Text style={modalStyles.icon}>{icon}</Text>}
          <Text style={modalStyles.title}>{title}</Text>
          <Text style={modalStyles.message}>{message}</Text>
          {children}
          <View style={modalStyles.buttons}>
            {cancelText && onCancel && (
              <TouchableOpacity style={modalStyles.cancelBtn} onPress={onCancel}>
                <Text style={modalStyles.cancelBtnText}>{cancelText}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[modalStyles.confirmBtn, { backgroundColor: confirmColor }, loading && { opacity: 0.7 }]}
              onPress={onConfirm}
              disabled={loading}>
              {loading
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={modalStyles.confirmBtnText}>{confirmText}</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const modalStyles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  box: { backgroundColor: '#fff', borderRadius: 20, padding: 24, width: '100%', maxWidth: 400, alignItems: 'center' },
  icon: { fontSize: 48, marginBottom: 12 },
  title: { fontSize: 20, fontWeight: 'bold', color: '#333', marginBottom: 8, textAlign: 'center' },
  message: { fontSize: 15, color: '#555', textAlign: 'center', lineHeight: 24, marginBottom: 20 },
  buttons: { flexDirection: 'row', gap: 12, width: '100%' },
  cancelBtn: { flex: 1, height: 48, borderRadius: 12, borderWidth: 1, borderColor: '#ddd', alignItems: 'center', justifyContent: 'center' },
  cancelBtnText: { fontSize: 15, color: '#666', fontWeight: '600' },
  confirmBtn: { flex: 1, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  confirmBtnText: { fontSize: 15, color: '#fff', fontWeight: '700' },
});

// ─── Main Component ───────────────────────────────────────────────────────────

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

  // Modal state
  const [modal, setModal] = useState({
    visible: false,
    icon: '',
    title: '',
    message: '',
    confirmText: 'OK',
    cancelText: '',
    confirmColor: '#FF4458',
    onConfirm: () => {},
    onCancel: () => {},
  });
  const [flutterwaveLoading, setFlutterwaveLoading] = useState(false);

  const FLUTTERWAVE_FUNCTION_URL =
    'https://us-central1-pivvo-d8371.cloudfunctions.net/createFlutterwaveCheckout';

  // ── Show modal helper ──────────────────────────────────────────────────────

  const showModal = (config: Partial<typeof modal>) => {
    setModal(prev => ({
      ...prev,
      visible: true,
      cancelText: '',
      confirmText: 'OK',
      confirmColor: '#FF4458',
      onCancel: () => setModal(m => ({ ...m, visible: false })),
      onConfirm: () => setModal(m => ({ ...m, visible: false })),
      ...config,
    }));
  };

  const hideModal = () => setModal(m => ({ ...m, visible: false }));

  // ── Load data ──────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!user) { setLoading(false); return; }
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
    } catch (e) { setClaimedTasks([]); }
  };

  // ── Deduct coins ───────────────────────────────────────────────────────────

  const deductCoins = async (amount: number, reason: string): Promise<boolean> => {
    if (!user) return false;
    if (coins < amount) {
      showModal({
        icon: '🪙',
        title: 'Not Enough Coins',
        message: `You need ${amount} coins for this feature.\n\nYou currently have ${coins} coins.\n\nBuy more coins to continue!`,
        confirmText: 'Buy Coins',
        cancelText: 'Cancel',
        onConfirm: () => { hideModal(); setActiveTab('buy'); },
        onCancel: hideModal,
      });
      return false;
    }
    try {
      await updateDoc(doc(firestore, 'users', user.uid), { coins: increment(-amount) });
      await addDoc(collection(firestore, 'coinTransactions'), {
        userId: user.uid, amount: -amount, reason, timestamp: serverTimestamp(),
      });
      return true;
    } catch (e) {
      showModal({ icon: '❌', title: 'Error', message: 'Could not spend coins. Please try again.' });
      return false;
    }
  };

  // ── Add earned coins ───────────────────────────────────────────────────────

  const addEarnedCoins = async (amount: number, reason: string) => {
    if (!user) return;
    await updateDoc(doc(firestore, 'users', user.uid), { coins: increment(amount) });
    await addDoc(collection(firestore, 'coinTransactions'), {
      userId: user.uid, amount, reason, timestamp: serverTimestamp(),
    });
  };

  // ── BUY ────────────────────────────────────────────────────────────────────

  const handleBuy = (pkg: any) => {
    setSelectedPackage({ ...pkg, total: pkg.coins + pkg.bonus });
    setPaymentStep(1);
  };

  const handleFlutterwaveBuy = async (pkg: any) => {
    if (!user) {
      showModal({
        icon: '⚠️',
        title: 'Sign in first',
        message: 'Please sign in to purchase coins with Flutterwave.',
      });
      return;
    }

    const amount = Number(pkg.ksh.replace(/[^0-9.]/g, ''));
    if (!amount || isNaN(amount)) {
      showModal({
        icon: '❌',
        title: 'Invalid package amount',
        message: 'Unable to start Flutterwave checkout for this package.',
      });
      return;
    }

    setFlutterwaveLoading(true);
    try {
      const response = await fetch(FLUTTERWAVE_FUNCTION_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount,
          currency: 'KES',
          customerEmail: user.email || '',
          customerName: user.displayName || 'Pivvo User',
          packageId: pkg.id,
          packageName: pkg.name,
          coinsToAdd: pkg.coins + pkg.bonus,
          uid: user.uid,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || data.message || 'Unable to create Flutterwave checkout.');
      }

      const link = data.link || data.authorization_url;
      if (!link) {
        throw new Error('Checkout link not returned from Flutterwave service.');
      }

      await WebBrowser.openBrowserAsync(link);
      showModal({
        icon: '🚀',
        title: 'Flutterwave checkout opened',
        message:
          'Complete your payment in the browser, then return to Pivvo. Your purchase is pending verification.',
      });
    } catch (error: any) {
      showModal({
        icon: '❌',
        title: 'Payment error',
        message: error?.message || 'Unable to start Flutterwave payment. Please try again.',
      });
    } finally {
      setFlutterwaveLoading(false);
    }
  };

  const handleConfirmPayment = async () => {
    if (!mpesaCode.trim() || mpesaCode.length < 6) {
      showModal({
        icon: '⚠️',
        title: 'Invalid Code',
        message: 'Please enter a valid M-PESA transaction code.\n\nExample: QGH7X12345\n\nYou can find this in your M-PESA SMS after paying.',
        confirmText: 'OK',
      });
      return;
    }
    if (!user || !selectedPackage) return;
    setPaymentLoading(true);
    try {
      // Save payment request ONLY — coins are NOT added here
      // You manually verify and add coins from Firebase console
      await addDoc(collection(firestore, 'paymentRequests'), {
        userId: user.uid,
        userName: user.displayName || 'User',
        userEmail: user.email || '',
        packageId: selectedPackage.id,
        packageName: selectedPackage.name,
        coinsToAdd: selectedPackage.total,
        amount: selectedPackage.ksh,
        mpesaCode: mpesaCode.trim().toUpperCase(),
        status: 'pending',
        timestamp: serverTimestamp(),
      });
      setPaymentStep(0);
      setMpesaCode('');
      setSelectedPackage(null);
      showModal({
        icon: '✅',
        title: 'Payment Request Submitted!',
        message: `Transaction: ${mpesaCode.toUpperCase()}\nCoins: ${selectedPackage.total} 🪙\n\nYour coins will be added within 1-2 hours after we verify your M-PESA payment.\n\nFor faster processing WhatsApp:\n+${WHATSAPP_NUMBER}`,
        confirmText: 'Got it!',
        confirmColor: '#00cc44',
      });
    } catch (e) {
      showModal({
        icon: '❌',
        title: 'Error',
        message: 'Could not submit payment request. Please try again or WhatsApp us at +' + WHATSAPP_NUMBER,
      });
    } finally {
      setPaymentLoading(false);
    }
  };

  // ── SPEND ──────────────────────────────────────────────────────────────────

  const handleUseFeature = (feature: any) => {
    if (coins < feature.cost) {
      showModal({
        icon: '🪙',
        title: 'Not Enough Coins',
        message: `${feature.icon} ${feature.name} costs ${feature.cost} coins.\n\nYou have ${coins} coins.\n\nBuy more coins to unlock this feature!`,
        confirmText: 'Buy Coins',
        cancelText: 'Cancel',
        onConfirm: () => { hideModal(); setActiveTab('buy'); },
        onCancel: hideModal,
      });
      return;
    }
    showModal({
      icon: feature.icon,
      title: `Use ${feature.name}?`,
      message: `${feature.desc}\n\nThis will cost ${feature.cost} coins.\nYour balance: ${coins} coins`,
      confirmText: `Use — ${feature.cost} 🪙`,
      cancelText: 'Cancel',
      onCancel: hideModal,
      onConfirm: async () => {
        hideModal();
        const ok = await deductCoins(feature.cost, `Used: ${feature.name}`);
        if (ok) {
          await addDoc(collection(firestore, 'featureActivations'), {
            userId: user!.uid,
            feature: feature.name,
            cost: feature.cost,
            timestamp: serverTimestamp(),
          });
          showModal({
            icon: '✅',
            title: 'Activated!',
            message: `${feature.icon} ${feature.name} is now active!\n\n${feature.desc}`,
            confirmText: 'Awesome!',
            confirmColor: '#00cc44',
          });
        }
      },
    });
  };

  // ── EARN ───────────────────────────────────────────────────────────────────

  const handleEarnTask = async (task: any) => {
    if (!user) return;

    // One-time tasks already claimed
    if (task.oneTime && claimedTasks.includes(task.id)) {
      showModal({
        icon: '✅',
        title: 'Already Claimed!',
        message: `You already earned coins for "${task.label}".\n\nThis is a one-time reward.`,
      });
      return;
    }

    // Daily login — once per day
    if (task.id === 'daily_login') {
      const today = new Date().toDateString();
      const snap = await getDocs(query(
        collection(firestore, 'earnedCoins'),
        where('userId', '==', user.uid),
        where('taskId', '==', 'daily_login'),
        where('date', '==', today)
      ));
      if (!snap.empty) {
        showModal({
          icon: '📅',
          title: 'Already Claimed Today!',
          message: 'You already claimed your daily login bonus today.\n\nCome back tomorrow for another 5 coins! 💪',
        });
        return;
      }
    }

    // Complete profile — must have real dating profile
    if (task.id === 'complete_profile') {
      const snap = await getDoc(doc(firestore, 'datingProfiles', user.uid));
      if (!snap.exists() || !snap.data()?.bio || !snap.data()?.age || !snap.data()?.gender) {
        showModal({
          icon: '💘',
          title: 'Complete Your Profile First!',
          message: 'You need to fill in your Dating Profile completely before claiming this reward.\n\nMake sure you have added:\n• Bio\n• Age\n• Gender\n• At least 3 interests',
          confirmText: 'Go to Profile',
          cancelText: 'Later',
          onConfirm: () => { hideModal(); router.push('/dating-profile' as any); },
          onCancel: hideModal,
        });
        return;
      }
    }

    // First match — must have a real match
    if (task.id === 'first_match') {
      const snap = await getDocs(query(
        collection(firestore, 'matches'),
        where('users', 'array-contains', user.uid),
        where('status', '==', 'matched')
      ));
      if (snap.empty) {
        showModal({
          icon: '💘',
          title: 'No Match Yet!',
          message: 'You need to get your first dating match before claiming this reward.\n\nGo to Dating mode and start swiping! 🔥',
          confirmText: 'Go to Dating',
          cancelText: 'Later',
          onConfirm: () => { hideModal(); router.push('/dating' as any); },
          onCancel: hideModal,
        });
        return;
      }
    }

    // Weekly active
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
        showModal({
          icon: '🗓️',
          title: 'Keep Going!',
          message: `You have been active ${recentLogins.length} day(s) this week.\n\nYou need 5 active days to claim this reward.\n\nClaim your daily login bonus every day!`,
        });
        return;
      }
    }

    // Show claim confirmation
    showModal({
      icon: task.icon,
      title: `Claim ${task.coins} Coins!`,
      message: `Task: ${task.label}\n\nYou have completed this task and earned ${task.coins} free Pivvo Coins! 🎉`,
      confirmText: `Claim ${task.coins} 🪙`,
      cancelText: 'Cancel',
      confirmColor: '#00cc44',
      onCancel: hideModal,
      onConfirm: async () => {
        hideModal();
        try {
          await addEarnedCoins(task.coins, `Earned: ${task.label}`);
          await addDoc(collection(firestore, 'earnedCoins'), {
            userId: user.uid,
            taskId: task.id,
            coins: task.coins,
            date: new Date().toDateString(),
            timestamp: serverTimestamp(),
          });
          if (task.oneTime) setClaimedTasks(prev => [...prev, task.id]);
          showModal({
            icon: '🎉',
            title: 'Coins Earned!',
            message: `You earned ${task.coins} free Pivvo Coins!\n\nNew balance: ${coins + task.coins} 🪙\n\nKeep completing tasks to earn more!`,
            confirmText: 'Awesome!',
            confirmColor: '#00cc44',
          });
        } catch (e) {
          showModal({ icon: '❌', title: 'Error', message: 'Could not claim coins. Please try again.' });
        }
      },
    });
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
        <AppModal
          visible={modal.visible}
          icon={modal.icon}
          title={modal.title}
          message={modal.message}
          confirmText={modal.confirmText}
          cancelText={modal.cancelText}
          confirmColor={modal.confirmColor}
          onConfirm={modal.onConfirm}
          onCancel={modal.onCancel}
          loading={paymentLoading}
        />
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
              {[
                { n: '1', title: 'Open M-PESA on your phone', desc: 'Go to M-PESA → Send Money' },
                { n: '2', title: `Send to: ${MPESA_NUMBER}`, desc: 'Jeff (Pivvo)' },
                { n: '3', title: `Amount: ${selectedPackage.ksh}`, desc: 'Send the exact amount' },
                { n: '4', title: 'Enter M-PESA code below', desc: 'Copy the transaction code from your SMS (e.g. QGH7X12345)' },
              ].map(step => (
                <View key={step.n} style={styles.paymentStep}>
                  <View style={styles.stepNum}><Text style={styles.stepNumText}>{step.n}</Text></View>
                  <View style={styles.stepInfo}>
                    <Text style={styles.stepTitle}>{step.title}</Text>
                    <Text style={styles.stepDesc}>{step.desc}</Text>
                  </View>
                </View>
              ))}
            </View>

            <View style={styles.mpesaNumberBox}>
              <Text style={styles.mpesaNumberLabel}>Send M-PESA to:</Text>
              <Text style={styles.mpesaNumber}>{MPESA_NUMBER}</Text>
              <Text style={styles.mpesaName}>Jeff (Pivvo)</Text>
            </View>

            <Text style={styles.inputLabel}>Your M-PESA Transaction Code:</Text>
            <TextInput
              style={styles.mpesaCodeInput}
              placeholder="e.g. QGH7X12345"
              placeholderTextColor="#bbb"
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
                Coins are added ONLY after we verify your M-PESA payment (1-2 hours).{'\n\n'}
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

      {/* Custom Modal */}
      <AppModal
        visible={modal.visible}
        icon={modal.icon}
        title={modal.title}
        message={modal.message}
        confirmText={modal.confirmText}
        cancelText={modal.cancelText}
        confirmColor={modal.confirmColor}
        onConfirm={modal.onConfirm}
        onCancel={modal.onCancel}
      />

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
              Pay via M-PESA or Flutterwave · Coins added after verification
            </Text>
            {COIN_PACKAGES.map(pkg => (
              <View key={pkg.id} style={[styles.packageCard, pkg.popular && styles.popularCard]}>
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
                  <View style={styles.buyActions}>
                    <TouchableOpacity
                      style={[styles.buyBtn, { backgroundColor: pkg.popular ? '#FF4458' : '#FFF0F0' }]} 
                      onPress={() => handleBuy(pkg)}>
                      <Text style={[styles.buyBtnText, { color: pkg.popular ? '#fff' : '#FF4458' }]}>M-PESA</Text>
                    </TouchableOpacity>
                    <View style={styles.flutterwaveGroup}>
                      <TouchableOpacity
                        style={[styles.flutterwaveBtn, pkg.popular && { borderColor: '#FF4458' }]} 
                        onPress={() => handleFlutterwaveBuy(pkg)}
                        disabled={flutterwaveLoading}>
                        <Text style={styles.flutterwaveBtnText}>Flutterwave (fees apply)</Text>
                      </TouchableOpacity>
                      <Text style={styles.flutterwaveHint}>Flutterwave fees apply</Text>
                    </View>
                  </View>
                </View>
              </View>
            ))}
            <View style={styles.paymentInfoCard}>
              <Text style={styles.paymentInfoTitle}>📱 How Payments Work</Text>
              <Text style={styles.paymentInfoText}>
                1. Choose a package and tap M-PESA or Flutterwave{'\n'}
                2. For M-PESA, send the amount to <Text style={{ fontWeight: '700' }}>{MPESA_NUMBER}</Text>{'\n'}
                3. For Flutterwave, complete the checkout in the browser{'\n'}
                4. Coins added after payment verification{'\n\n'}
                💬 WhatsApp for instant help:{'\n'}
                <Text style={{ fontWeight: '700', color: '#25D366' }}>+{WHATSAPP_NUMBER}</Text>
              </Text>
              <Text style={styles.paymentNote}>
                Note: Flutterwave charges processing fees on payments, so the amount you receive may be slightly lower than the customer’s payment.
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
                All tasks are verified automatically before coins are awarded. You cannot claim rewards without completing the actual task!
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
  buyActions: { flexDirection: 'row', gap: 8, marginTop: 8 },
  flutterwaveGroup: { alignItems: 'center' },
  flutterwaveBtn: { borderRadius: 8, borderWidth: 1, borderColor: '#FF4458', paddingVertical: 6, paddingHorizontal: 12, backgroundColor: '#fff' },
  flutterwaveBtnText: { fontSize: 13, fontWeight: '700', color: '#FF4458' },
  flutterwaveHint: { marginTop: 4, fontSize: 11, color: '#888' },
  paymentInfoCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginTop: 8, borderWidth: 1, borderColor: '#FFE0E0' },
  paymentNote: { fontSize: 13, color: '#666', marginTop: 12, lineHeight: 20 },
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
  mpesaNumberBox: { backgroundColor: '#FFF0F0', borderRadius: 12, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: '#FFD0D0', alignItems: 'center' },
  mpesaNumberLabel: { fontSize: 13, color: '#888', marginBottom: 4 },
  mpesaNumber: { fontSize: 28, fontWeight: 'bold', color: '#FF4458' },
  mpesaName: { fontSize: 13, color: '#888', marginTop: 2 },
  inputLabel: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8 },
  mpesaCodeInput: { borderWidth: 2, borderColor: '#FF4458', borderRadius: 12, padding: 14, fontSize: 20, color: '#333', textAlign: 'center', marginBottom: 16, backgroundColor: '#FFF8F8', letterSpacing: 3, fontWeight: '700' },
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
  earnInfoTitle: { fontSize: 15, fontWeight: '700', color: '#333', marginBottom: 8 },
  earnInfoText: { fontSize: 14, color: '#555', lineHeight: 22 },
});
