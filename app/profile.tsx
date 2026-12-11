import { useRouter } from 'expo-router';
import { signOut, updateProfile } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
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
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, firestore } from '../firebaseConfig';
import { syncPublicProfile } from '../publicProfiles';
import { pickImage, uploadToCloudinary } from '../imageUpload';

export default function Profile() {
  const router = useRouter();
  const user = auth.currentUser;

  // ── State ──────────────────────────────────────────────────────────────────
  const [editing, setEditing] = useState(false);
  const [newDisplayName, setNewDisplayName] = useState(user?.displayName || '');
  const [newBio, setNewBio] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [avatarUrl, setAvatarUrl] = useState(user?.photoURL || '');
  const [loading, setLoading] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);

  // Real stats
  const [matches, setMatches] = useState(0);
  const [orbiting, setOrbiting] = useState(0);
  const [posts, setPosts] = useState(0);
  const [coins, setCoins] = useState(0);
  const [blockedUsers, setBlockedUsers] = useState<any[]>([]);
  const [statsLoading, setStatsLoading] = useState(true);

  // ── Load real data ─────────────────────────────────────────────────────────

  useEffect(() => {
    if (!user) return;

    // Listen to user profile (coins, bio, etc.)
    const userRef = doc(firestore, 'users', user.uid);
    const unsubUser = onSnapshot(userRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setCoins(data.coins || 0);
        setNewBio(data.bio || '');
        setNewPhone(data.phone || '');
        setNewLocation(data.location || '');
        setAvatarUrl(data.avatarUrl || user.photoURL || '');
      }
    });

    // Real matches count
    const matchesUnsub = onSnapshot(
      query(
        collection(firestore, 'matches'),
        where('users', 'array-contains', user.uid),
        where('status', '==', 'matched')
      ),
      (snap) => setMatches(snap.size)
    );

    // Real orbiting count
    const orbitUnsub = onSnapshot(
      query(collection(firestore, 'orbits'), where('followerId', '==', user.uid)),
      (snap) => setOrbiting(snap.size)
    );

    // Real posts count
    const postsUnsub = onSnapshot(
      query(collection(firestore, 'posts'), where('userId', '==', user.uid)),
      (snap) => {
        setPosts(snap.size);
        setStatsLoading(false);
      }
    );

    // Load blocked users
    loadBlockedUsers();

    return () => {
      unsubUser();
      matchesUnsub();
      orbitUnsub();
      postsUnsub();
    };
  }, [user?.uid]);

  const loadBlockedUsers = async () => {
    if (!user) return;
    try {
      const snap = await getDocs(
        query(collection(firestore, 'blocked'), where('blockerId', '==', user.uid))
      );
      setBlockedUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) { console.error(e); }
  };

  // ── Avatar Upload via Cloudinary ───────────────────────────────────────────

  const handleChangeAvatar = async () => {
    try {
      const media = await pickImage();
      if (!media) return;
      setAvatarUploading(true);
      const url = await uploadToCloudinary(media.uri, 'image');
      // Save to Firestore and Firebase Auth
      await updateDoc(doc(firestore, 'users', user!.uid), { avatarUrl: url });
      await updateProfile(user!, { photoURL: url });
      await syncPublicProfile(user!.uid, { avatarUrl: url });
      setAvatarUrl(url);
      Alert.alert('✅ Photo Updated!', 'Your profile photo has been updated!');
    } catch (e) {
      console.error(e);
      Alert.alert('Error', 'Could not upload photo. Please try again.');
    } finally {
      setAvatarUploading(false);
    }
  };

  // ── Save Profile ───────────────────────────────────────────────────────────

  const handleSaveProfile = async () => {
    if (!newDisplayName.trim()) {
      Alert.alert('Error', 'Display name cannot be empty!');
      return;
    }
    setLoading(true);
    try {
      // Update Firebase Auth
      await updateProfile(user!, { displayName: newDisplayName });

      // Update Firestore user document
      await updateDoc(doc(firestore, 'users', user!.uid), {
        displayName: newDisplayName,
        displayNameLower: newDisplayName.toLowerCase(),
        bio: newBio,
        phone: newPhone,
        location: newLocation,
        updatedAt: serverTimestamp(),
      });
      await syncPublicProfile(user!.uid, {
        displayName: newDisplayName,
        bio: newBio,
      });

      Alert.alert('✅ Saved!', 'Profile updated successfully!');
      setEditing(false);
    } catch (e) {
      console.error(e);
      Alert.alert('Error', 'Could not update profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Sign Out ───────────────────────────────────────────────────────────────

  const handleSignOut = async () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut(auth);
          router.replace('/' as any);
        },
      },
    ]);
  };

  // ── Delete Account ─────────────────────────────────────────────────────────

  const handleDeleteAccount = () => {
    Alert.alert(
      '⚠️ Delete Account',
      'This will permanently delete your Pivvo account and all your data. This cannot be undone!',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Forever',
          style: 'destructive',
          onPress: () =>
            Alert.alert('Account Deletion', 'Please contact support@pivvo.app to delete your account.'),
        },
      ]
    );
  };

  // ── Unblock User ───────────────────────────────────────────────────────────

  const handleUnblock = async (blockedId: string, blockedName: string) => {
    Alert.alert('Unblock', `Unblock ${blockedName}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Unblock',
        onPress: async () => {
          try {
            await deleteDoc(doc(firestore, 'blocked', `${user!.uid}_${blockedId}`));
            setBlockedUsers(prev => prev.filter(u => u.blockedId !== blockedId));
          } catch (e) {
            Alert.alert('Error', 'Could not unblock user.');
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
        <TouchableOpacity onPress={() => router.push('/home' as any)}>
          <Text style={styles.backText}>← Home</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Profile</Text>
        <TouchableOpacity onPress={() => setEditing(!editing)}>
          <Text style={styles.editText}>{editing ? 'Cancel' : 'Edit'}</Text>
        </TouchableOpacity>
      </View>

      {/* Profile Card */}
      <View style={styles.profileCard}>

        {/* Avatar */}
        <TouchableOpacity onPress={handleChangeAvatar} disabled={avatarUploading}>
          <View style={styles.avatarContainer}>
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
          </View>
        </TouchableOpacity>

        {editing ? (
          // Edit Form
          <View style={styles.editForm}>
            <Text style={styles.editLabel}>Display Name</Text>
            <TextInput
              style={styles.editInput}
              value={newDisplayName}
              onChangeText={setNewDisplayName}
              placeholder="Your name"
              placeholderTextColor="#999"
            />
            <Text style={styles.editLabel}>Bio</Text>
            <TextInput
              style={[styles.editInput, { minHeight: 80, textAlignVertical: 'top' }]}
              value={newBio}
              onChangeText={setNewBio}
              placeholder="Tell people about yourself..."
              placeholderTextColor="#999"
              multiline
              maxLength={200}
            />
            <Text style={styles.editLabel}>Phone (optional)</Text>
            <TextInput
              style={styles.editInput}
              value={newPhone}
              onChangeText={setNewPhone}
              placeholder="+254 700 000 000"
              placeholderTextColor="#999"
              keyboardType="phone-pad"
            />
            <Text style={styles.editLabel}>Location</Text>
            <TextInput
              style={styles.editInput}
              value={newLocation}
              onChangeText={setNewLocation}
              placeholder="e.g. Nairobi, Kenya"
              placeholderTextColor="#999"
            />
            <TouchableOpacity
              style={[styles.saveBtn, loading && { opacity: 0.7 }]}
              onPress={handleSaveProfile}
              disabled={loading}>
              {loading
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={styles.saveBtnText}>Save Changes ✓</Text>}
            </TouchableOpacity>
          </View>
        ) : (
          // View Mode
          <>
            <Text style={styles.username}>{user?.displayName || 'Pivvo User'}</Text>
            <Text style={styles.handle}>
              @{user?.displayName?.toLowerCase().replace(/ /g, '_') || 'pivvo_user'}
            </Text>
            {newBio ? <Text style={styles.bio}>{newBio}</Text> : null}
            {newLocation ? <Text style={styles.location}>📍 {newLocation}</Text> : null}
            <Text style={styles.email}>{user?.email}</Text>
            <View style={styles.verifiedBadge}>
              <Text style={styles.verifiedText}>✅ Verified Account</Text>
            </View>
            <View style={styles.coinsBadge}>
              <Text style={styles.coinsText}>🪙 {coins} Coins</Text>
            </View>
          </>
        )}
      </View>

      {/* Real Stats */}
      <View style={styles.statsRow}>
        <TouchableOpacity style={styles.statBox}
          onPress={() => router.push('/messages' as any)}>
          <Text style={styles.statNum}>{statsLoading ? '...' : matches}</Text>
          <Text style={styles.statLabel}>Matches</Text>
        </TouchableOpacity>
        <View style={styles.statDivider} />
        <TouchableOpacity style={styles.statBox}
          onPress={() => router.push('/social-profile' as any)}>
          <Text style={styles.statNum}>{statsLoading ? '...' : orbiting}</Text>
          <Text style={styles.statLabel}>Orbiting</Text>
        </TouchableOpacity>
        <View style={styles.statDivider} />
        <TouchableOpacity style={styles.statBox}
          onPress={() => router.push('/social' as any)}>
          <Text style={styles.statNum}>{statsLoading ? '...' : posts}</Text>
          <Text style={styles.statLabel}>Posts</Text>
        </TouchableOpacity>
        <View style={styles.statDivider} />
        <TouchableOpacity style={styles.statBox}
          onPress={() => router.push('/coins' as any)}>
          <Text style={styles.statNum}>{statsLoading ? '...' : coins}</Text>
          <Text style={styles.statLabel}>Coins</Text>
        </TouchableOpacity>
      </View>

      {/* Account Settings */}
      <Text style={styles.sectionTitle}>Account Settings</Text>
      <View style={styles.menuSection}>
        <TouchableOpacity style={styles.menuItem}
          onPress={() => router.push('/dating-profile' as any)}>
          <Text style={styles.menuIcon}>💘</Text>
          <Text style={styles.menuText}>Edit Dating Profile</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem}
          onPress={() => router.push('/social-profile' as any)}>
          <Text style={styles.menuIcon}>👤</Text>
          <Text style={styles.menuText}>Edit Social Profile</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem}
          onPress={() => router.push('/coins' as any)}>
          <Text style={styles.menuIcon}>🪙</Text>
          <Text style={styles.menuText}>My Coins & Purchases</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem}
          onPress={() => router.push('/spark' as any)}>
          <Text style={styles.menuIcon}>⚡</Text>
          <Text style={styles.menuText}>Pivvo Spark</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem}
          onPress={() => router.push('/moments' as any)}>
          <Text style={styles.menuIcon}>✨</Text>
          <Text style={styles.menuText}>Pivvo Moments</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>
      </View>

      {/* Privacy & Safety */}
      <Text style={styles.sectionTitle}>Privacy & Safety</Text>
      <View style={styles.menuSection}>
        <TouchableOpacity style={styles.menuItem}
          onPress={() => Alert.alert('🔔 Notifications', 'Notification settings coming soon!')}>
          <Text style={styles.menuIcon}>🔔</Text>
          <Text style={styles.menuText}>Notifications</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem}
          onPress={() => Alert.alert('🔒 Privacy', 'Privacy settings coming soon!')}>
          <Text style={styles.menuIcon}>🔒</Text>
          <Text style={styles.menuText}>Privacy Settings</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem}
          onPress={() => Alert.alert('📍 Location', 'Location settings coming soon!')}>
          <Text style={styles.menuIcon}>📍</Text>
          <Text style={styles.menuText}>Location Settings</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem}
          onPress={() => router.push('/report' as any)}>
          <Text style={styles.menuIcon}>🛡️</Text>
          <Text style={styles.menuText}>Safety Center</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>

        {/* Blocked Users — real list */}
        <TouchableOpacity style={styles.menuItem}
          onPress={() => {
            if (blockedUsers.length === 0) {
              Alert.alert('📵 Blocked Users', 'You have no blocked users.');
            } else {
              Alert.alert(
                '📵 Blocked Users',
                blockedUsers.map(u => `• ${u.blockedName}`).join('\n'),
                [
                  { text: 'Close', style: 'cancel' },
                  ...blockedUsers.map(u => ({
                    text: `Unblock ${u.blockedName}`,
                    onPress: () => handleUnblock(u.blockedId, u.blockedName),
                  })),
                ]
              );
            }
          }}>
          <Text style={styles.menuIcon}>📵</Text>
          <Text style={styles.menuText}>
            Blocked Users {blockedUsers.length > 0 ? `(${blockedUsers.length})` : ''}
          </Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>
      </View>

      {/* Support */}
      <Text style={styles.sectionTitle}>Support</Text>
      <View style={styles.menuSection}>
        <TouchableOpacity style={styles.menuItem}
          onPress={() => Alert.alert('❓ Help', 'Visit pivvo.app/help for support!')}>
          <Text style={styles.menuIcon}>❓</Text>
          <Text style={styles.menuText}>Help & Support</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem}
          onPress={() => Alert.alert('📋 Terms', 'Visit pivvo.app/terms for full terms!')}>
          <Text style={styles.menuIcon}>📋</Text>
          <Text style={styles.menuText}>Terms of Service</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem}
          onPress={() => Alert.alert('🔐 Privacy Policy', 'Visit pivvo.app/privacy for full policy!')}>
          <Text style={styles.menuIcon}>🔐</Text>
          <Text style={styles.menuText}>Privacy Policy</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem}
          onPress={() => Alert.alert('⭐ Rate Pivvo', 'Rating coming on Play Store launch!')}>
          <Text style={styles.menuIcon}>⭐</Text>
          <Text style={styles.menuText}>Rate Pivvo</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem}
          onPress={() => Alert.alert('📢 Share Pivvo', 'Share link: pivvo.app/invite\nTell your friends about Pivvo! 🎉')}>
          <Text style={styles.menuIcon}>📢</Text>
          <Text style={styles.menuText}>Share Pivvo</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>
      </View>

      {/* Danger Zone */}
      <Text style={styles.sectionTitle}>Danger Zone</Text>
      <View style={styles.menuSection}>
        <TouchableOpacity style={styles.menuItem} onPress={handleSignOut}>
          <Text style={styles.menuIcon}>🚪</Text>
          <Text style={[styles.menuText, styles.dangerText]}>Sign Out</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.menuItem} onPress={handleDeleteAccount}>
          <Text style={styles.menuIcon}>🗑️</Text>
          <Text style={[styles.menuText, styles.dangerText]}>Delete Account</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.version}>Pivvo v1.0.0 — Made with ❤️ in Kenya 🇰🇪</Text>
      <Text style={styles.uid}>User ID: {user?.uid?.substring(0, 8)}...</Text>

    </ScrollView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF0F0' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 50, paddingBottom: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#FFE0E0' },
  backText: { fontSize: 16, color: '#FF4458', fontWeight: '600' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  editText: { fontSize: 16, color: '#FF4458', fontWeight: '600' },

  profileCard: { backgroundColor: '#fff', padding: 24, alignItems: 'center', marginBottom: 8, borderBottomWidth: 1, borderBottomColor: '#FFE0E0' },
  avatarContainer: { position: 'relative', marginBottom: 16 },
  avatar: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#FF4458', alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: '#FFD0D0' },
  avatarImage: { width: 100, height: 100, borderRadius: 50, borderWidth: 4, borderColor: '#FFD0D0' },
  avatarText: { fontSize: 40, fontWeight: 'bold', color: '#fff' },
  changeAvatarBtn: { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#FF4458', borderRadius: 16, width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  changeAvatarText: { fontSize: 14 },

  username: { fontSize: 22, fontWeight: 'bold', color: '#333', marginBottom: 4 },
  handle: { fontSize: 14, color: '#FF4458', marginBottom: 4 },
  bio: { fontSize: 14, color: '#555', textAlign: 'center', marginBottom: 4, lineHeight: 20, paddingHorizontal: 16 },
  location: { fontSize: 13, color: '#888', marginBottom: 4 },
  email: { fontSize: 14, color: '#888', marginBottom: 12 },
  verifiedBadge: { backgroundColor: '#f0fff4', borderRadius: 20, paddingVertical: 4, paddingHorizontal: 12, borderWidth: 1, borderColor: '#00cc44', marginBottom: 8 },
  verifiedText: { fontSize: 13, color: '#00cc44', fontWeight: '600' },
  coinsBadge: { backgroundColor: '#FFF8F0', borderRadius: 20, paddingVertical: 4, paddingHorizontal: 12, borderWidth: 1, borderColor: '#FFD0A0' },
  coinsText: { fontSize: 13, color: '#FF8C00', fontWeight: '700' },

  editForm: { width: '100%', gap: 4 },
  editLabel: { fontSize: 13, color: '#888', fontWeight: '600', marginBottom: 2 },
  editInput: { width: '100%', minHeight: 48, borderWidth: 1, borderColor: '#FFD0D0', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, color: '#333', backgroundColor: '#FFF8F8', marginBottom: 8 },
  saveBtn: { backgroundColor: '#FF4458', borderRadius: 10, height: 48, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  statsRow: { flexDirection: 'row', backgroundColor: '#fff', padding: 16, marginBottom: 16, borderBottomWidth: 1, borderTopWidth: 1, borderColor: '#FFE0E0' },
  statBox: { flex: 1, alignItems: 'center' },
  statNum: { fontSize: 22, fontWeight: 'bold', color: '#FF4458' },
  statLabel: { fontSize: 12, color: '#888', marginTop: 2 },
  statDivider: { width: 1, backgroundColor: '#FFE0E0' },

  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#FF4458', paddingHorizontal: 16, paddingVertical: 8, letterSpacing: 0.5 },
  menuSection: { backgroundColor: '#fff', marginBottom: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#FFE0E0' },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#FFF0F0', gap: 12 },
  menuIcon: { fontSize: 22 },
  menuText: { flex: 1, fontSize: 15, color: '#333', fontWeight: '500' },
  dangerText: { color: '#FF4458' },
  menuArrow: { fontSize: 16, color: '#ccc' },

  version: { textAlign: 'center', fontSize: 13, color: '#999', marginTop: 8, marginBottom: 4 },
  uid: { textAlign: 'center', fontSize: 11, color: '#ccc', marginBottom: 40 },
});