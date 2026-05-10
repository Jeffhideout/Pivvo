import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, Animated, PanResponder, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { auth } from '../firebaseConfig';

const DUMMY_PROFILES = [
  {
    id: '1',
    name: 'Sarah Wanjiru',
    age: 23,
    location: 'Nairobi, Kenya',
    bio: 'Love music and travel!! Looking for someone genuine 💫',
    interests: ['Music', 'Travel', 'Food'],
    compatibility: 92,
    verified: true,
  },
  {
    id: '2',
    name: 'Emma Akinyi',
    age: 25,
    location: 'Westlands, Nairobi',
    bio: 'Fitness lover and foodie!! Life is too short for bad vibes!!',
    interests: ['Fitness', 'Cooking', 'Movies'],
    compatibility: 87,
    verified: true,
  },
  {
    id: '3',
    name: 'Grace Muthoni',
    age: 22,
    location: 'Kilimani, Nairobi',
    bio: 'Art and photography are my life!! Let\'s create memories!!',
    interests: ['Art', 'Photography', 'Nature'],
    compatibility: 78,
    verified: false,
  },
  {
    id: '4',
    name: 'Lisa Atieno',
    age: 24,
    location: 'Karen, Nairobi',
    bio: 'Gaming and tech nerd by day!! Foodie by night!! 🎮',
    interests: ['Gaming', 'Tech', 'Movies'],
    compatibility: 85,
    verified: true,
  },
  {
    id: '5',
    name: 'Amara Osei',
    age: 26,
    location: 'Lavington, Nairobi',
    bio: 'Dancing and fashion are my passion!! Come vibe with me!! 💃',
    interests: ['Dancing', 'Fashion', 'Travel'],
    compatibility: 94,
    verified: true,
  },
];

export default function Dating() {
  const [profiles, setProfiles] = useState(DUMMY_PROFILES);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [coins, setCoins] = useState(50);
  const [lastAction, setLastAction] = useState('');
  const [matches, setMatches] = useState<string[]>([]);
  const [showMatch, setShowMatch] = useState(false);
  const [matchedProfile, setMatchedProfile] = useState<any>(null);
  const position = useRef(new Animated.ValueXY()).current;
  const router = useRouter();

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

  const swipeRight = () => {
    Animated.timing(position, {
      toValue: { x: 600, y: 0 },
      duration: 300,
      useNativeDriver: false,
    }).start(() => {
      const profile = profiles[currentIndex];
      // 30% chance of match
      if (Math.random() > 0.7) {
        setMatchedProfile(profile);
        setShowMatch(true);
        setMatches(prev => [...prev, profile.id]);
      }
      nextProfile('liked');
    });
  };

  const swipeLeft = () => {
    Animated.timing(position, {
      toValue: { x: -600, y: 0 },
      duration: 300,
      useNativeDriver: false,
    }).start(() => nextProfile('passed'));
  };

  const nextProfile = (action: string) => {
    setLastAction(action);
    setCurrentIndex(prev => prev + 1);
    position.setValue({ x: 0, y: 0 });
  };

  const handleSuperLike = () => {
    if (coins < 10) {
      Alert.alert(
        '🪙 Not Enough Coins',
        'Super Like costs 10 coins!! Buy more coins to continue!!',
        [
          { text: 'Buy Coins', onPress: () => router.push('/coins' as any) },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
      return;
    }
    setCoins(prev => prev - 10);
    Alert.alert('⭐ Super Like Sent!!', `${profiles[currentIndex]?.name} has been notified of your Super Like!! 💘`);
    swipeRight();
  };

  const handleRewind = () => {
    if (coins < 5) {
      Alert.alert(
        '🪙 Not Enough Coins',
        'Rewind costs 5 coins!! Buy more coins to continue!!',
        [
          { text: 'Buy Coins', onPress: () => router.push('/coins' as any) },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
      return;
    }
    if (currentIndex === 0) {
      Alert.alert('No profiles to rewind!!');
      return;
    }
    setCoins(prev => prev - 5);
    setCurrentIndex(prev => prev - 1);
    position.setValue({ x: 0, y: 0 });
    setLastAction('rewound');
  };

  const handleBoost = () => {
    if (coins < 30) {
      Alert.alert(
        '🪙 Not Enough Coins',
        'Profile Boost costs 30 coins!! Buy more coins to continue!!',
        [
          { text: 'Buy Coins', onPress: () => router.push('/coins' as any) },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
      return;
    }
    setCoins(prev => prev - 30);
    Alert.alert('🚀 Profile Boosted!!', 'Your profile is now being shown to 10x more people for 30 minutes!! 🔥');
  };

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

  // Match Popup
  if (showMatch && matchedProfile) {
    return (
      <View style={styles.matchContainer}>
        <Text style={styles.matchTitle}>💘 It's a Match!!</Text>
        <Text style={styles.matchSubtitle}>
          You and {matchedProfile.name} liked each other!!
        </Text>
        <View style={styles.matchAvatars}>
          <View style={[styles.matchAvatar, { backgroundColor: '#FF4458' }]}>
            <Text style={styles.matchAvatarText}>
              {auth.currentUser?.displayName?.[0]?.toUpperCase() || 'Y'}
            </Text>
          </View>
          <Text style={styles.matchHeart}>💘</Text>
          <View style={[styles.matchAvatar, { backgroundColor: '#FF8888' }]}>
            <Text style={styles.matchAvatarText}>{matchedProfile.name[0]}</Text>
          </View>
        </View>
        <Text style={styles.matchName}>{matchedProfile.name}</Text>
        <TouchableOpacity
          style={styles.matchMessageBtn}
          onPress={() => {
            setShowMatch(false);
            router.push('/messages' as any);
          }}>
          <Text style={styles.matchMessageBtnText}>💬 Send a Message</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.matchKeepBtn}
          onPress={() => setShowMatch(false)}>
          <Text style={styles.matchKeepBtnText}>Keep Swiping</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Empty State
  if (!currentProfile) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>💘</Text>
        <Text style={styles.emptyText}>No more profiles!!</Text>
        <Text style={styles.emptySubText}>
          You've seen everyone nearby!! Check back later for more matches!!
        </Text>
        <Text style={styles.emptyMatches}>
          You have {matches.length} match{matches.length !== 1 ? 'es' : ''}!! 🎉
        </Text>
        <TouchableOpacity
          style={styles.emptyMatchesBtn}
          onPress={() => router.push('/messages' as any)}>
          <Text style={styles.emptyMatchesBtnText}>💬 View Matches</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.push('/home' as any)}>
          <Text style={styles.backBtnText}>← Back to Home</Text>
        </TouchableOpacity>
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
        <Text style={styles.headerTitle}>💘 Dating Mode</Text>
        <TouchableOpacity
          style={styles.coinDisplay}
          onPress={() => router.push('/coins' as any)}>
          <Text style={styles.coinText}>🪙 {coins}</Text>
        </TouchableOpacity>
      </View>

      {/* Compatibility Bar */}
      <View style={styles.compatibilityContainer}>
        <Text style={styles.compatibilityLabel}>
          Match Score: {currentProfile.compatibility}% 🔥
        </Text>
        <View style={styles.compatibilityBar}>
          <View style={[styles.compatibilityFill,
            { width: `${currentProfile.compatibility}%` as any }]} />
        </View>
      </View>

      {/* Swipe Card */}
      <Animated.View
        style={[styles.card, {
          transform: [
            { translateX: position.x },
            { translateY: position.y },
            { rotate }
          ]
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

        {/* Profile Avatar */}
        <View style={styles.cardAvatar}>
          <Text style={styles.cardAvatarText}>{currentProfile.name[0]}</Text>
          {currentProfile.verified && (
            <View style={styles.verifiedBadge}>
              <Text style={styles.verifiedText}>✅</Text>
            </View>
          )}
        </View>

        {/* Profile Info */}
        <View style={styles.cardInfo}>
          <View style={styles.cardNameRow}>
            <Text style={styles.cardName}>{currentProfile.name}</Text>
            <Text style={styles.cardAge}>{currentProfile.age}</Text>
          </View>
          <Text style={styles.cardLocation}>📍 {currentProfile.location}</Text>
          <Text style={styles.cardBio}>{currentProfile.bio}</Text>

          {/* Interests */}
          <View style={styles.interestRow}>
            {currentProfile.interests.map(i => (
              <View key={i} style={styles.interestTag}>
                <Text style={styles.interestText}>{i}</Text>
              </View>
            ))}
          </View>
        </View>

      </Animated.View>

      {/* Action Buttons */}
      <View style={styles.buttons}>
        <TouchableOpacity
          style={styles.nopeBtn}
          onPress={swipeLeft}>
          <Text style={styles.nopeBtnText}>✕</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.rewindBtn}
          onPress={handleRewind}>
          <Text style={styles.rewindBtnText}>↩️</Text>
          <Text style={styles.btnCoinCost}>5🪙</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.superLikeBtn}
          onPress={handleSuperLike}>
          <Text style={styles.superLikeBtnText}>⭐</Text>
          <Text style={styles.btnCoinCost}>10🪙</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.boostBtn}
          onPress={handleBoost}>
          <Text style={styles.boostBtnText}>🚀</Text>
          <Text style={styles.btnCoinCost}>30🪙</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.likeBtn}
          onPress={swipeRight}>
          <Text style={styles.likeBtnText}>♥</Text>
        </TouchableOpacity>
      </View>

      {/* Last Action */}
      {lastAction !== '' && (
        <Text style={styles.lastAction}>
          {lastAction === 'liked' ? '💚 Liked!!' :
           lastAction === 'passed' ? '❌ Passed' :
           lastAction === 'rewound' ? '↩️ Rewound!!' : ''}
        </Text>
      )}

      {/* Profile Counter */}
      <Text style={styles.profileCounter}>
        {currentIndex + 1} / {profiles.length} profiles
      </Text>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF0F0',
    padding: 20,
    paddingTop: 50,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  backText: {
    fontSize: 16,
    color: '#FF4458',
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  coinDisplay: {
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#FFD0D0',
  },
  coinText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FF4458',
  },
  compatibilityContainer: {
    marginBottom: 16,
  },
  compatibilityLabel: {
    fontSize: 13,
    color: '#666',
    marginBottom: 6,
    fontWeight: '600',
  },
  compatibilityBar: {
    height: 6,
    backgroundColor: '#FFD0D0',
    borderRadius: 3,
    overflow: 'hidden',
  },
  compatibilityFill: {
    height: '100%',
    backgroundColor: '#FF4458',
    borderRadius: 3,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#FF4458',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    marginBottom: 20,
    flex: 1,
    justifyContent: 'center',
  },
  likeStamp: {
    position: 'absolute',
    top: 30,
    left: 20,
    borderWidth: 4,
    borderColor: '#00cc44',
    borderRadius: 8,
    padding: 8,
    transform: [{ rotate: '-15deg' }],
    zIndex: 10,
  },
  likeStampText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#00cc44',
  },
  nopeStamp: {
    position: 'absolute',
    top: 30,
    right: 20,
    borderWidth: 4,
    borderColor: '#FF4458',
    borderRadius: 8,
    padding: 8,
    transform: [{ rotate: '15deg' }],
    zIndex: 10,
  },
  nopeStampText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FF4458',
  },
  cardAvatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#FF4458',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    position: 'relative',
    borderWidth: 4,
    borderColor: '#FFD0D0',
  },
  cardAvatarText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#fff',
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#fff',
    borderRadius: 12,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifiedText: {
    fontSize: 16,
  },
  cardInfo: {
    alignItems: 'center',
    width: '100%',
  },
  cardNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  cardName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  cardAge: {
    fontSize: 22,
    color: '#888',
    fontWeight: '500',
  },
  cardLocation: {
    fontSize: 14,
    color: '#888',
    marginBottom: 12,
  },
  cardBio: {
    fontSize: 15,
    color: '#555',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 22,
    paddingHorizontal: 8,
  },
  interestRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  interestTag: {
    backgroundColor: '#FFF0F0',
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#FFD0D0',
  },
  interestText: {
    fontSize: 13,
    color: '#FF4458',
    fontWeight: '600',
  },
  buttons: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  nopeBtn: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 2,
    borderColor: '#FF4458',
  },
  nopeBtnText: {
    fontSize: 24,
    color: '#FF4458',
  },
  rewindBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#FFD0D0',
  },
  rewindBtnText: {
    fontSize: 20,
  },
  superLikeBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 2,
    borderColor: '#FFD700',
  },
  superLikeBtnText: {
    fontSize: 20,
  },
  boostBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#FFD0D0',
  },
  boostBtnText: {
    fontSize: 20,
  },
  likeBtn: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 2,
    borderColor: '#00cc44',
  },
  likeBtnText: {
    fontSize: 28,
    color: '#00cc44',
  },
  btnCoinCost: {
    fontSize: 9,
    color: '#FF4458',
    fontWeight: '700',
    position: 'absolute',
    bottom: -14,
  },
  lastAction: {
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
    marginBottom: 4,
  },
  profileCounter: {
    textAlign: 'center',
    fontSize: 13,
    color: '#999',
  },
  matchContainer: {
    flex: 1,
    backgroundColor: '#FF4458',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  matchTitle: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 12,
    textAlign: 'center',
  },
  matchSubtitle: {
    fontSize: 18,
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
    marginBottom: 40,
    lineHeight: 26,
  },
  matchAvatars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 24,
  },
  matchAvatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: '#fff',
  },
  matchAvatarText: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#fff',
  },
  matchHeart: {
    fontSize: 40,
  },
  matchName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 40,
  },
  matchMessageBtn: {
    width: '100%',
    height: 56,
    backgroundColor: '#fff',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  matchMessageBtnText: {
    color: '#FF4458',
    fontSize: 18,
    fontWeight: '700',
  },
  matchKeepBtn: {
    paddingVertical: 12,
  },
  matchKeepBtnText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    backgroundColor: '#FFF0F0',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyIcon: {
    fontSize: 80,
    marginBottom: 24,
  },
  emptyText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  emptySubText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  emptyMatches: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FF4458',
    marginBottom: 16,
  },
  emptyMatchesBtn: {
    backgroundColor: '#FF4458',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
    marginBottom: 16,
  },
  emptyMatchesBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  backBtn: {
    paddingVertical: 12,
  },
  backBtnText: {
    color: '#888',
    fontSize: 15,
    fontWeight: '600',
  },
});