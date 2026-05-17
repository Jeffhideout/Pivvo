import { useRouter } from 'expo-router';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  updateDoc,
  where
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, firestore } from '../firebaseConfig';
import { listenToUserPosts } from '../firebaseServices';
import { pickImage, uploadToCloudinary } from '../imageUpload';

export default function SocialProfile() {
  const router = useRouter();
  const user = auth.currentUser;

  // ── State ──────────────────────────────────────────────────────────────────
  const [userPosts, setUserPosts] = useState<any[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [activeTab, setActiveTab] = useState('POSTS');

  // Real stats
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);

  // Profile data
  const [bio, setBio] = useState('Living life one moment at a time 🌟 Nairobi, Kenya 🇰🇪');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);

  // Vibes received on profile
  const [profileVibes, setProfileVibes] = useState<Record<string, number>>({});

  // Friends (people this user orbits)
  const [friends, setFriends] = useState<any[]>([]);
  const [friendsLoading, setFriendsLoading] = useState(false);

  // Joined zones
  const [joinedZones, setJoinedZones] = useState<any[]>([]);

  // ── Load data ──────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!user) return;

    // Listen to user profile
    const unsubProfile = onSnapshot(doc(firestore, 'users', user.uid), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setBio(data.bio || 'Living life one moment at a time 🌟 Nairobi, Kenya 🇰🇪');
        setAvatarUrl(data.avatarUrl || '');
        setCoverUrl(data.coverUrl || '');
        setProfileVibes(data.profileVibes || {});
      }
    });

    // Listen to posts
    const unsubPosts = listenToUserPosts(user.uid, (posts) => {
      setUserPosts(posts);
      setLoadingPosts(false);
    });

    // Listen to followers count (people who orbit this user)
    const unsubFollowers = onSnapshot(
      query(collection(firestore, 'orbits'), where('followingId', '==', user.uid)),
      (snap) => setFollowersCount(snap.size)
    );

    // Listen to following count (people this user orbits)
    const unsubFollowing = onSnapshot(
      query(collection(firestore, 'orbits'), where('followerId', '==', user.uid)),
      (snap) => setFollowingCount(snap.size)
    );

    // Load friends and zones
    loadFriends();
    loadJoinedZones();

    return () => {
      unsubProfile();
      unsubPosts();
      unsubFollowers();
      unsubFollowing();
    };
  }, [user?.uid]);

  const loadFriends = async () => {
    if (!user) return;
    setFriendsLoading(true);
    try {
      const snap = await getDocs(
        query(collection(firestore, 'orbits'), where('followerId', '==', user.uid), limit(20))
      );
      const friendIds = snap.docs.map(d => d.data().followingId);
      const friendData: any[] = [];
      for (const id of friendIds.slice(0, 10)) {
        try {
          const userSnap = await getDoc(doc(firestore, 'users', id));
          if (userSnap.exists()) {
            friendData.push({ id, ...userSnap.data() });
          }
        } catch (_) {}
      }
      setFriends(friendData);
    } catch (e) { console.error('loadFriends:', e); }
    finally { setFriendsLoading(false); }
  };

  const loadJoinedZones = async () => {
    if (!user) return;
    try {
      const snap = await getDocs(
        query(collection(firestore, 'zoneMembers'), where('userId', '==', user.uid))
      );
      setJoinedZones(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) { console.error('loadJoinedZones:', e); }
  };

  // ── Photo uploads ──────────────────────────────────────────────────────────

  const handleChangeAvatar = async () => {
    try {
      const media = await pickImage();
      if (!media) return;
      setAvatarUploading(true);
      const url = await uploadToCloudinary(media.uri, 'image');
      await updateDoc(doc(firestore, 'users', user!.uid), { avatarUrl: url });
      setAvatarUrl(url);
      Alert.alert('✅ Avatar Updated!', 'Your profile photo has been updated!');
    } catch (e) {
      Alert.alert('Error', 'Could not upload photo. Please try again.');
    } finally { setAvatarUploading(false); }
  };

  const handleChangeCover = async () => {
    try {
      const media = await pickImage();
      if (!media) return;
      setCoverUploading(true);
      const url = await uploadToCloudinary(media.uri, 'image');
      await updateDoc(doc(firestore, 'users', user!.uid), { coverUrl: url });
      setCoverUrl(url);
      Alert.alert('✅ Cover Updated!', 'Your cover photo has been updated!');
    } catch (e) {
      Alert.alert('Error', 'Could not upload cover photo. Please try again.');
    } finally { setCoverUploading(false); }
  };

  // ── Send vibe on profile ───────────────────────────────────────────────────

  const handleSendProfileVibe = async (emoji: string, label: string) => {
    if (!user) return;
    try {
      const userRef = doc(firestore, 'users', user.uid);
      await updateDoc(userRef, {
        [`profileVibes.${emoji}`]: (profileVibes[emoji] || 0) + 1,
      });
      setProfileVibes(prev => ({ ...prev, [emoji]: (prev[emoji] || 0) + 1 }));
      Alert.alert('Vibe Sent!', `You sent a ${emoji} ${label} vibe!`);
    } catch (e) { console.error('handleSendProfileVibe:', e); }
  };

  // ── Unorbit friend ─────────────────────────────────────────────────────────

  const handleUnorbit = async (friendId: string, friendName: string) => {
    Alert.alert('Unorbit', `Stop orbiting ${friendName}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Unorbit',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteDoc(doc(firestore, 'orbits', `${user!.uid}_${friendId}`));
            setFriends(prev => prev.filter(f => f.id !== friendId));
          } catch (e) {
            Alert.alert('Error', 'Could not unorbit. Please try again.');
          }
        },
      },
    ]);
  };

  // ── Leave zone ─────────────────────────────────────────────────────────────

  const handleLeaveZone = async (zoneId: string, zoneName: string) => {
    Alert.alert('Leave Zone', `Leave ${zoneName}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Leave',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteDoc(doc(firestore, 'zoneMembers', `${user!.uid}_${zoneId}`));
            setJoinedZones(prev => prev.filter(z => z.zoneId !== zoneId));
          } catch (e) {
            Alert.alert('Error', 'Could not leave zone.');
          }
        },
      },
    ]);
  };

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <ScrollView style={styles.container}>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/social' as any)}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
        <TouchableOpacity onPress={() => router.push('/profile' as any)}>
          <Text style={styles.editText}>Settings</Text>
        </TouchableOpacity>
      </View>

      {/* Cover Photo */}
      <TouchableOpacity onPress={handleChangeCover} disabled={coverUploading}>
        <View style={styles.coverPhoto}>
          {coverUrl ? (
            <Image source={{ uri: coverUrl }} style={styles.coverImage} resizeMode="cover" />
          ) : (
            <Text style={styles.coverPhotoText}>🌅</Text>
          )}
          <View style={styles.changeCoverBtn}>
            {coverUploading
              ? <ActivityIndicator color="#fff" size="small" />
              : <Text style={styles.changeCoverText}>📷 Change Cover</Text>}
          </View>
        </View>
      </TouchableOpacity>

      {/* Profile Info */}
      <View style={styles.profileSection}>
        {/* Avatar */}
        <TouchableOpacity
          style={styles.avatarContainer}
          onPress={handleChangeAvatar}
          disabled={avatarUploading}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {user?.displayName?.[0]?.toUpperCase() || 'P'}
              </Text>
            </View>
          )}
          <View style={styles.changeAvatarBtn}>
            {avatarUploading
              ? <ActivityIndicator color="#fff" size="small" />
              : <Text style={styles.changeAvatarText}>📷</Text>}
          </View>
        </TouchableOpacity>

        <Text style={styles.username}>{user?.displayName || 'Pivvo User'}</Text>
        <Text style={styles.handle}>
          @{user?.displayName?.toLowerCase().replace(/ /g, '_') || 'pivvo_user'}
        </Text>
        <Text style={styles.bio}>{bio}</Text>

        {/* Real Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{loadingPosts ? '...' : userPosts.length}</Text>
            <Text style={styles.statLabel}>Posts</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{followersCount}</Text>
            <Text style={styles.statLabel}>Followers</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{followingCount}</Text>
            <Text style={styles.statLabel}>Following</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{friends.length}</Text>
            <Text style={styles.statLabel}>Orbiting</Text>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.editProfileBtn}
            onPress={() => router.push('/profile' as any)}>
            <Text style={styles.editProfileBtnText}>✏️ Edit Profile</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.shareProfileBtn}
            onPress={() => Alert.alert('Share', `Profile link copied!\npivvo.app/@${user?.displayName?.toLowerCase().replace(/ /g, '_') || 'user'}`)}>
            <Text style={styles.shareProfileBtnText}>↗️ Share</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Vibe Check — real counts */}
      <View style={styles.vibeSection}>
        <Text style={styles.vibeSectionTitle}>✨ Pivvo Vibe Check</Text>
        <Text style={styles.vibeSectionSubtitle}>How people vibe with you</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.vibeRow}>
            {[
              { emoji: '🔥', label: 'Fire' },
              { emoji: '💫', label: 'Vibing' },
              { emoji: '🎯', label: 'Goals' },
              { emoji: '💪', label: 'Strong' },
              { emoji: '🌟', label: 'Star' },
              { emoji: '😍', label: 'Love' },
            ].map(vibe => (
              <TouchableOpacity key={vibe.label} style={styles.vibeChip}
                onPress={() => handleSendProfileVibe(vibe.emoji, vibe.label)}>
                <Text style={styles.vibeEmoji}>{vibe.emoji}</Text>
                <Text style={styles.vibeLabel}>{vibe.label}</Text>
                <Text style={styles.vibeCount}>{profileVibes[vibe.emoji] || 0}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {['POSTS', 'FRIENDS', 'CIRCLES'].map(tab => (
          <TouchableOpacity key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}>
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab === 'POSTS' ? '📸 Posts'
                : tab === 'FRIENDS' ? '👥 Friends'
                : '⭕ Circles'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Posts Grid — real posts */}
      {activeTab === 'POSTS' && (
        <View style={styles.postsGrid}>
          {loadingPosts ? (
            <ActivityIndicator color="#FF4458" size="large" style={{ margin: 40 }} />
          ) : userPosts.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>📸</Text>
              <Text style={styles.emptyText}>No posts yet!</Text>
              <TouchableOpacity style={styles.emptyBtn}
                onPress={() => router.push('/social' as any)}>
                <Text style={styles.emptyBtnText}>Create Your First Post</Text>
              </TouchableOpacity>
            </View>
          ) : (
            userPosts.map(post => {
              const vibeCount = Object.values(post.vibes || {}).reduce((a: number, b: unknown) => a + (b as number), 0) as number;
              return (
                <TouchableOpacity key={post.id} style={styles.postGridItem}
                  onPress={() => Alert.alert('Post', `❤️ ${vibeCount} vibes\n💬 ${(post.comments || []).length} comments\n\n${post.content}`)}>
                  {post.mediaUrl ? (
                    <Image source={{ uri: post.mediaUrl }}
                      style={styles.postGridImage} resizeMode="cover" />
                  ) : (
                    <Text style={styles.postGridEmoji}>
                      {post.content?.slice(0, 2) || '✨'}
                    </Text>
                  )}
                  <View style={styles.postGridOverlay}>
                    <Text style={styles.postGridLikes}>❤️ {vibeCount}</Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>
      )}

      {/* Friends — real orbit list */}
      {activeTab === 'FRIENDS' && (
        <View style={styles.friendsList}>
          {friendsLoading ? (
            <ActivityIndicator color="#FF4458" size="large" />
          ) : friends.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>👥</Text>
              <Text style={styles.emptyText}>Not orbiting anyone yet!</Text>
              <TouchableOpacity style={styles.emptyBtn}
                onPress={() => router.push('/social' as any)}>
                <Text style={styles.emptyBtnText}>Find People to Orbit</Text>
              </TouchableOpacity>
            </View>
          ) : (
            friends.map(friend => (
              <View key={friend.id} style={styles.friendCard}>
                {friend.avatarUrl ? (
                  <Image source={{ uri: friend.avatarUrl }} style={styles.friendAvatarImage} />
                ) : (
                  <View style={styles.friendAvatar}>
                    <Text style={styles.friendAvatarText}>
                      {(friend.displayName || '?')[0].toUpperCase()}
                    </Text>
                  </View>
                )}
                <View style={styles.friendInfo}>
                  <Text style={styles.friendName}>{friend.displayName || 'User'}</Text>
                  <Text style={styles.friendMutual}>
                    @{friend.username || friend.id?.slice(0, 8)}
                  </Text>
                </View>
                <TouchableOpacity style={styles.friendMessageBtn}
                  onPress={() => router.push('/messages' as any)}>
                  <Text style={styles.friendMessageBtnText}>💬</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.unorbitBtn}
                  onPress={() => handleUnorbit(friend.id, friend.displayName || 'User')}>
                  <Text style={styles.unorbitBtnText}>✕</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      )}

      {/* Circles — real joined zones */}
      {activeTab === 'CIRCLES' && (
        <View style={styles.circlesList}>
          {joinedZones.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>⭕</Text>
              <Text style={styles.emptyText}>No circles joined yet!</Text>
              <TouchableOpacity style={styles.emptyBtn}
                onPress={() => router.push('/social' as any)}>
                <Text style={styles.emptyBtnText}>Join Zones</Text>
              </TouchableOpacity>
            </View>
          ) : (
            joinedZones.map(zone => (
              <View key={zone.id} style={styles.circleCard}>
                <View style={styles.circleAvatar}>
                  <Text style={styles.circleAvatarText}>{zone.zoneName?.[0] || '⭕'}</Text>
                </View>
                <View style={styles.circleInfo}>
                  <Text style={styles.circleName}>{zone.zoneName}</Text>
                  <Text style={styles.circleMembers}>Member</Text>
                </View>
                <TouchableOpacity style={styles.circleViewBtn}
                  onPress={() => router.push('/social' as any)}>
                  <Text style={styles.circleViewBtnText}>View →</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.leaveZoneBtn}
                  onPress={() => handleLeaveZone(zone.zoneId, zone.zoneName)}>
                  <Text style={styles.leaveZoneBtnText}>Leave</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      )}

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF0F0' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 50, paddingBottom: 12, backgroundColor: '#fff' },
  backText: { fontSize: 16, color: '#FF4458', fontWeight: '600' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  editText: { fontSize: 16, color: '#FF4458', fontWeight: '600' },

  coverPhoto: { height: 160, backgroundColor: '#FFD0D0', alignItems: 'center', justifyContent: 'center', position: 'relative' },
  coverImage: { width: '100%', height: '100%', position: 'absolute' },
  coverPhotoText: { fontSize: 64 },
  changeCoverBtn: { position: 'absolute', bottom: 8, right: 8, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 8, paddingVertical: 4, paddingHorizontal: 10 },
  changeCoverText: { color: '#fff', fontSize: 12, fontWeight: '600' },

  profileSection: { backgroundColor: '#fff', paddingHorizontal: 16, paddingBottom: 16, marginBottom: 8 },
  avatarContainer: { position: 'relative', alignSelf: 'center', marginTop: -50, marginBottom: 12 },
  avatar: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#FF4458', alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: '#fff' },
  avatarImage: { width: 100, height: 100, borderRadius: 50, borderWidth: 4, borderColor: '#fff' },
  avatarText: { fontSize: 40, fontWeight: 'bold', color: '#fff' },
  changeAvatarBtn: { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#FF4458', borderRadius: 16, width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  changeAvatarText: { fontSize: 14 },

  username: { fontSize: 22, fontWeight: 'bold', color: '#333', textAlign: 'center', marginBottom: 4 },
  handle: { fontSize: 14, color: '#FF4458', textAlign: 'center', marginBottom: 8 },
  bio: { fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 16, lineHeight: 22 },

  statsRow: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', marginBottom: 16, paddingVertical: 12, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#FFE0E0' },
  statBox: { alignItems: 'center', flex: 1 },
  statNum: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  statLabel: { fontSize: 12, color: '#888', marginTop: 2 },
  statDivider: { width: 1, height: 32, backgroundColor: '#FFE0E0' },

  actionRow: { flexDirection: 'row', gap: 12 },
  editProfileBtn: { flex: 1, height: 44, borderRadius: 10, borderWidth: 1, borderColor: '#FF4458', alignItems: 'center', justifyContent: 'center' },
  editProfileBtnText: { color: '#FF4458', fontSize: 14, fontWeight: '700' },
  shareProfileBtn: { height: 44, paddingHorizontal: 20, borderRadius: 10, backgroundColor: '#FFF0F0', alignItems: 'center', justifyContent: 'center' },
  shareProfileBtnText: { color: '#FF4458', fontSize: 14, fontWeight: '700' },

  vibeSection: { backgroundColor: '#fff', padding: 16, marginBottom: 8 },
  vibeSectionTitle: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 4 },
  vibeSectionSubtitle: { fontSize: 13, color: '#888', marginBottom: 12 },
  vibeRow: { flexDirection: 'row', gap: 10 },
  vibeChip: { alignItems: 'center', backgroundColor: '#FFF0F0', borderRadius: 16, padding: 12, borderWidth: 1, borderColor: '#FFD0D0', minWidth: 72 },
  vibeEmoji: { fontSize: 28, marginBottom: 4 },
  vibeLabel: { fontSize: 11, color: '#555', fontWeight: '600', marginBottom: 2 },
  vibeCount: { fontSize: 13, color: '#FF4458', fontWeight: '700' },

  tabs: { flexDirection: 'row', backgroundColor: '#fff', borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#FFE0E0', marginBottom: 8 },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabActive: { borderBottomWidth: 3, borderBottomColor: '#FF4458' },
  tabText: { fontSize: 13, color: '#888', fontWeight: '600' },
  tabTextActive: { color: '#FF4458' },

  postsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 3, paddingHorizontal: 3, marginBottom: 20 },
  postGridItem: { width: '32%', aspectRatio: 1, backgroundColor: '#FFD0D0', borderRadius: 8, alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' },
  postGridImage: { width: '100%', height: '100%', position: 'absolute' },
  postGridEmoji: { fontSize: 36 },
  postGridOverlay: { position: 'absolute', bottom: 4, right: 4, backgroundColor: 'rgba(0,0,0,0.4)', borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 },
  postGridLikes: { fontSize: 11, color: '#fff', fontWeight: '600' },

  emptyState: { alignItems: 'center', padding: 40, width: '100%' },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 16, color: '#888', marginBottom: 16 },
  emptyBtn: { backgroundColor: '#FF4458', borderRadius: 12, paddingVertical: 10, paddingHorizontal: 20 },
  emptyBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },

  friendsList: { padding: 16, gap: 12, marginBottom: 20 },
  friendCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, padding: 12, gap: 12 },
  friendAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#FF4458', alignItems: 'center', justifyContent: 'center' },
  friendAvatarImage: { width: 48, height: 48, borderRadius: 24 },
  friendAvatarText: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  friendInfo: { flex: 1 },
  friendName: { fontSize: 15, fontWeight: '700', color: '#333' },
  friendMutual: { fontSize: 12, color: '#888' },
  friendMessageBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFF0F0', alignItems: 'center', justifyContent: 'center' },
  friendMessageBtnText: { fontSize: 20 },
  unorbitBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#FFE0E0', alignItems: 'center', justifyContent: 'center' },
  unorbitBtnText: { fontSize: 14, color: '#FF4458', fontWeight: '700' },

  circlesList: { padding: 16, gap: 12, marginBottom: 20 },
  circleCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, padding: 12, gap: 12 },
  circleAvatar: { width: 48, height: 48, borderRadius: 12, backgroundColor: '#FF4458', alignItems: 'center', justifyContent: 'center' },
  circleAvatarText: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  circleInfo: { flex: 1 },
  circleName: { fontSize: 15, fontWeight: '700', color: '#333' },
  circleMembers: { fontSize: 12, color: '#888' },
  circleViewBtn: { borderWidth: 1, borderColor: '#FF4458', borderRadius: 8, paddingVertical: 6, paddingHorizontal: 12 },
  circleViewBtnText: { color: '#FF4458', fontSize: 13, fontWeight: '700' },
  leaveZoneBtn: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, paddingVertical: 6, paddingHorizontal: 10 },
  leaveZoneBtnText: { color: '#888', fontSize: 12, fontWeight: '600' },
});