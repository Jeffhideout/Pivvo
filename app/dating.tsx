import { useRouter } from 'expo-router';
import {
  addDoc,
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where
} from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  PanResponder,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, firestore } from '../firebaseConfig';

export default function Dating() {
  const router = useRouter();
  const user = auth.currentUser;
  const position = useRef(new Animated.ValueXY()).current;

  // ── State ──────────────────────────────────────────────────────────────────
  const [profiles, setProfiles] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [coins, setCoins] = useState(0);
  const [lastAction, setLastAction] = useState('');
  const [matchCount, setMatchCount] = useState(0);
  const [showMatch, setShowMatch] = useState(false);
  const [matchedProfile, setMatchedProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [swipedIds, setSwipedIds] = useState<string[]>([]);
  const [datingPassword, setDatingPassword] = useState<string | null>(null);
  const [enteredPassword, setEnteredPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showUnlockPassword, setShowUnlockPassword] = useState(false);
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [privacyMode, setPrivacyMode] = useState<'loading' | 'locked' | 'create' | 'ready'>('loading');
  const [unlocking, setUnlocking] = useState(false);
  const [mounted, setMounted] = useState(false);

  // ── Load real data ─────────────────────────────────────────────────────────

  useEffect(() => {
    setMounted(true);
    if (!user) return;

    // Listen to coins in real time
    const unsubCoins = onSnapshot(doc(firestore, 'users', user.uid), (snap) => {
      if (snap.exists()) setCoins(snap.data().coins || 0);
    });

    // Load matches count
    const unsubMatches = onSnapshot(
      query(
        collection(firestore, 'matches'),
        where('users', 'array-contains', user.uid),
        where('status', '==', 'matched')
      ),
      (snap) => setMatchCount(snap.size)
    );

    loadDatingPrivacy();

    return () => {
      unsubCoins();
      unsubMatches();
    };
  }, [user?.uid]);

  const loadDatingPrivacy = async () => {
    if (!user) return;
    try {
      const [profileSnap, privateUserSnap] = await Promise.all([
        getDoc(doc(firestore, 'datingProfiles', user.uid)),
        getDoc(doc(firestore, 'users', user.uid)),
      ]);
      let storedPassword = privateUserSnap.exists()
        ? String(privateUserSnap.data().datingPassword || '').trim()
        : '';

      // Move legacy passwords out of discoverable dating profile documents.
      if (!storedPassword && profileSnap.exists()) {
        storedPassword = String(profileSnap.data().datingPassword || '').trim();
        if (storedPassword) {
          await setDoc(doc(firestore, 'users', user.uid), { datingPassword: storedPassword }, { merge: true });
        }
      }
      if (profileSnap.exists() && profileSnap.data().datingPassword) {
        await updateDoc(doc(firestore, 'datingProfiles', user.uid), { datingPassword: deleteField() });
      }

      if (storedPassword) {
        setDatingPassword(storedPassword);
        setPrivacyMode('locked');
        setProfiles([]);
        setCurrentIndex(0);
        return;
      }

      setDatingPassword(null);
      setPrivacyMode('create');
      setEnteredPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setProfiles([]);
      setCurrentIndex(0);
    } catch (e) {
      console.error('loadDatingPrivacy:', e);
      setDatingPassword(null);
      setPrivacyMode('create');
      setProfiles([]);
      setCurrentIndex(0);
    }
  };

  const handleUnlock = async () => {
    if (!user || !datingPassword) return;
    setUnlocking(true);
    try {
      if (enteredPassword === datingPassword) {
        setPrivacyMode('ready');
        setEnteredPassword('');
        await loadSwipedIds();
      } else {
        Alert.alert('Wrong password', 'Please enter the password you set for Dating Mode.');
      }
    } catch (e) {
      console.error('handleUnlock:', e);
    } finally {
      setUnlocking(false);
    }
  };

  const handleCreatePassword = async () => {
    if (!user) return;
    if (!newPassword.trim()) {
      Alert.alert('Password required', 'Please enter a password to protect your dating mode.');
      return;
    }
    if (newPassword.trim() !== confirmPassword.trim()) {
      Alert.alert('Passwords do not match', 'Please enter the same password twice.');
      return;
    }

    try {
      const password = newPassword.trim();
      await setDoc(
        doc(firestore, 'users', user.uid),
        { datingPassword: password, updatedAt: serverTimestamp() },
        { merge: true }
      );
      const profileRef = doc(firestore, 'datingProfiles', user.uid);
      const profileSnap = await getDoc(profileRef);
      if (profileSnap.exists() && profileSnap.data().datingPassword) {
        await updateDoc(profileRef, { datingPassword: deleteField() });
      }
      setDatingPassword(password);
      setPrivacyMode('ready');
      setNewPassword('');
      setConfirmPassword('');
      await loadSwipedIds();
    } catch (e) {
      console.error('handleCreatePassword:', e);
      Alert.alert('Error', 'Could not save your dating password. Please try again.');
    }
  };

  const loadSwipedIds = async () => {
    if (!user) return;
    try {
      // Get list of profiles this user already swiped on
      const snap = await getDocs(
        query(collection(firestore, 'swipes'), where('swiperId', '==', user.uid))
      );
      const ids = [...new Set(
        snap.docs
          .map(d => d.data().swipedId)
          .filter((id): id is string => typeof id === 'string' && !!id)
      )];
      setSwipedIds(ids);
      await loadProfiles(ids);
    } catch (e) {
      console.error('loadSwipedIds:', e);
      await loadProfiles([]);
    }
  };

  const loadProfiles = async (excludeIds: string[]) => {
    if (!user) return;
    setLoading(true);
    try {
      // Load dating profiles from Firebase, exclude self and already swiped
      const snap = await getDocs(
        query(
          collection(firestore, 'datingProfiles'),
          where('active', '==', true),
          limit(30)
        )
      );

      const allProfiles = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter((p: any) =>
          typeof p.userId === 'string' &&
          p.userId !== user.uid &&
          !excludeIds.includes(p.userId)
        );

      setProfiles(allProfiles);
    } catch (e) {
      console.error('loadProfiles:', e);
      setProfiles([]);
    } finally {
      setLoading(false);
    }
  };

  // ── Coin helpers ───────────────────────────────────────────────────────────

  const deductCoins = async (amount: number, reason: string): Promise<boolean> => {
    if (coins < amount) {
      Alert.alert(
        '🪙 Not Enough Coins',
        `${reason} costs ${amount} coins! Buy more coins to continue!`,
        [
          { text: 'Buy Coins', onPress: () => router.push('/coins' as any) },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
      return false;
    }
    try {
      await updateDoc(doc(firestore, 'users', user!.uid), {
        coins: increment(-amount),
      });
      // Log coin transaction
      await addDoc(collection(firestore, 'coinTransactions'), {
        userId: user!.uid,
        amount: -amount,
        reason,
        timestamp: serverTimestamp(),
      });
      return true;
    } catch (e) {
      console.error('deductCoins:', e);
      return false;
    }
  };

  // ── Swipe Logic ────────────────────────────────────────────────────────────

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderMove: (_, gesture) => {
      position.setValue({ x: gesture.dx, y: gesture.dy });
    },
    onPanResponderRelease: (_, gesture) => {
      if (gesture.dx > 120) {
        swipeRight();
      } else if (gesture.dx < -120) {
        swipeLeft();
      } else {
        Animated.spring(position, {
          toValue: { x: 0, y: 0 },
          useNativeDriver: false,
        }).start();
      }
    },
  });

  const recordSwipe = async (targetProfile: any, action: 'like' | 'pass' | 'superlike') => {
    if (!user) return;
    try {
      // Save swipe to Firebase
      await setDoc(
        doc(firestore, 'swipes', `${user.uid}_${targetProfile.userId}`),
        {
          swiperId: user.uid,
          swiperName: user.displayName || 'User',
          swipedId: targetProfile.userId,
          swipedName: targetProfile.name,
          action,
          timestamp: serverTimestamp(),
        }
      );

      if (action === 'like' || action === 'superlike') {
        // Check if the other person already liked us back = MATCH
        const theirSwipeRef = doc(firestore, 'swipes', `${targetProfile.userId}_${user.uid}`);
        const theirSwipe = await getDoc(theirSwipeRef);

        if (theirSwipe.exists() && theirSwipe.data()?.action !== 'pass') {
          // It's a match!
          const matchId = [user.uid, targetProfile.userId].sort().join('_');
          await setDoc(doc(firestore, 'matches', matchId), {
            users: [user.uid, targetProfile.userId],
            userNames: {
              [user.uid]: user.displayName || 'You',
              [targetProfile.userId]: targetProfile.name,
            },
            status: 'matched',
            timestamp: serverTimestamp(),
          });

          // Create a conversation for them
          const convoRef = doc(firestore, 'conversations', matchId);
          const convoSnap = await getDoc(convoRef);
          if (!convoSnap.exists()) {
            await setDoc(convoRef, {
              participants: [user.uid, targetProfile.userId],
              participantNames: {
                [user.uid]: user.displayName || 'You',
                [targetProfile.userId]: targetProfile.name,
              },
              type: 'dating',
              lastMessage: '💘 You matched! Say hello!',
              lastMessageTime: serverTimestamp(),
              unreadCount: {
                [user.uid]: 0,
                [targetProfile.userId]: 1,
              },
              createdAt: serverTimestamp(),
            });
          }

          // Notify the other person
          await addDoc(collection(firestore, 'notifications'), {
            recipientId: targetProfile.userId,
            senderId: user.uid,
            senderName: user.displayName || 'Someone',
            type: 'match',
            message: `💘 You matched with ${user.displayName || 'Someone'}!`,
            read: false,
            timestamp: serverTimestamp(),
          });

          return true; // it's a match
        }

        // Send like notification even if not a match yet
        if (action === 'superlike') {
          await addDoc(collection(firestore, 'notifications'), {
            recipientId: targetProfile.userId,
            senderId: user.uid,
            senderName: user.displayName || 'Someone',
            type: 'superlike',
            message: `⭐ ${user.displayName || 'Someone'} sent you a Super Like!`,
            read: false,
            timestamp: serverTimestamp(),
          });
        }
      }
      return false; // no match
    } catch (e) {
      console.error('recordSwipe:', e);
      return false;
    }
  };

  const swipeRight = async () => {
    const profile = profiles[currentIndex];
    if (!profile) return;

    Animated.timing(position, {
      toValue: { x: 600, y: 0 },
      duration: 300,
      useNativeDriver: false,
    }).start(async () => {
      const isMatch = await recordSwipe(profile, 'like');
      if (isMatch) {
        setMatchedProfile(profile);
        setShowMatch(true);
      }
      nextProfile('liked');
    });
  };

  const swipeLeft = () => {
    const profile = profiles[currentIndex];
    if (!profile) return;

    Animated.timing(position, {
      toValue: { x: -600, y: 0 },
      duration: 300,
      useNativeDriver: false,
    }).start(async () => {
      await recordSwipe(profile, 'pass');
      nextProfile('passed');
    });
  };

  const nextProfile = (action: string) => {
    setLastAction(action);
    setCurrentIndex(prev => prev + 1);
    position.setValue({ x: 0, y: 0 });
  };

  const handleSuperLike = async () => {
    const ok = await deductCoins(10, 'Super Like');
    if (!ok) return;
    const profile = profiles[currentIndex];
    if (!profile) return;

    Animated.timing(position, {
      toValue: { x: 600, y: -200 },
      duration: 300,
      useNativeDriver: false,
    }).start(async () => {
      const isMatch = await recordSwipe(profile, 'superlike');
      if (isMatch) {
        setMatchedProfile(profile);
        setShowMatch(true);
      } else {
        Alert.alert('⭐ Super Like Sent!', `${profile.name} has been notified of your Super Like! 💘`);
      }
      nextProfile('superliked');
    });
  };

  const handleRewind = async () => {
    if (currentIndex === 0) {
      Alert.alert('Nothing to rewind!', 'This is the first profile.');
      return;
    }
    const ok = await deductCoins(5, 'Rewind');
    if (!ok) return;
    setCurrentIndex(prev => prev - 1);
    position.setValue({ x: 0, y: 0 });
    setLastAction('rewound');
  };

  const handleBoost = async () => {
    const ok = await deductCoins(30, 'Profile Boost');
    if (!ok) return;
    // Save boost to Firebase
    await addDoc(collection(firestore, 'boosts'), {
      userId: user!.uid,
      userName: user!.displayName || 'User',
      expiresAt: new Date(Date.now() + 30 * 60 * 1000), // 30 mins
      timestamp: serverTimestamp(),
    });
    Alert.alert('🚀 Profile Boosted!', 'Your profile is now shown to 10x more people for 30 minutes! 🔥');
  };

  // ── Animated values ────────────────────────────────────────────────────────

  const rotate = position.x.interpolate({
    inputRange: [-200, 0, 200],
    outputRange: ['-15deg', '0deg', '15deg'],
  });

  const likeOpacity = position.x.interpolate({
    inputRange: [0, 100],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const nopeOpacity = position.x.interpolate({
    inputRange: [-100, 0],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const currentProfile = profiles[currentIndex];

  if (!mounted) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color="#FF4458" size="large" />
        <Text style={styles.loadingText}>Finding people near you... 💘</Text>
      </View>
    );
  }

  // ── Match Popup ────────────────────────────────────────────────────────────

  if (showMatch && matchedProfile) {
    return (
      <View style={styles.matchContainer}>
        <Text style={styles.matchTitle}>💘 It&apos;s a Match!</Text>
        <Text style={styles.matchSubtitle}>
          You and {matchedProfile.name} liked each other!
        </Text>
        <View style={styles.matchAvatars}>
          <View style={[styles.matchAvatar, { backgroundColor: '#FF4458' }]}>
            <Text style={styles.matchAvatarText}>
              {user?.displayName?.[0]?.toUpperCase() || 'Y'}
            </Text>
          </View>
          <Text style={styles.matchHeart}>💘</Text>
          <View style={[styles.matchAvatar, { backgroundColor: '#FF8888' }]}>
            <Text style={styles.matchAvatarText}>{matchedProfile.name?.[0] || '?'}</Text>
          </View>
        </View>
        <Text style={styles.matchName}>{matchedProfile.name}</Text>
        <TouchableOpacity
          style={styles.matchMessageBtn}
          onPress={() => { setShowMatch(false); router.push('/messages' as any); }}>
          <Text style={styles.matchMessageBtnText}>💬 Send a Message</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.matchKeepBtn} onPress={() => setShowMatch(false)}>
          <Text style={styles.matchKeepBtnText}>Keep Swiping</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ── Privacy Lock ────────────────────────────────────────────────────────

  if (privacyMode === 'locked' || privacyMode === 'create') {
    return (
      <View style={styles.lockContainer}>
        <View style={styles.lockCard}>
          <View style={styles.lockBadge}>
            <Text style={styles.lockBadgeText}>🔒</Text>
          </View>
          <Text style={styles.lockTitle}>
            {privacyMode === 'create' ? 'Create a Dating Password' : 'Dating Mode Locked'}
          </Text>
          <Text style={styles.lockSubText}>
            {privacyMode === 'create'
              ? 'Set a password to protect your dating mode before you enter it.'
              : 'Enter the password you set for your dating mode to continue.'}
          </Text>

          {privacyMode === 'locked' ? (
            <>
              <View style={styles.lockInputRow}>
                <TextInput
                  style={styles.lockInput}
                  placeholder="Enter dating password"
                  placeholderTextColor="#999"
                  value={enteredPassword}
                  onChangeText={setEnteredPassword}
                  secureTextEntry={!showUnlockPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  style={styles.lockToggleBtn}
                  onPress={() => setShowUnlockPassword(prev => !prev)}>
                  <Text style={styles.lockToggleText}>{showUnlockPassword ? 'Hide' : 'Show'}</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                style={styles.lockBtn}
                onPress={handleUnlock}
                disabled={unlocking}>
                {unlocking ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.lockBtnText}>Unlock Dating Mode</Text>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <>
              <View style={styles.lockInputRow}>
                <TextInput
                  style={styles.lockInput}
                  placeholder="Create password"
                  placeholderTextColor="#999"
                  value={newPassword}
                  onChangeText={setNewPassword}
                  secureTextEntry={!showCreatePassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  style={styles.lockToggleBtn}
                  onPress={() => setShowCreatePassword(prev => !prev)}>
                  <Text style={styles.lockToggleText}>{showCreatePassword ? 'Hide' : 'Show'}</Text>
                </TouchableOpacity>
              </View>
              <TextInput
                style={styles.lockInput}
                placeholder="Confirm password"
                placeholderTextColor="#999"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showCreatePassword}
                autoCapitalize="none"
              />
              <TouchableOpacity style={styles.lockBtn} onPress={handleCreatePassword}>
                <Text style={styles.lockBtnText}>Create Password & Enter</Text>
              </TouchableOpacity>
            </>
          )}

          <TouchableOpacity style={styles.lockBackBtn} onPress={() => router.push('/home' as any)}>
            <Text style={styles.lockBackBtnText}>Back to Home</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ── Loading ────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color="#FF4458" size="large" />
        <Text style={styles.loadingText}>Finding people near you... 💘</Text>
      </View>
    );
  }

  // ── Empty State ────────────────────────────────────────────────────────────

  if (!currentProfile) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>💘</Text>
        <Text style={styles.emptyText}>No more profiles!</Text>
        <Text style={styles.emptySubText}>
          {profiles.length === 0
            ? 'No dating profiles found yet. Complete your dating profile to appear here!'
            : "You've seen everyone nearby! Check back later for more matches!"}
        </Text>
        <Text style={styles.emptyMatches}>
          You have {matchCount} match{matchCount !== 1 ? 'es' : ''}! 🎉
        </Text>
        {matchCount > 0 && (
          <TouchableOpacity style={styles.emptyMatchesBtn}
            onPress={() => router.push('/messages' as any)}>
            <Text style={styles.emptyMatchesBtnText}>💬 View Matches</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.backBtn}
          onPress={() => router.push('/home' as any)}>
          <Text style={styles.backBtnText}>← Back to Home</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ── Main Swipe UI ──────────────────────────────────────────────────────────

  return (
    <View style={styles.container}>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/home' as any)}>
          <Text style={styles.backText}>← Home</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>💘 Dating Mode</Text>
        <TouchableOpacity style={styles.coinDisplay}
          onPress={() => router.push('/coins' as any)}>
          <Text style={styles.coinText}>🪙 {coins}</Text>
        </TouchableOpacity>
      </View>

      {/* Compatibility Bar */}
      {currentProfile.compatibility && (
        <View style={styles.compatibilityContainer}>
          <Text style={styles.compatibilityLabel}>
            Match Score: {currentProfile.compatibility}% 🔥
          </Text>
          <View style={styles.compatibilityBar}>
            <View style={[styles.compatibilityFill,
              { width: `${currentProfile.compatibility}%` as any }]} />
          </View>
        </View>
      )}

      {/* Swipe Card */}
      <Animated.View
        style={[styles.card, {
          transform: [
            { translateX: position.x },
            { translateY: position.y },
            { rotate },
          ],
        }]}
        {...panResponder.panHandlers}>

        {/* Like Stamp */}
        <Animated.View style={[styles.likeStamp, { opacity: likeOpacity }]}>
          <Text style={styles.likeStampText}>LIKE 💚</Text>
        </Animated.View>

        {/* Nope Stamp */}
        <Animated.View style={[styles.nopeStamp, { opacity: nopeOpacity }]}>
          <Text style={styles.nopeStampText}>NOPE ❌</Text>
        </Animated.View>

        {/* Avatar */}
        <View style={styles.cardAvatar}>
          <Text style={styles.cardAvatarText}>
            {currentProfile.name?.[0]?.toUpperCase() || '?'}
          </Text>
          {currentProfile.verified && (
            <View style={styles.verifiedBadge}>
              <Text style={styles.verifiedText}>✅</Text>
            </View>
          )}
        </View>

        {/* Info */}
        <View style={styles.cardInfo}>
          <View style={styles.cardNameRow}>
            <Text style={styles.cardName}>{currentProfile.name}</Text>
            {currentProfile.age && (
              <Text style={styles.cardAge}>{currentProfile.age}</Text>
            )}
          </View>
          {currentProfile.location && (
            <Text style={styles.cardLocation}>📍 {currentProfile.location}</Text>
          )}
          {currentProfile.bio && (
            <Text style={styles.cardBio}>{currentProfile.bio}</Text>
          )}
          {currentProfile.interests?.length > 0 && (
            <View style={styles.interestRow}>
              {currentProfile.interests.slice(0, 5).map((i: string) => (
                <View key={i} style={styles.interestTag}>
                  <Text style={styles.interestText}>{i}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </Animated.View>
            {/* Get to Know Me — Convo Button */}
      <TouchableOpacity
        style={styles.convoBtn}
        onPress={() => router.push({
          pathname: '/convo-view',
          params: {
            userId: currentProfile.userId || currentProfile.id,
            displayName: currentProfile.displayName || currentProfile.name || 'Someone',
          }
        } as any)}>
        <Text style={styles.convoBtnText}>📖 Get to Know Me</Text>
      </TouchableOpacity>

      {/* Action Buttons */}
      <View style={styles.buttons}>
        <TouchableOpacity style={styles.nopeBtn} onPress={swipeLeft}>
          <Text style={styles.nopeBtnText}>✕</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.rewindBtn} onPress={handleRewind}>
          <Text style={styles.rewindBtnText}>↩️</Text>
          <Text style={styles.btnCoinCost}>5🪙</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.superLikeBtn} onPress={handleSuperLike}>
          <Text style={styles.superLikeBtnText}>⭐</Text>
          <Text style={styles.btnCoinCost}>10🪙</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.boostBtn} onPress={handleBoost}>
          <Text style={styles.boostBtnText}>🚀</Text>
          <Text style={styles.btnCoinCost}>30🪙</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.likeBtn} onPress={swipeRight}>
          <Text style={styles.likeBtnText}>♥</Text>
        </TouchableOpacity>
      </View>

      {/* Last Action */}
      {lastAction !== '' && (
        <Text style={styles.lastAction}>
          {lastAction === 'liked' ? '💚 Liked!'
            : lastAction === 'passed' ? '❌ Passed'
            : lastAction === 'rewound' ? '↩️ Rewound!'
            : lastAction === 'superliked' ? '⭐ Super Liked!'
            : ''}
        </Text>
      )}

      {/* Counter */}
      <Text style={styles.profileCounter}>
        {currentIndex + 1} / {profiles.length} profiles · {matchCount} matches
      </Text>

    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF0F0', padding: 20, paddingTop: 50 },
  loadingContainer: { flex: 1, backgroundColor: '#FFF0F0', alignItems: 'center', justifyContent: 'center' },
  loadingText: { fontSize: 16, color: '#888', marginTop: 16 },
  lockContainer: { flex: 1, backgroundColor: '#FFF5F7', alignItems: 'center', justifyContent: 'center', padding: 24 },
  lockCard: { width: '100%', maxWidth: 420, backgroundColor: '#fff', borderRadius: 24, padding: 24, shadowColor: '#FF4458', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.12, shadowRadius: 20, elevation: 8, borderWidth: 1, borderColor: '#FFE0E8' },
  lockBadge: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#FFF0F4', alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 12 },
  lockBadgeText: { fontSize: 32 },
  lockTitle: { fontSize: 24, fontWeight: 'bold', color: '#333', marginBottom: 8, textAlign: 'center' },
  lockSubText: { fontSize: 15, color: '#666', textAlign: 'center', lineHeight: 22, marginBottom: 20 },
  lockInputRow: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  lockInput: { flex: 1, height: 52, borderWidth: 1, borderColor: '#FFD0D0', borderRadius: 12, paddingHorizontal: 16, backgroundColor: '#fff', marginBottom: 12 },
  lockToggleBtn: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, backgroundColor: '#FFF0F4', borderWidth: 1, borderColor: '#FFD0D0' },
  lockToggleText: { color: '#FF4458', fontSize: 13, fontWeight: '700' },
  lockBtn: { width: '100%', height: 54, backgroundColor: '#FF4458', borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 12, shadowColor: '#FF4458', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 8, elevation: 4 },
  lockBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  lockBackBtn: { paddingVertical: 8, alignItems: 'center' },
  lockBackBtnText: { color: '#888', fontSize: 14, fontWeight: '600' },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  backText: { fontSize: 16, color: '#FF4458', fontWeight: '600' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  coinDisplay: { backgroundColor: '#fff', borderRadius: 20, paddingVertical: 6, paddingHorizontal: 12, borderWidth: 1, borderColor: '#FFD0D0' },
  coinText: { fontSize: 14, fontWeight: '700', color: '#FF4458' },

  compatibilityContainer: { marginBottom: 16 },
  compatibilityLabel: { fontSize: 13, color: '#666', marginBottom: 6, fontWeight: '600' },
  compatibilityBar: { height: 6, backgroundColor: '#FFD0D0', borderRadius: 3, overflow: 'hidden' },
  compatibilityFill: { height: '100%', backgroundColor: '#FF4458', borderRadius: 3 },

  card: { backgroundColor: '#fff', borderRadius: 24, padding: 20, alignItems: 'center', shadowColor: '#FF4458', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 12, elevation: 8, marginBottom: 20, flex: 1, justifyContent: 'center' },
  likeStamp: { position: 'absolute', top: 30, left: 20, borderWidth: 4, borderColor: '#00cc44', borderRadius: 8, padding: 8, transform: [{ rotate: '-15deg' }], zIndex: 10 },
  likeStampText: { fontSize: 24, fontWeight: 'bold', color: '#00cc44' },
  nopeStamp: { position: 'absolute', top: 30, right: 20, borderWidth: 4, borderColor: '#FF4458', borderRadius: 8, padding: 8, transform: [{ rotate: '15deg' }], zIndex: 10 },
  nopeStampText: { fontSize: 24, fontWeight: 'bold', color: '#FF4458' },

  cardAvatar: { width: 120, height: 120, borderRadius: 60, backgroundColor: '#FF4458', alignItems: 'center', justifyContent: 'center', marginBottom: 16, position: 'relative', borderWidth: 4, borderColor: '#FFD0D0' },
  cardAvatarText: { fontSize: 48, fontWeight: 'bold', color: '#fff' },
  verifiedBadge: { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#fff', borderRadius: 12, width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  verifiedText: { fontSize: 16 },

  cardInfo: { alignItems: 'center', width: '100%' },
  cardNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  cardName: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  cardAge: { fontSize: 22, color: '#888', fontWeight: '500' },
  cardLocation: { fontSize: 14, color: '#888', marginBottom: 12 },
  cardBio: { fontSize: 15, color: '#555', textAlign: 'center', marginBottom: 16, lineHeight: 22, paddingHorizontal: 8 },
  interestRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  interestTag: { backgroundColor: '#FFF0F0', borderRadius: 20, paddingVertical: 6, paddingHorizontal: 14, borderWidth: 1, borderColor: '#FFD0D0' },
  interestText: { fontSize: 13, color: '#FF4458', fontWeight: '600' },

  buttons: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 12, marginBottom: 8 },
  nopeBtn: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4, borderWidth: 2, borderColor: '#FF4458' },
  nopeBtnText: { fontSize: 24, color: '#FF4458' },
  rewindBtn: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4, borderWidth: 1, borderColor: '#FFD0D0' },
  rewindBtnText: { fontSize: 20 },
  superLikeBtn: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4, borderWidth: 2, borderColor: '#FFD700' },
  superLikeBtnText: { fontSize: 20 },
  boostBtn: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4, borderWidth: 1, borderColor: '#FFD0D0' },
  boostBtnText: { fontSize: 20 },
  likeBtn: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4, borderWidth: 2, borderColor: '#00cc44' },
  likeBtnText: { fontSize: 28, color: '#00cc44' },
  btnCoinCost: { fontSize: 9, color: '#FF4458', fontWeight: '700', position: 'absolute', bottom: -14 },

  lastAction: { textAlign: 'center', fontSize: 16, fontWeight: '600', color: '#666', marginBottom: 4 },
  profileCounter: { textAlign: 'center', fontSize: 13, color: '#999' },

  matchContainer: { flex: 1, backgroundColor: '#FF4458', alignItems: 'center', justifyContent: 'center', padding: 32 },
  matchTitle: { fontSize: 40, fontWeight: 'bold', color: '#fff', marginBottom: 12, textAlign: 'center' },
  matchSubtitle: { fontSize: 18, color: 'rgba(255,255,255,0.9)', textAlign: 'center', marginBottom: 40, lineHeight: 26 },
  matchAvatars: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 24 },
  matchAvatar: { width: 100, height: 100, borderRadius: 50, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: '#fff' },
  matchAvatarText: { fontSize: 40, fontWeight: 'bold', color: '#fff' },
  matchHeart: { fontSize: 40 },
  matchName: { fontSize: 22, fontWeight: 'bold', color: '#fff', marginBottom: 40 },
  matchMessageBtn: { width: '100%', height: 56, backgroundColor: '#fff', borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  matchMessageBtnText: { color: '#FF4458', fontSize: 18, fontWeight: '700' },
  matchKeepBtn: { paddingVertical: 12 },
  matchKeepBtnText: { color: 'rgba(255,255,255,0.8)', fontSize: 16, fontWeight: '600' },

  emptyContainer: { flex: 1, backgroundColor: '#FFF0F0', alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyIcon: { fontSize: 80, marginBottom: 24 },
  emptyText: { fontSize: 28, fontWeight: 'bold', color: '#333', marginBottom: 12 },
  emptySubText: { fontSize: 16, color: '#666', textAlign: 'center', lineHeight: 24, marginBottom: 24 },
  emptyMatches: { fontSize: 18, fontWeight: '700', color: '#FF4458', marginBottom: 16 },
  emptyMatchesBtn: { backgroundColor: '#FF4458', borderRadius: 12, paddingVertical: 14, paddingHorizontal: 32, marginBottom: 16 },
  emptyMatchesBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  backBtn: { paddingVertical: 12 },
  backBtnText: { color: '#888', fontSize: 15, fontWeight: '600' },
    convoBtn: {
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 24,
    alignSelf: 'center',
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: '#FF4458',
    shadowColor: '#FF4458',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  convoBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FF4458',
  },
});