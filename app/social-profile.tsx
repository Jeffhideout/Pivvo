import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { auth } from '../firebaseConfig';

const DUMMY_POSTS = [
  { id: '1', type: 'photo', content: '🌅', likes: 42 },
  { id: '2', type: 'text', content: '🚀', likes: 28 },
  { id: '3', type: 'photo', content: '🎵', likes: 65 },
  { id: '4', type: 'photo', content: '🏙️', likes: 31 },
  { id: '5', type: 'text', content: '💪', likes: 19 },
  { id: '6', type: 'photo', content: '🌿', likes: 87 },
];

export default function SocialProfile() {
  const [activeTab, setActiveTab] = useState('POSTS');
  const [following, setFollowing] = useState(false);
  const router = useRouter();
  const user = auth.currentUser;
  const isOwnProfile = true;

  return (
    <ScrollView style={styles.container}>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/social' as any)}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
        {isOwnProfile && (
          <TouchableOpacity
            onPress={() => Alert.alert('Edit Profile', 'Profile editing coming soon!!')}>
            <Text style={styles.editText}>Edit</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Cover Photo */}
      <View style={styles.coverPhoto}>
        <Text style={styles.coverPhotoText}>🌅</Text>
        {isOwnProfile && (
          <TouchableOpacity
            style={styles.changeCoverBtn}
            onPress={() => Alert.alert('Cover Photo', 'Photo upload coming soon!! 📷')}>
            <Text style={styles.changeCoverText}>📷 Change Cover</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Profile Info */}
      <View style={styles.profileSection}>
        <View style={styles.avatarContainer}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.displayName?.[0]?.toUpperCase() || 'P'}
            </Text>
          </View>
          {isOwnProfile && (
            <TouchableOpacity
              style={styles.changeAvatarBtn}
              onPress={() => Alert.alert('Profile Photo', 'Photo upload coming soon!! 📷')}>
              <Text style={styles.changeAvatarText}>📷</Text>
            </TouchableOpacity>
          )}
        </View>

        <Text style={styles.username}>{user?.displayName || 'Pivvo User'}</Text>
        <Text style={styles.handle}>@{user?.displayName?.toLowerCase().replace(' ', '_') || 'pivvo_user'}</Text>

        <Text style={styles.bio}>
          Living life one moment at a time 🌟 Nairobi, Kenya 🇰🇪
        </Text>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{DUMMY_POSTS.length}</Text>
            <Text style={styles.statLabel}>Posts</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statNum}>248</Text>
            <Text style={styles.statLabel}>Followers</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statNum}>183</Text>
            <Text style={styles.statLabel}>Following</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statNum}>42</Text>
            <Text style={styles.statLabel}>Friends</Text>
          </View>
        </View>

        {/* Action Buttons */}
        {isOwnProfile ? (
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.editProfileBtn}
              onPress={() => Alert.alert('Edit Profile', 'Coming soon!!')}>
              <Text style={styles.editProfileBtnText}>✏️ Edit Profile</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.shareProfileBtn}
              onPress={() => Alert.alert('Share', 'Profile link copied!! pivvo.app/@jeff123')}>
              <Text style={styles.shareProfileBtnText}>↗️ Share</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.followBtn, following && styles.followingBtn]}
              onPress={() => setFollowing(!following)}>
              <Text style={[styles.followBtnText, following && styles.followingBtnText]}>
                {following ? '✓ Following' : '+ Follow'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.messageBtn}
              onPress={() => router.push('/messages' as any)}>
              <Text style={styles.messageBtnText}>💬 Message</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Pivvo Vibe Check */}
      <View style={styles.vibeSection}>
        <Text style={styles.vibeSectionTitle}>✨ Pivvo Vibe Check</Text>
        <Text style={styles.vibeSectionSubtitle}>How people vibe with you today</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.vibeRow}>
            {[
              { emoji: '🔥', label: 'Fire', count: 24 },
              { emoji: '💫', label: 'Vibing', count: 18 },
              { emoji: '🎯', label: 'Goals', count: 31 },
              { emoji: '💪', label: 'Strong', count: 12 },
              { emoji: '🌟', label: 'Star', count: 45 },
              { emoji: '😍', label: 'Love', count: 67 },
            ].map(vibe => (
              <TouchableOpacity
                key={vibe.label}
                style={styles.vibeChip}
                onPress={() => Alert.alert('Vibe Check!!', `You sent a ${vibe.emoji} ${vibe.label} vibe!!`)}>
                <Text style={styles.vibeEmoji}>{vibe.emoji}</Text>
                <Text style={styles.vibeLabel}>{vibe.label}</Text>
                <Text style={styles.vibeCount}>{vibe.count}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabs}>
        {['POSTS', 'FRIENDS', 'CIRCLES'].map(tab => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}>
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab === 'POSTS' ? '📸 Posts' :
               tab === 'FRIENDS' ? '👥 Friends' : '⭕ Circles'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Tab Content */}
      {activeTab === 'POSTS' && (
        <View style={styles.postsGrid}>
          {DUMMY_POSTS.map(post => (
            <TouchableOpacity
              key={post.id}
              style={styles.postGridItem}
              onPress={() => Alert.alert('Post', `${post.likes} vibes on this post!!`)}>
              <Text style={styles.postGridEmoji}>{post.content}</Text>
              <View style={styles.postGridOverlay}>
                <Text style={styles.postGridLikes}>❤️ {post.likes}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {activeTab === 'FRIENDS' && (
        <View style={styles.friendsList}>
          {['Amara Osei', 'David Kimani', 'Kemi Adeyemi', 'Grace Wanjiru', 'Brian Otieno'].map(friend => (
            <View key={friend} style={styles.friendCard}>
              <View style={styles.friendAvatar}>
                <Text style={styles.friendAvatarText}>{friend[0]}</Text>
              </View>
              <View style={styles.friendInfo}>
                <Text style={styles.friendName}>{friend}</Text>
                <Text style={styles.friendMutual}>3 mutual friends</Text>
              </View>
              <TouchableOpacity
                style={styles.friendMessageBtn}
                onPress={() => router.push('/messages' as any)}>
                <Text style={styles.friendMessageBtnText}>💬</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      {activeTab === 'CIRCLES' && (
        <View style={styles.circlesList}>
          {['Nairobi Tech 🖥️', 'Photography Ke 📸', 'Music Lovers 254 🎵'].map(circle => (
            <View key={circle} style={styles.circleCard}>
              <View style={styles.circleAvatar}>
                <Text style={styles.circleAvatarText}>{circle[0]}</Text>
              </View>
              <View style={styles.circleInfo}>
                <Text style={styles.circleName}>{circle}</Text>
                <Text style={styles.circleMembers}>
                  {Math.floor(Math.random() * 500 + 100)} members
                </Text>
              </View>
              <TouchableOpacity style={styles.circleViewBtn}>
                <Text style={styles.circleViewBtnText}>View →</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF0F0',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 12,
    backgroundColor: '#fff',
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
  editText: {
    fontSize: 16,
    color: '#FF4458',
    fontWeight: '600',
  },
  coverPhoto: {
    height: 160,
    backgroundColor: '#FFD0D0',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  coverPhotoText: {
    fontSize: 64,
  },
  changeCoverBtn: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  changeCoverText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  profileSection: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingBottom: 16,
    marginBottom: 8,
  },
  avatarContainer: {
    position: 'relative',
    alignSelf: 'center',
    marginTop: -50,
    marginBottom: 12,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#FF4458',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: '#fff',
  },
  avatarText: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#fff',
  },
  changeAvatarBtn: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#FF4458',
    borderRadius: 16,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  changeAvatarText: {
    fontSize: 14,
  },
  username: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 4,
  },
  handle: {
    fontSize: 14,
    color: '#FF4458',
    textAlign: 'center',
    marginBottom: 8,
  },
  bio: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 22,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#FFE0E0',
  },
  statBox: {
    alignItems: 'center',
    flex: 1,
  },
  statNum: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  statLabel: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#FFE0E0',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  editProfileBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FF4458',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editProfileBtnText: {
    color: '#FF4458',
    fontSize: 14,
    fontWeight: '700',
  },
  shareProfileBtn: {
    height: 44,
    paddingHorizontal: 20,
    borderRadius: 10,
    backgroundColor: '#FFF0F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareProfileBtnText: {
    color: '#FF4458',
    fontSize: 14,
    fontWeight: '700',
  },
  followBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#FF4458',
    alignItems: 'center',
    justifyContent: 'center',
  },
  followingBtn: {
    backgroundColor: '#FFF0F0',
    borderWidth: 1,
    borderColor: '#FF4458',
  },
  followBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  followingBtnText: {
    color: '#FF4458',
  },
  messageBtn: {
    height: 44,
    paddingHorizontal: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FF4458',
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageBtnText: {
    color: '#FF4458',
    fontSize: 14,
    fontWeight: '700',
  },
  vibeSection: {
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 8,
  },
  vibeSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
  },
  vibeSectionSubtitle: {
    fontSize: 13,
    color: '#888',
    marginBottom: 12,
  },
  vibeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  vibeChip: {
    alignItems: 'center',
    backgroundColor: '#FFF0F0',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FFD0D0',
    minWidth: 72,
  },
  vibeEmoji: {
    fontSize: 28,
    marginBottom: 4,
  },
  vibeLabel: {
    fontSize: 11,
    color: '#555',
    fontWeight: '600',
    marginBottom: 2,
  },
  vibeCount: {
    fontSize: 13,
    color: '#FF4458',
    fontWeight: '700',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#FFE0E0',
    marginBottom: 8,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  tabActive: {
    borderBottomWidth: 3,
    borderBottomColor: '#FF4458',
  },
  tabText: {
    fontSize: 13,
    color: '#888',
    fontWeight: '600',
  },
  tabTextActive: {
    color: '#FF4458',
  },
  postsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 3,
    paddingHorizontal: 3,
    marginBottom: 20,
  },
  postGridItem: {
    width: '32%',
    aspectRatio: 1,
    backgroundColor: '#FFD0D0',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  postGridEmoji: {
    fontSize: 48,
  },
  postGridOverlay: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  postGridLikes: {
    fontSize: 11,
    color: '#fff',
    fontWeight: '600',
  },
  friendsList: {
    padding: 16,
    gap: 12,
    marginBottom: 20,
  },
  friendCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  friendAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FF4458',
    alignItems: 'center',
    justifyContent: 'center',
  },
  friendAvatarText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
  },
  friendInfo: {
    flex: 1,
  },
  friendName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#333',
  },
  friendMutual: {
    fontSize: 12,
    color: '#888',
  },
  friendMessageBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF0F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  friendMessageBtnText: {
    fontSize: 20,
  },
  circlesList: {
    padding: 16,
    gap: 12,
    marginBottom: 20,
  },
  circleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  circleAvatar: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#FF4458',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleAvatarText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
  },
  circleInfo: {
    flex: 1,
  },
  circleName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#333',
  },
  circleMembers: {
    fontSize: 12,
    color: '#888',
  },
  circleViewBtn: {
    borderWidth: 1,
    borderColor: '#FF4458',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  circleViewBtnText: {
    color: '#FF4458',
    fontSize: 13,
    fontWeight: '700',
  },
});