import { useRouter } from 'expo-router';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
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
import { createPost } from '../firebaseServices';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Moment {
  id: string;
  icon: string;
  title: string;
  date: string;
  content: string;
  type: string;
  color: string;
  bg: string;
  liked: boolean;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function Moments() {
  const router = useRouter();
  const user = auth.currentUser;

  const [moments, setMoments] = useState<Moment[]>([]);
  const [upcoming, setUpcoming] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sharing, setSharing] = useState('');

  // ── Load real moments from Firebase ───────────────────────────────────────

  useEffect(() => {
    if (!user) return;
    loadMoments();
    loadUpcoming();
  }, [user?.uid]);

  const loadMoments = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const generatedMoments: Moment[] = [];

      // 1. Account creation milestone
      const userSnap = await getDoc(doc(firestore, 'users', user.uid));
      if (userSnap.exists()) {
        const userData = userSnap.data();
        const createdAt = userData.createdAt?.toDate?.();
        if (createdAt) {
          generatedMoments.push({
            id: 'joined',
            icon: '🎉',
            title: 'You Joined Pivvo!',
            date: createdAt.toLocaleDateString('en-KE', { month: 'long', day: 'numeric', year: 'numeric' }),
            content: `You joined Pivvo and started your journey on ${createdAt.toLocaleDateString()}! Look how far you've come! The best is yet to come! 🚀`,
            type: 'milestone',
            color: '#FFD700',
            bg: '#FFFBF0',
            liked: false,
          });
        }
      }

      // 2. First match milestone
      const matchSnap = await getDocs(
        query(
          collection(firestore, 'matches'),
          where('users', 'array-contains', user.uid),
          where('status', '==', 'matched'),
          orderBy('timestamp', 'asc'),
          limit(1)
        )
      );
      if (!matchSnap.empty) {
        const match = matchSnap.docs[0].data();
        const matchDate = match.timestamp?.toDate?.();
        const otherName = Object.values(match.userNames || {}).find((n: any) => n !== user.displayName) || 'someone';
        generatedMoments.push({
          id: 'first_match',
          icon: '💘',
          title: 'Your First Match!',
          date: matchDate?.toLocaleDateString('en-KE', { month: 'long', day: 'numeric', year: 'numeric' }) || 'Recently',
          content: `You matched with ${otherName} for the first time! That was a special moment! Every great story has a beginning! 💕`,
          type: 'match',
          color: '#FF4458',
          bg: '#FFF0F0',
          liked: false,
        });
      }

      // 3. First post milestone
      const postsSnap = await getDocs(
        query(
          collection(firestore, 'posts'),
          where('userId', '==', user.uid),
          orderBy('timestamp', 'asc'),
          limit(1)
        )
      );
      if (!postsSnap.empty) {
        const post = postsSnap.docs[0].data();
        const postDate = post.timestamp?.toDate?.();
        const totalVibes = Object.values(post.vibes || {}).reduce((a: number, b: unknown) => a + (b as number), 0);
        generatedMoments.push({
          id: 'first_post',
          icon: '📱',
          title: 'First Post on Pivvo Social!',
          date: postDate?.toLocaleDateString('en-KE', { month: 'long', day: 'numeric', year: 'numeric' }) || 'Recently',
          content: `You shared your first post on Pivvo Social${totalVibes > 0 ? ` and got ${totalVibes} vibes` : ''}! The community loved you from day one! ❤️`,
          type: 'social',
          color: '#1877F2',
          bg: '#F0F8FF',
          liked: false,
        });
      }

      // 4. First Spark milestone
      const sparkSnap = await getDocs(
        query(
          collection(firestore, 'dailySparks'),
          where('userId', '==', user.uid),
          orderBy('timestamp', 'asc'),
          limit(1)
        )
      );
      if (!sparkSnap.empty) {
        const spark = sparkSnap.docs[0].data();
        const sparkDate = spark.timestamp?.toDate?.();
        generatedMoments.push({
          id: 'first_spark',
          icon: '⚡',
          title: 'First Pivvo Spark!',
          date: sparkDate?.toLocaleDateString('en-KE', { month: 'long', day: 'numeric', year: 'numeric' }) || 'Recently',
          content: `You received your very first Pivvo Spark match! A ${spark.sparkProfile?.compatibility || 90}% compatibility score! Did it lead somewhere special? 😊`,
          type: 'spark',
          color: '#FF8C00',
          bg: '#FFF8F0',
          liked: false,
        });
      }

      // 5. First coin purchase milestone
      const purchaseSnap = await getDocs(
        query(
          collection(firestore, 'purchases'),
          where('userId', '==', user.uid),
          orderBy('timestamp', 'asc'),
          limit(1)
        )
      );
      if (!purchaseSnap.empty) {
        const purchase = purchaseSnap.docs[0].data();
        const purchaseDate = purchase.timestamp?.toDate?.();
        generatedMoments.push({
          id: 'first_purchase',
          icon: '🪙',
          title: 'First Coin Purchase!',
          date: purchaseDate?.toLocaleDateString('en-KE', { month: 'long', day: 'numeric', year: 'numeric' }) || 'Recently',
          content: `You bought your first Pivvo Coins — ${purchase.packageName}! That Super Like you sent — was it worth it? We think so! 😄`,
          type: 'coins',
          color: '#FFD700',
          bg: '#FFFBF0',
          liked: false,
        });
      }

      // 6. First zone joined milestone
      const zoneSnap = await getDocs(
        query(
          collection(firestore, 'zoneMembers'),
          where('userId', '==', user.uid),
          orderBy('timestamp', 'asc'),
          limit(1)
        )
      );
      if (!zoneSnap.empty) {
        const zone = zoneSnap.docs[0].data();
        const zoneDate = zone.timestamp?.toDate?.();
        generatedMoments.push({
          id: 'first_zone',
          icon: '👥',
          title: 'Joined Your First Circle!',
          date: zoneDate?.toLocaleDateString('en-KE', { month: 'long', day: 'numeric', year: 'numeric' }) || 'Recently',
          content: `You joined ${zone.zoneName}! You've been an amazing member ever since! Keep connecting! 🤝`,
          type: 'social',
          color: '#1877F2',
          bg: '#F0F8FF',
          liked: false,
        });
      }

      // 7. Post count milestones
      const allPostsSnap = await getDocs(
        query(collection(firestore, 'posts'), where('userId', '==', user.uid))
      );
      const postCount = allPostsSnap.size;
      if (postCount >= 10) {
        generatedMoments.push({
          id: 'posts_10',
          icon: '🏆',
          title: `${postCount} Posts on Pivvo!`,
          date: 'Milestone',
          content: `You've shared ${postCount} posts on Pivvo Social! You're a real content creator! Keep the vibes coming! 🌊`,
          type: 'milestone',
          color: '#00cc44',
          bg: '#F0FFF4',
          liked: false,
        });
      }

      // 8. Match count milestone
      const allMatchSnap = await getDocs(
        query(
          collection(firestore, 'matches'),
          where('users', 'array-contains', user.uid),
          where('status', '==', 'matched')
        )
      );
      if (allMatchSnap.size >= 5) {
        generatedMoments.push({
          id: 'matches_5',
          icon: '💘',
          title: `${allMatchSnap.size} Matches!`,
          date: 'Milestone',
          content: `You've made ${allMatchSnap.size} matches on Pivvo! You're clearly irresistible! Keep swiping! 🔥`,
          type: 'match',
          color: '#FF4458',
          bg: '#FFF0F0',
          liked: false,
        });
      }

      // Load liked moments from Firebase
      const likedSnap = await getDocs(
        query(collection(firestore, 'likedMoments'), where('userId', '==', user.uid))
      );
      const likedIds = likedSnap.docs.map(d => d.data().momentId);

      // Apply liked state
      const finalMoments = generatedMoments.map(m => ({
        ...m,
        liked: likedIds.includes(m.id),
      }));

      setMoments(finalMoments);
    } catch (e) {
      console.error('loadMoments:', e);
    } finally {
      setLoading(false);
    }
  };

  const loadUpcoming = async () => {
    if (!user) return;
    const upcomingItems: any[] = [];

    try {
      // Days since joining
      const userSnap = await getDoc(doc(firestore, 'users', user.uid));
      if (userSnap.exists()) {
        const createdAt = userSnap.data().createdAt?.toDate?.();
        if (createdAt) {
          const daysSince = Math.floor((Date.now() - createdAt.getTime()) / 86400000);
          const daysToAnniversary = 365 - (daysSince % 365);
          upcomingItems.push({
            icon: '🎂',
            title: 'Pivvo Anniversary',
            desc: `Your ${Math.floor(daysSince / 365) + 1} year anniversary is in ${daysToAnniversary} days!`,
          });
        }
      }

      // Next spark countdown
      const now = new Date();
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);
      const hoursLeft = Math.floor((tomorrow.getTime() - now.getTime()) / 3600000);
      upcomingItems.push({
        icon: '⚡',
        title: 'Next Spark',
        desc: `Your daily Spark refreshes in ${hoursLeft} hours!`,
      });

      // Total vibes milestone
      const postsSnap = await getDocs(
        query(collection(firestore, 'posts'), where('userId', '==', user.uid))
      );
      let totalVibes = 0;
      postsSnap.docs.forEach(d => {
        const vibes = d.data().vibes || {};
        totalVibes += Object.values(vibes).reduce((a: number, b: unknown) => a + (b as number), 0);
      });
      const nextMilestone = Math.ceil((totalVibes + 1) / 100) * 100;
      upcomingItems.push({
        icon: '🏆',
        title: `${nextMilestone} Vibes Milestone`,
        desc: `You're ${nextMilestone - totalVibes} vibes away from your next badge!`,
      });

      setUpcoming(upcomingItems);
    } catch (e) {
      console.error('loadUpcoming:', e);
      setUpcoming([
        { icon: '⚡', title: 'Next Spark', desc: 'Your daily Spark refreshes soon!' },
        { icon: '🏆', title: 'Keep Going!', desc: 'More milestones await you!' },
      ]);
    }
  };

  // ── Toggle Like ────────────────────────────────────────────────────────────

  const handleToggleLike = async (moment: Moment) => {
    if (!user) return;
    const newLiked = !moment.liked;

    // Optimistic update
    setMoments(prev => prev.map(m =>
      m.id === moment.id ? { ...m, liked: newLiked } : m
    ));

    try {
      if (newLiked) {
        await addDoc(collection(firestore, 'likedMoments'), {
          userId: user.uid,
          momentId: moment.id,
          timestamp: serverTimestamp(),
        });
      } else {
        const snap = await getDocs(
          query(
            collection(firestore, 'likedMoments'),
            where('userId', '==', user.uid),
            where('momentId', '==', moment.id)
          )
        );
        for (const d of snap.docs) {
          await deleteDoc(d.ref);
        }
      }
    } catch (e) { console.error('handleToggleLike:', e); }
  };

  // ── Share Moment ───────────────────────────────────────────────────────────

  const handleShare = async (moment: Moment) => {
    Alert.alert(
      '↗️ Share Moment',
      `Share "${moment.title}" to your Social feed?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Share!',
          onPress: async () => {
            setSharing(moment.id);
            try {
              await createPost({
                username: user?.displayName?.toLowerCase().replace(/ /g, '_') || 'you',
                displayName: user?.displayName || 'You',
                avatar: user?.displayName?.[0]?.toUpperCase() || 'Y',
                content: `✨ ${moment.title}\n\n${moment.content}`,
                zone: 'Milestones',
                mood: 'yellow',
                pulseScore: 100,
                vibes: {},
                ripples: 0,
                comments: [],
                orbiting: false,
                showComments: false,
                myVibe: '',
                mediaUrl: '',
                mediaType: '',
                userId: user?.uid || '',
              });
              Alert.alert('Shared! 🎉', 'Your moment has been shared to your Social feed!');
            } catch (e) {
              console.error('handleShare:', e);
              Alert.alert('Error', 'Could not share moment. Please try again.');
            } finally {
              setSharing('');
            }
          },
        },
      ]
    );
  };

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <ScrollView style={styles.container}>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/home' as any)}>
          <Text style={styles.backText}>← Home</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>✨ Pivvo Moments</Text>
        <View style={{ width: 60 }} />
      </View>

      {/* Banner */}
      <View style={styles.banner}>
        <Text style={styles.bannerIcon}>✨</Text>
        <View style={styles.bannerText}>
          <Text style={styles.bannerTitle}>
            Hey {user?.displayName?.split(' ')[0] || 'there'}!
          </Text>
          <Text style={styles.bannerSubtitle}>
            Relive your best Pivvo memories!
          </Text>
        </View>
      </View>

      {/* Upcoming */}
      {upcoming.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>📅 Coming Up</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}
            style={styles.upcomingRow}>
            {upcoming.map((item, i) => (
              <View key={i} style={styles.upcomingCard}>
                <Text style={styles.upcomingIcon}>{item.icon}</Text>
                <Text style={styles.upcomingTitle}>{item.title}</Text>
                <Text style={styles.upcomingDesc}>{item.desc}</Text>
              </View>
            ))}
          </ScrollView>
        </>
      )}

      {/* Moments Feed */}
      <Text style={styles.sectionTitle}>🎬 Your Moments</Text>

      {loading ? (
        <ActivityIndicator color="#FF4458" size="large" style={{ marginTop: 40 }} />
      ) : moments.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>✨</Text>
          <Text style={styles.emptyTitle}>No moments yet!</Text>
          <Text style={styles.emptyText}>
            Start swiping, posting, and connecting — every action creates a memory!
          </Text>
          <TouchableOpacity style={styles.emptyBtn}
            onPress={() => router.push('/dating' as any)}>
            <Text style={styles.emptyBtnText}>Start Creating Moments 💘</Text>
          </TouchableOpacity>
        </View>
      ) : (
        moments.map(moment => (
          <View key={moment.id}
            style={[styles.momentCard,
              { backgroundColor: moment.bg, borderLeftColor: moment.color }]}>

            <View style={styles.momentHeader}>
              <View style={[styles.momentIconContainer,
                { backgroundColor: moment.color + '22' }]}>
                <Text style={styles.momentIcon}>{moment.icon}</Text>
              </View>
              <View style={styles.momentMeta}>
                <Text style={styles.momentTitle}>{moment.title}</Text>
                <Text style={styles.momentDate}>📅 {moment.date}</Text>
              </View>
            </View>

            <Text style={styles.momentContent}>{moment.content}</Text>

            <View style={styles.momentActions}>
              <TouchableOpacity style={styles.momentActionBtn}
                onPress={() => handleToggleLike(moment)}>
                <Text style={styles.momentActionText}>
                  {moment.liked ? '❤️ Loved' : '🤍 Love'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.momentActionBtn, sharing === moment.id && { opacity: 0.6 }]}
                onPress={() => handleShare(moment)}
                disabled={sharing === moment.id}>
                {sharing === moment.id
                  ? <ActivityIndicator color="#555" size="small" />
                  : <Text style={styles.momentActionText}>↗️ Share</Text>}
              </TouchableOpacity>

              <View style={[styles.momentTypeBadge,
                { backgroundColor: moment.color + '22' }]}>
                <Text style={[styles.momentTypeText, { color: moment.color }]}>
                  {moment.type.toUpperCase()}
                </Text>
              </View>
            </View>
          </View>
        ))
      )}

      {/* Footer CTA */}
      <View style={styles.futureMoments}>
        <Text style={styles.futureIcon}>🌟</Text>
        <Text style={styles.futureTitle}>More moments coming!</Text>
        <Text style={styles.futureText}>
          Keep using Pivvo — every match, post, spark and connection becomes a moment you can relive! 💫
        </Text>
        <TouchableOpacity style={styles.futureBtn}
          onPress={() => router.push('/dating' as any)}>
          <Text style={styles.futureBtnText}>Create New Moments 💘</Text>
        </TouchableOpacity>
      </View>

    </ScrollView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF0F0' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 50, paddingBottom: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#FFE0E0' },
  backText: { fontSize: 16, color: '#FF4458', fontWeight: '600' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#333' },

  banner: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FF4458', padding: 20, gap: 16 },
  bannerIcon: { fontSize: 40 },
  bannerText: { flex: 1 },
  bannerTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff', marginBottom: 4 },
  bannerSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.85)' },

  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#333', paddingHorizontal: 16, paddingTop: 20, paddingBottom: 12 },

  upcomingRow: { paddingLeft: 16, paddingBottom: 8 },
  upcomingCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginRight: 12, width: 180, borderWidth: 1, borderColor: '#FFE0E0' },
  upcomingIcon: { fontSize: 32, marginBottom: 8 },
  upcomingTitle: { fontSize: 14, fontWeight: '700', color: '#333', marginBottom: 4 },
  upcomingDesc: { fontSize: 12, color: '#888', lineHeight: 18 },

  momentCard: { borderRadius: 16, padding: 16, marginHorizontal: 16, marginBottom: 16, borderLeftWidth: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  momentHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  momentIconContainer: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  momentIcon: { fontSize: 28 },
  momentMeta: { flex: 1 },
  momentTitle: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 4 },
  momentDate: { fontSize: 13, color: '#888' },
  momentContent: { fontSize: 15, color: '#555', lineHeight: 24, marginBottom: 16 },
  momentActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  momentActionBtn: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.8)', borderWidth: 1, borderColor: 'rgba(0,0,0,0.08)' },
  momentActionText: { fontSize: 13, fontWeight: '600', color: '#555' },
  momentTypeBadge: { marginLeft: 'auto' as any, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 20 },
  momentTypeText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },

  emptyState: { alignItems: 'center', padding: 40 },
  emptyIcon: { fontSize: 64, marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: '#333', marginBottom: 8 },
  emptyText: { fontSize: 14, color: '#666', textAlign: 'center', lineHeight: 22, marginBottom: 20 },
  emptyBtn: { backgroundColor: '#FF4458', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 24 },
  emptyBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },

  futureMoments: { alignItems: 'center', padding: 32, marginHorizontal: 16, marginBottom: 40, backgroundColor: '#fff', borderRadius: 20, borderWidth: 1, borderColor: '#FFE0E0' },
  futureIcon: { fontSize: 56, marginBottom: 16 },
  futureTitle: { fontSize: 20, fontWeight: 'bold', color: '#333', marginBottom: 8 },
  futureText: { fontSize: 14, color: '#666', textAlign: 'center', lineHeight: 22, marginBottom: 20 },
  futureBtn: { backgroundColor: '#FF4458', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 24 },
  futureBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});