import { useRouter } from 'expo-router';
import { signOut, updateProfile } from 'firebase/auth';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { auth } from '../firebaseConfig';

export default function Profile() {
  const router = useRouter();
  const user = auth.currentUser;
  const [editing, setEditing] = useState(false);
  const [newUsername, setNewUsername] = useState(user?.displayName || '');
  const [newEmail, setNewEmail] = useState(user?.email || '');
  const [loading, setLoading] = useState(false);

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out??',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await signOut(auth);
            router.push('/' as any);
          }
        }
      ]
    );
  };

  const handleSaveProfile = async () => {
    if (!newUsername.trim()) {
      Alert.alert('Error', 'Username cannot be empty!!');
      return;
    }
    setLoading(true);
    try {
      await updateProfile(user!, { displayName: newUsername });
      Alert.alert('Success!! 🎉', 'Profile updated successfully!!');
      setEditing(false);
    } catch (error: any) {
      Alert.alert('Error', 'Could not update profile!! Please try again!!');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      '⚠️ Delete Account',
      'This will permanently delete your Pivvo account and all your data!! This cannot be undone!!',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Forever',
          style: 'destructive',
          onPress: () => Alert.alert(
            'Account Deletion',
            'Please contact support@pivvo.app to delete your account!!'
          )
        }
      ]
    );
  };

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
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {user?.displayName?.[0]?.toUpperCase() || 'P'}
          </Text>
          <TouchableOpacity
            style={styles.changeAvatarBtn}
            onPress={() => Alert.alert('Profile Photo', 'Photo upload coming soon!! 📷')}>
            <Text style={styles.changeAvatarText}>📷</Text>
          </TouchableOpacity>
        </View>

        {editing ? (
          <View style={styles.editForm}>
            <Text style={styles.editLabel}>Username</Text>
            <TextInput
              style={styles.editInput}
              value={newUsername}
              onChangeText={setNewUsername}
              placeholder="Username"
              placeholderTextColor="#999"
              autoCapitalize="none"
            />
            <Text style={styles.editLabel}>Email</Text>
            <TextInput
              style={styles.editInput}
              value={newEmail}
              onChangeText={setNewEmail}
              placeholder="Email"
              placeholderTextColor="#999"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <TouchableOpacity
              style={[styles.saveBtn, loading && { opacity: 0.7 }]}
              onPress={handleSaveProfile}
              disabled={loading}>
              <Text style={styles.saveBtnText}>
                {loading ? 'Saving...' : 'Save Changes ✓'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <Text style={styles.username}>
              {user?.displayName || 'Pivvo User'}
            </Text>
            <Text style={styles.handle}>
              @{user?.displayName?.toLowerCase().replace(' ', '_') || 'pivvo_user'}
            </Text>
            <Text style={styles.email}>{user?.email}</Text>
            <View style={styles.verifiedBadge}>
              <Text style={styles.verifiedText}>✅ Verified Account</Text>
            </View>
          </>
        )}
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statNum}>0</Text>
          <Text style={styles.statLabel}>Matches</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statBox}>
          <Text style={styles.statNum}>0</Text>
          <Text style={styles.statLabel}>Friends</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statNum}>0</Text>
          <Text style={styles.statLabel}>Posts</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statBox}>
          <Text style={styles.statNum}>0</Text>
          <Text style={styles.statLabel}>Likes</Text>
        </View>
      </View>

      {/* Account Settings */}
      <Text style={styles.sectionTitle}>Account Settings</Text>
      <View style={styles.menuSection}>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => router.push('/dating-profile' as any)}>
          <Text style={styles.menuIcon}>💘</Text>
          <Text style={styles.menuText}>Edit Dating Profile</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => router.push('/social-profile' as any)}>
          <Text style={styles.menuIcon}>👤</Text>
          <Text style={styles.menuText}>Edit Social Profile</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => router.push('/coins' as any)}>
          <Text style={styles.menuIcon}>🪙</Text>
          <Text style={styles.menuText}>My Coins & Purchases</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => router.push('/spark' as any)}>
          <Text style={styles.menuIcon}>⚡</Text>
          <Text style={styles.menuText}>Pivvo Spark</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => router.push('/moments' as any)}>
          <Text style={styles.menuIcon}>✨</Text>
          <Text style={styles.menuText}>Pivvo Moments</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>

      </View>

      {/* Privacy & Safety */}
      <Text style={styles.sectionTitle}>Privacy & Safety</Text>
      <View style={styles.menuSection}>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => Alert.alert('🔔 Notifications', 'Notification settings coming soon!!')}>
          <Text style={styles.menuIcon}>🔔</Text>
          <Text style={styles.menuText}>Notifications</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => Alert.alert('🔒 Privacy', 'Privacy settings coming soon!!')}>
          <Text style={styles.menuIcon}>🔒</Text>
          <Text style={styles.menuText}>Privacy Settings</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => Alert.alert('📍 Location', 'Location settings coming soon!!')}>
          <Text style={styles.menuIcon}>📍</Text>
          <Text style={styles.menuText}>Location Settings</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => router.push('/report' as any)}>
          <Text style={styles.menuIcon}>🛡️</Text>
          <Text style={styles.menuText}>Safety Center</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => Alert.alert('📵 Blocked Users', 'Blocked users list coming soon!!')}>
          <Text style={styles.menuIcon}>📵</Text>
          <Text style={styles.menuText}>Blocked Users</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>

      </View>

      {/* Support */}
      <Text style={styles.sectionTitle}>Support</Text>
      <View style={styles.menuSection}>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => Alert.alert('❓ Help', 'Visit pivvo.app/help for support!!')}>
          <Text style={styles.menuIcon}>❓</Text>
          <Text style={styles.menuText}>Help & Support</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => Alert.alert('📋 Terms', 'Visit pivvo.app/terms for full terms!!')}>
          <Text style={styles.menuIcon}>📋</Text>
          <Text style={styles.menuText}>Terms of Service</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => Alert.alert('🔐 Privacy Policy', 'Visit pivvo.app/privacy for full policy!!')}>
          <Text style={styles.menuIcon}>🔐</Text>
          <Text style={styles.menuText}>Privacy Policy</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => Alert.alert('⭐ Rate Pivvo', 'Thank you for using Pivvo!! Rating coming on Play Store launch!!')}>
          <Text style={styles.menuIcon}>⭐</Text>
          <Text style={styles.menuText}>Rate Pivvo</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => Alert.alert('📢 Share Pivvo', 'Share link: pivvo.app/invite\nTell your friends about Pivvo!! 🎉')}>
          <Text style={styles.menuIcon}>📢</Text>
          <Text style={styles.menuText}>Share Pivvo</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>

      </View>

      {/* Danger Zone */}
      <Text style={styles.sectionTitle}>Danger Zone</Text>
      <View style={styles.menuSection}>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={handleSignOut}>
          <Text style={styles.menuIcon}>🚪</Text>
          <Text style={[styles.menuText, styles.dangerText]}>Sign Out</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={handleDeleteAccount}>
          <Text style={styles.menuIcon}>🗑️</Text>
          <Text style={[styles.menuText, styles.dangerText]}>Delete Account</Text>
          <Text style={styles.menuArrow}>→</Text>
        </TouchableOpacity>

      </View>

      <Text style={styles.version}>
        Pivvo v1.0.0 — Made with ❤️ in Kenya 🇰🇪
      </Text>
      <Text style={styles.uid}>
        User ID: {user?.uid?.substring(0, 8)}...
      </Text>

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
    borderBottomWidth: 1,
    borderBottomColor: '#FFE0E0',
  },
  backText: {
    fontSize: 16,
    color: '#FF4458',
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  editText: {
    fontSize: 16,
    color: '#FF4458',
    fontWeight: '600',
  },
  profileCard: {
    backgroundColor: '#fff',
    padding: 24,
    alignItems: 'center',
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#FFE0E0',
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#FF4458',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    position: 'relative',
    borderWidth: 4,
    borderColor: '#FFD0D0',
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
    marginBottom: 4,
  },
  handle: {
    fontSize: 14,
    color: '#FF4458',
    marginBottom: 4,
  },
  email: {
    fontSize: 14,
    color: '#888',
    marginBottom: 12,
  },
  verifiedBadge: {
    backgroundColor: '#f0fff4',
    borderRadius: 20,
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#00cc44',
  },
  verifiedText: {
    fontSize: 13,
    color: '#00cc44',
    fontWeight: '600',
  },
  editForm: {
    width: '100%',
    gap: 8,
  },
  editLabel: {
    fontSize: 13,
    color: '#888',
    fontWeight: '600',
    marginBottom: 4,
  },
  editInput: {
    width: '100%',
    height: 48,
    borderWidth: 1,
    borderColor: '#FFD0D0',
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 15,
    color: '#333',
    backgroundColor: '#FFF8F8',
    marginBottom: 8,
  },
  saveBtn: {
    backgroundColor: '#FF4458',
    borderRadius: 10,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  saveBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 16,
    borderBottomWidth: 1,
    borderTopWidth: 1,
    borderColor: '#FFE0E0',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statNum: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FF4458',
  },
  statLabel: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    backgroundColor: '#FFE0E0',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FF4458',
    paddingHorizontal: 16,
    paddingVertical: 8,
    letterSpacing: 0.5,
  },
  menuSection: {
    backgroundColor: '#fff',
    marginBottom: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#FFE0E0',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#FFF0F0',
    gap: 12,
  },
  menuIcon: {
    fontSize: 22,
  },
  menuText: {
    flex: 1,
    fontSize: 15,
    color: '#333',
    fontWeight: '500',
  },
  dangerText: {
    color: '#FF4458',
  },
  menuArrow: {
    fontSize: 16,
    color: '#ccc',
  },
  version: {
    textAlign: 'center',
    fontSize: 13,
    color: '#999',
    marginTop: 8,
    marginBottom: 4,
  },
  uid: {
    textAlign: 'center',
    fontSize: 11,
    color: '#ccc',
    marginBottom: 40,
  },
});