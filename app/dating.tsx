import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Animated, PanResponder, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const DUMMY_PROFILES = [
  { id: '1', name: 'Sarah', age: 23, bio: 'Love music and travel', interests: ['Music', 'Travel', 'Food'] },
  { id: '2', name: 'Emma', age: 25, bio: 'Fitness lover and foodie', interests: ['Fitness', 'Cooking', 'Movies'] },
  { id: '3', name: 'Grace', age: 22, bio: 'Art and photography', interests: ['Art', 'Photography', 'Nature'] },
  { id: '4', name: 'Lisa', age: 24, bio: 'Gaming and tech nerd', interests: ['Gaming', 'Tech', 'Movies'] },
  { id: '5', name: 'Amara', age: 26, bio: 'Dancing and fashion', interests: ['Dancing', 'Fashion', 'Travel'] },
];

export default function Dating() {
  const [profiles, setProfiles] = useState(DUMMY_PROFILES);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [lastSwipe, setLastSwipe] = useState('');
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
      toValue: { x: 500, y: 0 },
      duration: 300,
      useNativeDriver: false,
    }).start(() => nextProfile('liked'));
  };

  const swipeLeft = () => {
    Animated.timing(position, {
      toValue: { x: -500, y: 0 },
      duration: 300,
      useNativeDriver: false,
    }).start(() => nextProfile('passed'));
  };

  const nextProfile = (action: string) => {
    setLastSwipe(action);
    setCurrentIndex(prev => prev + 1);
    position.setValue({ x: 0, y: 0 });
  };

  const rotate = position.x.interpolate({
    inputRange: [-200, 0, 200],
    outputRange: ['-15deg', '0deg', '15deg'],
  });

  const likeOpacity = position.x.interpolate({
    inputRange: [0, 100],
    outputRange: [0, 1],
  });

  const nopeOpacity = position.x.interpolate({
    inputRange: [-100, 0],
    outputRange: [1, 0],
  });

  const currentProfile = profiles[currentIndex];

  if (!currentProfile) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No more profiles!! 😅</Text>
        <Text style={styles.emptySubText}>Check back later for more matches</Text>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.push('/home' as any)}>
          <Text style={styles.backBtnText}>Back to Home</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/home' as any)}>
          <Text style={styles.backText}>← Home</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>💘 Dating Mode</Text>
        <Text style={styles.coinText}>🪙 0</Text>
      </View>

      <Animated.View
        style={[styles.card, {
          transform: [
            { translateX: position.x },
            { translateY: position.y },
            { rotate }
          ]
        }]}
        {...panResponder.panHandlers}>

        <Animated.View style={[styles.likeStamp, { opacity: likeOpacity }]}>
          <Text style={styles.likeText}>LIKE 💚</Text>
        </Animated.View>

        <Animated.View style={[styles.nopeStamp, { opacity: nopeOpacity }]}>
          <Text style={styles.nopeText}>NOPE ❌</Text>
        </Animated.View>

        <View style={styles.cardAvatar}>
          <Text style={styles.avatarText}>
            {currentProfile.name[0]}
          </Text>
        </View>

        <View style={styles.cardInfo}>
          <Text style={styles.cardName}>
            {currentProfile.name}, {currentProfile.age}
          </Text>
          <Text style={styles.cardBio}>{currentProfile.bio}</Text>
          <View style={styles.interestRow}>
            {currentProfile.interests.map(i => (
              <View key={i} style={styles.interestTag}>
                <Text style={styles.interestTagText}>{i}</Text>
              </View>
            ))}
          </View>
        </View>

      </Animated.View>

      <View style={styles.buttons}>
        <TouchableOpacity style={styles.nopeBtn} onPress={swipeLeft}>
          <Text style={styles.nopeBtnText}>✕</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.superLikeBtn}>
          <Text style={styles.superLikeBtnText}>⭐</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.likeBtn} onPress={swipeRight}>
          <Text style={styles.likeBtnText}>♥</Text>
        </TouchableOpacity>
      </View>

      {lastSwipe !== '' && (
        <Text style={styles.swipeStatus}>
          {lastSwipe === 'liked' ? '💚 Liked!!' : '❌ Passed'}
        </Text>
      )}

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
    marginBottom: 20,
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
  coinText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    marginBottom: 24,
    minHeight: 400,
    justifyContent: 'center',
  },
  likeStamp: {
    position: 'absolute',
    top: 40,
    left: 20,
    borderWidth: 4,
    borderColor: '#00cc44',
    borderRadius: 8,
    padding: 8,
    transform: [{ rotate: '-15deg' }],
  },
  likeText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#00cc44',
  },
  nopeStamp: {
    position: 'absolute',
    top: 40,
    right: 20,
    borderWidth: 4,
    borderColor: '#FF4458',
    borderRadius: 8,
    padding: 8,
    transform: [{ rotate: '15deg' }],
  },
  nopeText: {
    fontSize: 28,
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
    marginBottom: 20,
  },
  avatarText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#fff',
  },
  cardInfo: {
    alignItems: 'center',
  },
  cardName: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  cardBio: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 16,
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
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#FF4458',
  },
  interestTagText: {
    fontSize: 13,
    color: '#FF4458',
    fontWeight: '500',
  },
  buttons: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 20,
  },
  nopeBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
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
    fontSize: 28,
    color: '#FF4458',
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
    fontSize: 22,
  },
  likeBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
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
  swipeStatus: {
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    color: '#333',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF0F0',
    padding: 24,
  },
  emptyText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  emptySubText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 32,
  },
  backBtn: {
    backgroundColor: '#FF4458',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
  },
  backBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});