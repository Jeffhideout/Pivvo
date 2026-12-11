import { useRouter } from 'expo-router';
import {
    doc,
    getDoc,
    serverTimestamp,
    setDoc,
    updateDoc,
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
import { pickImage, uploadToCloudinary } from '../imageUpload';

// ─── Constants ────────────────────────────────────────────────────────────────

const INTERESTS = [
  'Music 🎵', 'Travel ✈️', 'Food 🍽️', 'Sports ⚽', 'Gaming 🎮',
  'Movies 🎬', 'Reading 📚', 'Fitness 💪', 'Art 🎨', 'Fashion 👗',
  'Photography 📸', 'Dancing 💃', 'Cooking 🍳', 'Nature 🌿', 'Tech 💻',
  'Nairobi 🇰🇪', 'Music Festival 🎪', 'Cars 🚗', 'Business 💼', 'Spirituality 🙏',
];

const RELATIONSHIP_GOALS = [
  { id: 'serious', label: '💑 Serious Relationship' },
  { id: 'casual', label: '😊 Casual Dating' },
  { id: 'friendship', label: '👫 Friendship First' },
  { id: 'unsure', label: '🤷 Not Sure Yet' },
];

const MAX_PHOTOS = 6;

// ─── Component ────────────────────────────────────────────────────────────────

export default function DatingProfile() {
  const router = useRouter();
  const user = auth.currentUser;

  // ── State ──────────────────────────────────────────────────────────────────
  const [bio, setBio] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const [lookingFor, setLookingFor] = useState('');
  const [height, setHeight] = useState('');
  const [occupation, setOccupation] = useState('');
  const [education, setEducation] = useState('');
  const [location, setLocation] = useState('Nairobi, Kenya');
  const [relationshipGoal, setRelationshipGoal] = useState('');
  const [datingPassword, setDatingPassword] = useState('');
  const [showDatingPassword, setShowDatingPassword] = useState(false);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [photos, setPhotos] = useState<string[]>([]); // Cloudinary URLs
  const [photoUploading, setPhotoUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [isExisting, setIsExisting] = useState(false);

  // ── Load existing profile ──────────────────────────────────────────────────

  useEffect(() => {
    if (!user) return;
    loadExistingProfile();
  }, [user?.uid]);

  const loadExistingProfile = async () => {
    if (!user) return;
    try {
      const [snap, privateUserSnap] = await Promise.all([
        getDoc(doc(firestore, 'datingProfiles', user.uid)),
        getDoc(doc(firestore, 'users', user.uid)),
      ]);
      setDatingPassword(String(privateUserSnap.data()?.datingPassword || ''));
      if (snap.exists()) {
        const data = snap.data();
        setBio(data.bio || '');
        setAge(data.age?.toString() || '');
        setGender(data.gender || '');
        setLookingFor(data.lookingFor || '');
        setHeight(data.height || '');
        setOccupation(data.occupation || '');
        setEducation(data.education || '');
        setLocation(data.location || 'Nairobi, Kenya');
        setRelationshipGoal(data.relationshipGoal || '');
        setSelectedInterests(data.interests || []);
        setPhotos(data.photos || []);
        setIsExisting(true);
      }
    } catch (e) {
      console.error('loadExistingProfile:', e);
    } finally {
      setPageLoading(false);
    }
  };

  // ── Photo Upload via Cloudinary ────────────────────────────────────────────

  const handleAddPhoto = async () => {
    if (photos.length >= MAX_PHOTOS) {
      Alert.alert('Max Photos', `You can add up to ${MAX_PHOTOS} photos!`);
      return;
    }
    try {
      const media = await pickImage();
      if (!media) return;
      setPhotoUploading(true);
      const url = await uploadToCloudinary(media.uri, 'image');
      setPhotos(prev => [...prev, url]);
    } catch (e) {
      console.error('handleAddPhoto:', e);
      Alert.alert('Error', 'Could not upload photo. Please try again.');
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleRemovePhoto = (index: number) => {
    Alert.alert('Remove Photo', 'Remove this photo from your dating profile?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => setPhotos(prev => prev.filter((_, i) => i !== index)),
      },
    ]);
  };

  // ── Toggle Interest ────────────────────────────────────────────────────────

  const toggleInterest = (interest: string) => {
    if (selectedInterests.includes(interest)) {
      setSelectedInterests(prev => prev.filter(i => i !== interest));
    } else {
      if (selectedInterests.length >= 10) {
        Alert.alert('Maximum Reached', 'You can select up to 10 interests!');
        return;
      }
      setSelectedInterests(prev => [...prev, interest]);
    }
  };

  // ── Save Profile ───────────────────────────────────────────────────────────

  const handleSave = async () => {
    if (!bio.trim() || !age || !gender || !lookingFor || !relationshipGoal) {
      Alert.alert('Missing Fields', 'Please fill in all required fields!');
      return;
    }
    if (selectedInterests.length < 3) {
      Alert.alert('More Interests', 'Please select at least 3 interests!');
      return;
    }
    const ageNum = parseInt(age);
    if (isNaN(ageNum) || ageNum < 18 || ageNum > 100) {
      Alert.alert('Invalid Age', 'Please enter a valid age between 18 and 100!');
      return;
    }

    setLoading(true);
    try {
      const profileData = {
        userId: user!.uid,
        name: user!.displayName || 'Pivvo User',
        bio: bio.trim(),
        age: ageNum,
        gender,
        lookingFor,
        height,
        occupation,
        education,
        location,
        relationshipGoal,
        interests: selectedInterests,
        photos,
        avatar: photos[0] || '',
        active: true,
        verified: false,
        compatibility: Math.floor(Math.random() * 20) + 75, // placeholder 75-95%
        updatedAt: serverTimestamp(),
      };

      if (isExisting) {
        // Update existing profile
        await updateDoc(doc(firestore, 'datingProfiles', user!.uid), profileData);
      } else {
        // Create new profile
        await setDoc(doc(firestore, 'datingProfiles', user!.uid), {
          ...profileData,
          createdAt: serverTimestamp(),
        });
      }

      // Also update main user profile with basic info
      await updateDoc(doc(firestore, 'users', user!.uid), {
        age: ageNum,
        location,
        hasDatingProfile: true,
        datingPassword: datingPassword.trim(),
        updatedAt: serverTimestamp(),
      });

      Alert.alert(
        '💘 Dating Profile Saved!',
        'Your dating profile is live! Start swiping to find your match!',
        [{ text: 'Start Swiping! 🔥', onPress: () => router.push('/dating' as any) }]
      );
    } catch (e) {
      console.error('handleSave:', e);
      Alert.alert('Error', 'Could not save profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ─── Loading ───────────────────────────────────────────────────────────────

  if (pageLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color="#FF4458" size="large" />
      </View>
    );
  }

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/home' as any)}>
          <Text style={styles.backText}>← Home</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>💘 Dating Profile</Text>
        <View style={{ width: 60 }} />
      </View>

      {/* Photos Section */}
      <View style={styles.photoSection}>
        <Text style={styles.photoSectionTitle}>
          📷 Dating Photos ({photos.length}/{MAX_PHOTOS})
        </Text>
        <Text style={styles.photoSectionSubtitle}>
          More photos = more matches! First photo is your main photo.
        </Text>

        <View style={styles.photoGrid}>
          {/* Existing photos */}
          {photos.map((url, index) => (
            <TouchableOpacity
              key={index}
              style={styles.photoThumb}
              onPress={() => handleRemovePhoto(index)}>
              <Image source={{ uri: url }} style={styles.photoThumbImage} resizeMode="cover" />
              <View style={styles.photoRemoveBadge}>
                <Text style={styles.photoRemoveText}>✕</Text>
              </View>
              {index === 0 && (
                <View style={styles.mainPhotoBadge}>
                  <Text style={styles.mainPhotoBadgeText}>Main</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}

          {/* Add photo button */}
          {photos.length < MAX_PHOTOS && (
            <TouchableOpacity
              style={styles.addPhotoBtn}
              onPress={handleAddPhoto}
              disabled={photoUploading}>
              {photoUploading
                ? <ActivityIndicator color="#FF4458" size="small" />
                : <Text style={styles.addPhotoBtnText}>+</Text>}
              <Text style={styles.addPhotoLabel}>
                {photoUploading ? 'Uploading...' : 'Add Photo'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.form}>

        {/* Bio */}
        <Text style={styles.label}>Bio <Text style={styles.required}>*</Text></Text>
        <TextInput
          style={styles.bioInput}
          placeholder="Write something genuine about yourself! What makes you unique?"
          placeholderTextColor="#999"
          value={bio}
          onChangeText={setBio}
          multiline
          maxLength={200}
        />
        <Text style={styles.charCount}>{bio.length}/200</Text>

        {/* Age */}
        <Text style={styles.label}>Age <Text style={styles.required}>*</Text></Text>
        <TextInput
          style={styles.input}
          placeholder="Your age (18+)"
          placeholderTextColor="#999"
          value={age}
          onChangeText={setAge}
          keyboardType="numeric"
          maxLength={2}
        />

        {/* Location */}
        <Text style={styles.label}>Location</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Nairobi, Kenya"
          placeholderTextColor="#999"
          value={location}
          onChangeText={setLocation}
        />

        {/* Height */}
        <Text style={styles.label}>Height</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 5'8 or 173cm"
          placeholderTextColor="#999"
          value={height}
          onChangeText={setHeight}
        />

        {/* Dating password */}
        <Text style={styles.label}>Dating Mode Password</Text>
        <View style={styles.passwordInputContainer}>
          <TextInput
            style={styles.passwordInput}
            placeholder="Optional password for dating mode"
            placeholderTextColor="#999"
            value={datingPassword}
            onChangeText={setDatingPassword}
            secureTextEntry={!showDatingPassword}
            autoCapitalize="none"
          />
          <TouchableOpacity
            style={styles.passwordToggleBtn}
            onPress={() => setShowDatingPassword(prev => !prev)}>
            <Text style={styles.passwordToggleText}>
              {showDatingPassword ? 'Hide' : 'Show'}
            </Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.charCount}>Leave blank to keep dating mode open</Text>

        {/* Occupation */}
        <Text style={styles.label}>Occupation</Text>
        <TextInput
          style={styles.input}
          placeholder="What do you do?"
          placeholderTextColor="#999"
          value={occupation}
          onChangeText={setOccupation}
        />

        {/* Education */}
        <Text style={styles.label}>Education</Text>
        <TextInput
          style={styles.input}
          placeholder="Highest level of education"
          placeholderTextColor="#999"
          value={education}
          onChangeText={setEducation}
        />

        {/* Gender */}
        <Text style={styles.label}>I am a <Text style={styles.required}>*</Text></Text>
        <View style={styles.optionRow}>
          {['Man', 'Woman', 'Other'].map(g => (
            <TouchableOpacity
              key={g}
              style={[styles.optionBtn, gender === g && styles.optionActive]}
              onPress={() => setGender(g)}>
              <Text style={[styles.optionText, gender === g && styles.optionTextActive]}>
                {g}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Looking For */}
        <Text style={styles.label}>Looking for <Text style={styles.required}>*</Text></Text>
        <View style={styles.optionRow}>
          {['Men', 'Women', 'Everyone'].map(l => (
            <TouchableOpacity
              key={l}
              style={[styles.optionBtn, lookingFor === l && styles.optionActive]}
              onPress={() => setLookingFor(l)}>
              <Text style={[styles.optionText, lookingFor === l && styles.optionTextActive]}>
                {l}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Relationship Goal */}
        <Text style={styles.label}>
          Relationship Goal <Text style={styles.required}>*</Text>
        </Text>
        <View style={styles.goalGrid}>
          {RELATIONSHIP_GOALS.map(goal => (
            <TouchableOpacity
              key={goal.id}
              style={[styles.goalBtn,
                relationshipGoal === goal.id && styles.goalBtnActive]}
              onPress={() => setRelationshipGoal(goal.id)}>
              <Text style={[styles.goalText,
                relationshipGoal === goal.id && styles.goalTextActive]}>
                {goal.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Interests */}
        <Text style={styles.label}>
          Interests ({selectedInterests.length}/10){' '}
          <Text style={styles.required}>* Min 3</Text>
        </Text>
        <View style={styles.interestsGrid}>
          {INTERESTS.map(interest => (
            <TouchableOpacity
              key={interest}
              style={[styles.interestBtn,
                selectedInterests.includes(interest) && styles.interestActive]}
              onPress={() => toggleInterest(interest)}>
              <Text style={[styles.interestText,
                selectedInterests.includes(interest) && styles.interestTextActive]}>
                {interest}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Privacy Note */}
        <View style={styles.privacyNote}>
          <Text style={styles.privacyIcon}>🔒</Text>
          <Text style={styles.privacyText}>
            Your dating profile is completely separate from your social profile!
            Your dating photos and info will never appear on your social feed!
          </Text>
        </View>

        {/* Save Button */}
        <TouchableOpacity
          style={[styles.saveBtn, loading && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={loading}>
          {loading
            ? <ActivityIndicator color="#fff" size="small" />
            : <Text style={styles.saveBtnText}>
                {isExisting ? 'Update Dating Profile 💘' : 'Save Dating Profile 💘'}
              </Text>}
        </TouchableOpacity>

        <TouchableOpacity style={styles.skipBtn}
          onPress={() => router.push('/home' as any)}>
          <Text style={styles.skipBtnText}>Skip for now</Text>
        </TouchableOpacity>

      </View>
    </ScrollView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF0F0' },
  loadingContainer: { flex: 1, backgroundColor: '#FFF0F0', alignItems: 'center', justifyContent: 'center' },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 50, paddingBottom: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#FFE0E0' },
  backText: { fontSize: 16, color: '#FF4458', fontWeight: '600' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#333' },

  photoSection: { backgroundColor: '#fff', padding: 16, borderBottomWidth: 1, borderBottomColor: '#FFE0E0', marginBottom: 8 },
  photoSectionTitle: { fontSize: 15, fontWeight: '700', color: '#333', marginBottom: 4 },
  photoSectionSubtitle: { fontSize: 13, color: '#888', marginBottom: 12 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  photoThumb: { width: 100, height: 100, borderRadius: 12, overflow: 'hidden', position: 'relative' },
  photoThumbImage: { width: '100%', height: '100%' },
  photoRemoveBadge: { position: 'absolute', top: 4, right: 4, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 12, width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  photoRemoveText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  mainPhotoBadge: { position: 'absolute', bottom: 4, left: 4, backgroundColor: '#FF4458', borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 },
  mainPhotoBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  addPhotoBtn: { width: 100, height: 100, borderRadius: 12, borderWidth: 2, borderColor: '#FFD0D0', borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF8F8' },
  addPhotoBtnText: { fontSize: 32, color: '#FF4458', fontWeight: '300', lineHeight: 36 },
  addPhotoLabel: { fontSize: 11, color: '#FF4458', fontWeight: '600', marginTop: 2 },

  form: { padding: 16, paddingBottom: 40 },
  label: { fontSize: 15, fontWeight: '700', color: '#333', marginBottom: 8, marginTop: 16 },
  required: { color: '#FF4458', fontSize: 13 },
  input: { width: '100%', height: 52, borderWidth: 1, borderColor: '#FFD0D0', borderRadius: 12, paddingHorizontal: 16, fontSize: 16, backgroundColor: '#fff', color: '#333' },
  passwordInputContainer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  passwordInput: { flex: 1, height: 52, borderWidth: 1, borderColor: '#FFD0D0', borderRadius: 12, paddingHorizontal: 16, fontSize: 16, backgroundColor: '#fff', color: '#333' },
  passwordToggleBtn: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, backgroundColor: '#FFF0F0', borderWidth: 1, borderColor: '#FFD0D0' },
  passwordToggleText: { color: '#FF4458', fontSize: 13, fontWeight: '700' },
  bioInput: { width: '100%', height: 110, borderWidth: 1, borderColor: '#FFD0D0', borderRadius: 12, paddingHorizontal: 16, paddingTop: 14, fontSize: 16, backgroundColor: '#fff', color: '#333', textAlignVertical: 'top' },
  charCount: { fontSize: 12, color: '#999', textAlign: 'right', marginTop: 4 },

  optionRow: { flexDirection: 'row', gap: 10 },
  optionBtn: { flex: 1, height: 48, borderWidth: 1, borderColor: '#FFD0D0', borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  optionActive: { backgroundColor: '#FF4458', borderColor: '#FF4458' },
  optionText: { fontSize: 15, color: '#666', fontWeight: '600' },
  optionTextActive: { color: '#fff' },

  goalGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  goalBtn: { width: '48%', paddingVertical: 12, paddingHorizontal: 8, borderRadius: 12, borderWidth: 1, borderColor: '#FFD0D0', alignItems: 'center', backgroundColor: '#fff' },
  goalBtnActive: { backgroundColor: '#FF4458', borderColor: '#FF4458' },
  goalText: { fontSize: 14, color: '#555', fontWeight: '600', textAlign: 'center' },
  goalTextActive: { color: '#fff' },

  interestsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  interestBtn: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: '#FFD0D0', backgroundColor: '#fff' },
  interestActive: { backgroundColor: '#FF4458', borderColor: '#FF4458' },
  interestText: { fontSize: 14, color: '#555', fontWeight: '500' },
  interestTextActive: { color: '#fff' },

  privacyNote: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#FFF8F8', borderRadius: 12, padding: 14, marginTop: 20, gap: 10, borderWidth: 1, borderColor: '#FFE0E0' },
  privacyIcon: { fontSize: 20, marginTop: 2 },
  privacyText: { flex: 1, fontSize: 13, color: '#555', lineHeight: 20 },

  saveBtn: { backgroundColor: '#FF4458', borderRadius: 14, height: 56, alignItems: 'center', justifyContent: 'center', marginTop: 24, shadowColor: '#FF4458', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6 },
  saveBtnDisabled: { opacity: 0.7 },
  saveBtnText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  skipBtn: { alignItems: 'center', paddingVertical: 16 },
  skipBtnText: { fontSize: 15, color: '#999', fontWeight: '500' },
});